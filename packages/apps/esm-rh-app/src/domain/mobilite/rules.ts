// Contrôles et comparaison « avant / après » : fonctions pures.
import { addDays, addMonths, isDateOnlyWithin, rangesOverlap, type DateOnly } from '../dates';
import {
  isAssignmentInEffectAt,
  isEmploymentInEffectAt,
  type Assignment,
  type Employment,
  type Job,
  type JobFunction,
  type Position,
} from '../hr';
import { acceptsAssignment, capacityOf, type PosteProfile } from '../poste/profile';
import {
  CLOSED_STATUSES,
  isTemporary,
  type Direction,
  type MovementCase,
  type MovementType,
  type RuleCode,
  type Severity,
} from './model';

export interface MovementContext {
  today: DateOnly;
  employments: Employment[];
  assignments: Assignment[];
  positions: Position[];
  jobs: Job[];
  jobFunctions: JobFunction[];
  profiles: PosteProfile[];
  dimensionName(id: string): string;
  dimensionAssignable(id: string, at: DateOnly): boolean;
  onProbation(employment: Employment, at: DateOnly): boolean;
  cases: MovementCase[];
  levelOrder: string[];
  documentKinds: string[];
}

/** Ce qu'il faut d'un dossier pour le contrôler, avant même son enregistrement. */
export type MovementDraft = Pick<
  MovementCase,
  'employmentId' | 'target' | 'effectiveDate' | 'plannedEndDate' | 'originCode' | 'justification' | 'disciplinaryCaseId'
> &
  Partial<Pick<MovementCase, 'id' | 'sourceAssignmentId' | 'groupId' | 'extensions'>>;

export interface Finding {
  code: RuleCode | string;
  severity: Severity;
  message: string;
}

export type ChangeKey = 'position' | 'dimension' | 'job' | 'function' | 'supervisor' | 'level' | 'fte';
export interface Change {
  key: ChangeKey;
  before: string;
  after: string;
  changed: boolean;
}

export function sourceAssignmentAt(assignments: Assignment[], employmentId: string, at: DateOnly) {
  // La veille de la prise d'effet fait foi : l'origine peut s'arrêter ce jour-là.
  const eve = addDays(at, -1);
  const held = assignments.filter(
    (a) => a.employmentId === employmentId && (isAssignmentInEffectAt(a, at) || isAssignmentInEffectAt(a, eve)),
  );
  return held.find((a) => a.kind === 'primary') ?? held[0];
}

const levelOf = (ctx: MovementContext, positionId?: string): string | undefined => {
  const grade = ctx.profiles.find((p) => p.positionId === positionId)?.sections.profession?.[0]?.grade;
  return typeof grade === 'string' && grade ? grade : undefined;
};

export function directionBetween(ctx: MovementContext, from?: string, to?: string): Direction | 'UNKNOWN' {
  const a = ctx.levelOrder.indexOf(levelOf(ctx, from) ?? '');
  const b = ctx.levelOrder.indexOf(levelOf(ctx, to) ?? '');
  if (a < 0 || b < 0) return 'UNKNOWN';
  return b > a ? 'UP' : b < a ? 'DOWN' : 'SAME';
}

export function compareSituations(ctx: MovementContext, draft: MovementDraft): Change[] {
  const source = draft.sourceAssignmentId
    ? ctx.assignments.find((a) => a.id === draft.sourceAssignmentId)
    : sourceAssignmentAt(ctx.assignments, draft.employmentId, draft.effectiveDate);
  const before = ctx.positions.find((p) => p.id === source?.positionId);
  const after = ctx.positions.find((p) => p.id === draft.target.positionId);
  const title = (id?: string | null) => ctx.positions.find((p) => p.id === id)?.title ?? '—';
  const fn = (id?: string) => ctx.jobFunctions.find((f) => f.id === id)?.name ?? '—';
  const rows: Array<[ChangeKey, string, string]> = [
    ['position', before ? `${before.code} — ${before.title}` : '—', after ? `${after.code} — ${after.title}` : '—'],
    [
      'dimension',
      before ? ctx.dimensionName(source?.dimensionId ?? before.dimensionId) : '—',
      after ? ctx.dimensionName(after.dimensionId) : '—',
    ],
    [
      'job',
      ctx.jobs.find((j) => j.id === before?.jobId)?.name ?? '—',
      ctx.jobs.find((j) => j.id === after?.jobId)?.name ?? '—',
    ],
    ['function', fn(source?.functionId), fn(draft.target.functionId)],
    ['supervisor', title(before?.reportsToPositionId), title(after?.reportsToPositionId)],
    ['level', levelOf(ctx, before?.id) ?? '—', levelOf(ctx, after?.id) ?? '—'],
    ['fte', source ? String(source.fte) : '—', String(draft.target.fte)],
  ];
  return rows.map(([key, a, b]) => ({ key, before: a, after: b, changed: a !== b }));
}

const openCases = (ctx: MovementContext, draft: MovementDraft) =>
  ctx.cases.filter(
    (c) =>
      c.id !== draft.id &&
      c.employmentId === draft.employmentId &&
      c.status !== 'DRAFT' &&
      c.status !== 'IN_FORCE' &&
      !CLOSED_STATUSES.includes(c.status),
  );

/** Conditions que rien ne peut lever, puis règles choisies par l'organisation. */
export function checkMovement(ctx: MovementContext, type: MovementType, draft: MovementDraft): Finding[] {
  const found: Finding[] = [];
  const must = (ok: boolean, code: string, message: string) => {
    if (!ok) found.push({ code, severity: 'BLOCKING', message });
  };
  const at = draft.effectiveDate;
  const employment = ctx.employments.find((e) => e.id === draft.employmentId);
  must(
    !!employment && isEmploymentInEffectAt(employment, at),
    'RELATION',
    'Relation de travail non active à la date d’effet',
  );
  must(
    type.origins.length === 0 || type.origins.includes(draft.originCode),
    'ORIGIN',
    'Origine non admise pour ce type',
  );
  const source = draft.sourceAssignmentId
    ? ctx.assignments.find((a) => a.id === draft.sourceAssignmentId)
    : sourceAssignmentAt(ctx.assignments, draft.employmentId, at);
  must(!source || source.startDate < at, 'DATE', 'La date d’effet doit suivre le début de l’affectation d’origine');
  if (type.effect === 'SUBSTITUTE' || type.effect === 'CUMULATE') {
    must(!!source, 'SOURCE', 'Un mouvement temporaire suppose une affectation d’origine');
  }
  must(!draft.plannedEndDate || draft.plannedEndDate >= at, 'END', 'La fin prévue précède la date d’effet');
  must(draft.target.fte > 0 && draft.target.fte <= 1, 'FTE', 'La quotité doit être comprise entre 0 et 1');

  const position = ctx.positions.find((p) => p.id === draft.target.positionId);
  const profile = ctx.profiles.find((p) => p.positionId === position?.id);
  if (type.effect !== 'NONE') {
    must(!!position, 'TARGET', 'Poste de destination requis');
    if (position) {
      must(position.id !== source?.positionId, 'SAME_POSITION', 'La destination est le poste déjà occupé');
      must(
        isDateOnlyWithin(position.validFrom, position.validTo, at) && acceptsAssignment(profile),
        'TARGET_CLOSED',
        'Le poste de destination n’est pas ouvert à cette date',
      );
      must(ctx.dimensionAssignable(position.dimensionId, at), 'DIMENSION', 'La Dimension de destination est fermée');
    }
  }

  const moving = new Set(
    ctx.cases.filter((c) => draft.groupId && c.groupId === draft.groupId).map((c) => c.sourceAssignmentId),
  );
  const rules: Record<RuleCode, (value: number) => string | null> = {
    MIN_SENIORITY_MONTHS: (n) =>
      employment && addMonths(employment.startDate, n) > at ? `Ancienneté inférieure à ${n} mois` : null,
    MIN_MONTHS_IN_POSITION: (n) =>
      source && addMonths(source.startDate, n) > at ? `Moins de ${n} mois sur le poste actuel` : null,
    NOT_ON_PROBATION: () => (employment && ctx.onProbation(employment, at) ? 'Période d’essai en cours' : null),
    NO_OPEN_MOVEMENT: () => (openCases(ctx, draft).length ? 'Un autre mouvement est déjà en cours' : null),
    DIRECTION: () => {
      const direction = directionBetween(ctx, source?.positionId, position?.id);
      if (type.direction === 'ANY' || !position) return null;
      if (direction === 'UNKNOWN') return 'Niveau non renseigné sur l’une des fiches de poste : à apprécier';
      return direction === type.direction ? null : 'Le niveau du poste visé ne correspond pas à ce type de mouvement';
    },
    TARGET_VACANT: () => {
      if (!position) return null;
      const holders = ctx.assignments.filter(
        (a) =>
          a.positionId === position.id &&
          a.kind !== 'interim' &&
          a.status !== 'CANCELLED' &&
          !moving.has(a.id) &&
          rangesOverlap(a.startDate, a.endDate, at, draft.plannedEndDate),
      );
      return holders.length >= (capacityOf(profile) ?? 1) ? 'Le poste visé n’a pas de place libre' : null;
    },
    TARGET_OPEN_TO_MOBILITY: () =>
      profile?.sections.occupancy?.[0]?.mobility === false ? 'La fiche du poste visé exclut la mobilité' : null,
    END_DATE_REQUIRED: () => (isTemporary(type.effect) && !draft.plannedEndDate ? 'Aucune date de fin prévue' : null),
    MAX_DURATION_MONTHS: (n) =>
      draft.plannedEndDate && draft.plannedEndDate >= addMonths(at, n) ? `Durée supérieure à ${n} mois` : null,
    MAX_EXTENSIONS: (n) => ((draft.extensions ?? 0) > n ? `Plus de ${n} prolongation(s)` : null),
    JUSTIFICATION_REQUIRED: () => (draft.justification?.trim() ? null : 'Justification écrite requise'),
    DISCIPLINARY_CASE_REQUIRED: () => (draft.disciplinaryCaseId ? null : 'Dossier disciplinaire à rattacher'),
    // Les pièces se réunissent pendant l'instruction : contrôle bloquant à la décision seulement.
    DOCUMENTS_COMPLETE: () => {
      const missing = type.requiredDocuments.filter((kind) => !ctx.documentKinds.includes(kind));
      return missing.length ? `Pièces manquantes : ${missing.join(', ')}` : null;
    },
  };
  for (const { rule, severity, value } of type.rules) {
    const message = rules[rule](value ?? 0);
    if (message) found.push({ code: rule, severity, message });
  }
  return found;
}

export type Stage = 'submit' | 'decide' | 'execute';

/** Constats qui arrêtent l'étape donnée. */
export const blockers = (findings: Finding[], stage: Stage): Finding[] =>
  findings.filter((f) => f.severity === 'BLOCKING' && !(stage === 'submit' && f.code === 'DOCUMENTS_COMPLETE'));
