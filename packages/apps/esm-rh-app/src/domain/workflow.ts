// Circuits de validation configurables : chaque organisation définit ses étapes.

/** `hierarchy` : supérieur ; `hierarchy_next` : son supérieur ; `specific` : une personne désignée. */
export type ApproverRule = 'hierarchy' | 'hierarchy_next' | 'specific';

export interface ApprovalStep {
  label: string;
  approver: ApproverRule;
  /** Relation de travail désignée, pour `specific`. */
  employmentId?: string;
}

export interface ApprovalCircuit {
  id: string;
  name: string;
  /** Type de congé concerné ; `null` = circuit par défaut. */
  leaveTypeId: string | null;
  steps: ApprovalStep[];
}

export interface RequestStep {
  label: string;
  approverEmploymentId: string | null;
}

/** Le circuit propre au type prime sur le circuit par défaut. */
export function selectCircuit(circuits: ApprovalCircuit[], leaveTypeId: string): ApprovalCircuit | undefined {
  return circuits.find((c) => c.leaveTypeId === leaveTypeId) ?? circuits.find((c) => c.leaveTypeId === null);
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
    return { label: step.label, approverEmploymentId: approver === requester ? null : approver };
  });
}
