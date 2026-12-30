import type { DateOnly } from '../dates';
import { canDecide, dueOn, excludingSubject, rejectsCase } from '../process/steps';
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
      approverEmploymentId: def.actor === 'employee' ? resolved : excludingSubject(resolved, movement.employmentId),
      dueDate: order === 0 ? dueOn(today, def.slaDays) : undefined,
    };
  });
}

export const canDecideStep = (movement: MovementCase, step: MovementStep, actor: string): boolean =>
  canDecide(
    {
      kind: step.kind,
      subject: movement.employmentId,
      requestedBy: movement.requestedBy,
      approver: step.approverEmploymentId,
      ownConsent: step.kind === 'CONSENT' && step.actor === 'employee',
    },
    actor,
  );

export const rejects = (step: MovementStep, outcome: StepOutcome): boolean => rejectsCase(step.kind, outcome);
