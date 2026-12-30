import { addDays, type DateOnly } from '../dates';
import type { MovementCase, MovementProcess, MovementStep, MovementType, StepOutcome } from './model';

export const processFor = (type: MovementType, originCode: string, processes: MovementProcess[]) =>
  processes.find((p) => p.id === (type.processByOrigin?.[originCode] ?? type.processId));

export interface Actors {
  currentManager: string | null;
  currentManagerNext: string | null;
  targetManager: string | null;
}

/** Une étape sans acteur trouvé reste ouverte aux gestionnaires : elle n'est jamais sautée. */
export function buildSteps(
  movement: Pick<MovementCase, 'id' | 'round' | 'employmentId'>,
  process: MovementProcess,
  actors: Actors,
  today: DateOnly,
): Array<Omit<MovementStep, 'id'>> {
  return process.steps.map((def, order) => {
    const resolved = {
      employee: movement.employmentId,
      current_manager: actors.currentManager,
      current_manager_next: actors.currentManagerNext,
      target_manager: actors.targetManager,
      hr: null,
      specific: def.employmentId ?? null,
    }[def.actor];
    return {
      caseId: movement.id,
      round: movement.round,
      order,
      label: def.label,
      kind: def.kind,
      actor: def.actor,
      approverEmploymentId: def.actor !== 'employee' && resolved === movement.employmentId ? null : resolved,
      dueDate: order === 0 && def.slaDays ? addDays(today, def.slaDays) : undefined,
    };
  });
}

/** Personne ne décide de son propre dossier, hors accord personnel ; l'initiateur ne le valide pas. */
export function canDecideStep(movement: MovementCase, step: MovementStep, actor: string): boolean {
  if (step.kind === 'CONSENT' && step.actor === 'employee') return actor === movement.employmentId;
  if (actor === movement.employmentId) return false;
  if (step.kind === 'APPROVAL' && actor === movement.requestedBy) return false;
  return step.approverEmploymentId === null || step.approverEmploymentId === actor;
}

export const rejects = (step: MovementStep, outcome: StepOutcome): boolean =>
  outcome === 'UNFAVOURABLE' && (step.kind === 'APPROVAL' || step.kind === 'CONSENT');
