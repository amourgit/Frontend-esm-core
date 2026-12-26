import type { DateOnly } from './dates';
// Circuits de validation configurables : chaque organisation définit ses étapes.

/** `hierarchy` : supérieur ; `hierarchy_next` : son supérieur ; `specific` : une personne désignée. */
export type ApproverRule = 'hierarchy' | 'hierarchy_next' | 'specific';

export type ApprovalScope = 'leave' | 'expense' | 'attendance' | 'overtime' | 'position';

export interface ApprovalStep {
  label: string;
  approver: ApproverRule;
  /** Délai de décision en jours, à partir de l’ouverture de l’étape. */
  slaDays?: number;
  /** Relation de travail désignée, pour `specific`. */
  employmentId?: string;
}

export interface ApprovalCircuit {
  id: string;
  name: string;
  /** Demandes concernées ; absent sur les anciens circuits, qui visent les congés. */
  scope?: ApprovalScope;
  /** Type de congé concerné ; `null` = circuit par défaut. */
  leaveTypeId: string | null;
  steps: ApprovalStep[];
}

export interface RequestStep {
  label: string;
  slaDays?: number;
  /** Posée à l’ouverture de l’étape, si elle a un délai. */
  dueDate?: DateOnly;
  approverEmploymentId: string | null;
}

/** Le circuit propre au type prime sur le circuit par défaut de la même portée. */
export function selectCircuit(
  circuits: ApprovalCircuit[],
  scope: ApprovalScope,
  leaveTypeId: string | null = null,
): ApprovalCircuit | undefined {
  const scoped = circuits.filter((c) => (c.scope ?? 'leave') === scope);
  return scoped.find((c) => c.leaveTypeId === leaveTypeId) ?? scoped.find((c) => c.leaveTypeId === null);
}

export interface SteppedRequest {
  approverEmploymentId?: string | null;
  steps?: RequestStep[];
  currentStep?: number;
}

/** Passe à l’étape suivante après une approbation ; `false` quand le circuit est terminé. */
export function advanceStep(request: SteppedRequest, today: DateOnly): boolean {
  const next = (request.currentStep ?? 0) + 1;
  if (!request.steps || next >= request.steps.length) return false;
  request.currentStep = next;
  request.steps[next] = openStep(request.steps[next], today);
  request.approverEmploymentId = request.steps[next].approverEmploymentId;
  return true;
}

/**
 * Désigne le valideur de chaque étape. Une étape sans valideur trouvé (ou égal
 * au demandeur) reste ouverte aux gestionnaires : elle n'est jamais sautée.
 */
export function buildRequestSteps(
  steps: ApprovalStep[],
  requester: string,
  superiorOf: (employmentId: string) => string | null,
): RequestStep[] {
  return steps.map((step) => {
    let approver: string | null = step.employmentId ?? null;
    if (step.approver !== 'specific') {
      approver = superiorOf(requester);
      if (step.approver === 'hierarchy_next') approver = approver ? superiorOf(approver) : null;
    }
    return { label: step.label, slaDays: step.slaDays, approverEmploymentId: approver === requester ? null : approver };
  });
}

/** Ouvre une étape : son échéance court à partir de ce jour. */
export function openStep(step: RequestStep, today: DateOnly): RequestStep {
  if (!step.slaDays) return step;
  const due = new Date(`${today}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + step.slaDays);
  return { ...step, dueDate: due.toISOString().slice(0, 10) as DateOnly };
}
