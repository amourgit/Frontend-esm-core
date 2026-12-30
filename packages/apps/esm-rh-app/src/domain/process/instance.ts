// Un dossier en cours : la définition figée à l'ouverture et l'avancement de ses activités.
import type { DateOnly } from '../dates';
import { conflict, notFound, validation } from '../errors';
import { assertValidDefinition, type ActivityDef, type ProcessDefinition } from './definition';
import { dueOn } from './steps';

export type ActivityStatus = 'PENDING' | 'DONE' | 'FAILED' | 'WAIVED';

export interface ActivityState {
  activityId: string;
  status: ActivityStatus;
  /** Jour où ses dépendances ont été levées ; l'échéance court à partir de là. */
  readyOn?: DateOnly;
  dueDate?: DateOnly;
  decidedOn?: DateOnly;
  decidedBy?: string | null;
  /** Justificatif d'une réponse de service saisie à la main. */
  evidence?: string;
  reason?: string;
}

export interface ProcessInstance {
  /** Copie : un paramétrage modifié ne réécrit pas un dossier ouvert. */
  definition: ProcessDefinition;
  facts: Record<string, string>;
  activities: ActivityState[];
}

const applies = (activity: ActivityDef, facts: Record<string, string>) =>
  (activity.when ?? []).every((condition) => condition.in.includes(facts[condition.fact]));

export const definitionOf = (instance: ProcessInstance, activityId: string): ActivityDef => {
  const found = instance.definition.activities.find((a) => a.id === activityId);
  if (!found) throw notFound('Activité', activityId);
  return found;
};

const satisfied = (state: ActivityState) => state.status === 'DONE' || state.status === 'WAIVED';

/** Une dépendance écartée par sa condition ne retient rien. */
export const isReady = (instance: ProcessInstance, activityId: string): boolean =>
  (definitionOf(instance, activityId).dependsOn ?? []).every((id) => {
    const needed = instance.activities.find((a) => a.activityId === id);
    return !needed || satisfied(needed);
  });

const schedule = (instance: ProcessInstance, today: DateOnly): ProcessInstance => ({
  ...instance,
  activities: instance.activities.map((state) =>
    state.readyOn || !isReady(instance, state.activityId)
      ? state
      : { ...state, readyOn: today, dueDate: dueOn(today, definitionOf(instance, state.activityId).slaDays) },
  ),
});

export function startInstance(
  definition: ProcessDefinition,
  facts: Record<string, string>,
  today: DateOnly,
): ProcessInstance {
  assertValidDefinition(definition);
  return schedule(
    {
      definition: structuredClone(definition),
      facts: { ...facts },
      activities: definition.activities
        .filter((activity) => applies(activity, facts))
        .map((activity) => ({ activityId: activity.id, status: 'PENDING' })),
    },
    today,
  );
}

const pending = (instance: ProcessInstance, activityId: string): ActivityState => {
  const state = instance.activities.find((a) => a.activityId === activityId);
  if (!state) throw notFound('Activité du dossier', activityId);
  if (satisfied(state)) throw conflict('Cette activité est déjà close');
  return state;
};

const settle = (instance: ProcessInstance, next: ActivityState, today: DateOnly) =>
  schedule(
    { ...instance, activities: instance.activities.map((a) => (a.activityId === next.activityId ? next : a)) },
    today,
  );

export interface ActivityResult {
  activityId: string;
  succeeded: boolean;
  /** `null` : réponse reçue du service ou exécution automatique. */
  by: string | null;
  on: DateOnly;
  evidence?: string;
  reason?: string;
}

/** Une activité en échec peut être reprise : une nouvelle réponse la remplace. */
export function recordResult(instance: ProcessInstance, result: ActivityResult): ProcessInstance {
  const state = pending(instance, result.activityId);
  const activity = definitionOf(instance, result.activityId);
  if (!isReady(instance, result.activityId)) throw conflict(`« ${activity.label} » attend encore une autre activité`);
  if (activity.owner.type === 'SERVICE' && result.by !== null && !result.evidence?.trim()) {
    throw validation('Une réponse saisie à la main exige son justificatif');
  }
  return settle(
    instance,
    {
      ...state,
      status: result.succeeded ? 'DONE' : 'FAILED',
      decidedBy: result.by,
      decidedOn: result.on,
      evidence: result.evidence?.trim() || undefined,
      reason: result.reason?.trim() || undefined,
    },
    result.on,
  );
}

/** Dérogation motivée ; une obligation légale n'en admet pas. */
export function waiveActivity(
  instance: ProcessInstance,
  input: { activityId: string; by: string; on: DateOnly; reason: string },
): ProcessInstance {
  const state = pending(instance, input.activityId);
  if (definitionOf(instance, input.activityId).origin === 'LEGAL') {
    throw conflict('Une obligation légale ne peut pas être levée');
  }
  if (!input.reason.trim()) throw validation('La dérogation doit être motivée');
  return settle(
    instance,
    { ...state, status: 'WAIVED', decidedBy: input.by, decidedOn: input.on, reason: input.reason.trim() },
    input.on,
  );
}

export interface GateFinding {
  activityId: string;
  label: string;
  severity: 'BLOCKING' | 'WARNING';
  owner: ActivityDef['owner'];
  status: ActivityStatus;
  dueDate?: DateOnly;
}

/**
 * Ce qui reste ouvert avant de franchir une porte, avec son responsable. Les portes
 * précédentes comptent aussi : on ne contourne pas un blocage en visant plus loin.
 */
export function gateFindings(instance: ProcessInstance, gateId: string): GateFinding[] {
  const rank = instance.definition.gates.findIndex((g) => g.id === gateId);
  if (rank < 0) throw notFound('Porte', gateId);
  const within = new Set(instance.definition.gates.slice(0, rank + 1).map((g) => g.id));
  return instance.activities.flatMap((state) => {
    const { label, severity, owner, gate } = definitionOf(instance, state.activityId);
    if (satisfied(state) || severity === 'INFO' || !within.has(gate)) return [];
    return [{ activityId: state.activityId, label, severity, owner, status: state.status, dueDate: state.dueDate }];
  });
}

export const canPass = (instance: ProcessInstance, gateId: string): boolean =>
  gateFindings(instance, gateId).every((finding) => finding.severity !== 'BLOCKING');
