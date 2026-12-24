import type { RequestStep } from './workflow';
import type { DateOnly } from './dates';
import { isDateOnly } from './dates';
import { conflict, validation } from './errors';

// -----------------------------------------------------------------------------
// Frais — notes de frais rattachées à l'emploi, imputées à une affectation
//   choisie (§8) ; circuit de validation par le valideur résolu.
// -----------------------------------------------------------------------------

export type ExpenseClaimStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PAID';

export interface ExpenseClaim {
  id: string;
  employmentId: string;
  /** Affectation imputée (obligatoire à la soumission, §8). */
  assignmentId?: string;
  kind: string; // 'mission' | 'transport' | 'fournitures' | ...
  label: string;
  amount: number;
  currency: string;
  incurredAt: DateOnly;
  status: ExpenseClaimStatus;
  approverEmploymentId?: string | null;
  steps?: RequestStep[];
  currentStep?: number;
  decidedByEmploymentId?: string;
  decidedAt?: DateOnly | null;
  decisionComment?: string;
}

export function assertExpenseClaim(claim: Pick<ExpenseClaim, 'amount' | 'label' | 'assignmentId' | 'status'>): void {
  if (!claim.label.trim()) throw validation('Le libellé est obligatoire');
  if (!Number.isFinite(claim.amount) || claim.amount <= 0) {
    throw validation('Le montant doit être strictement positif');
  }
  if ((claim.status === 'SUBMITTED' || claim.status === 'APPROVED' || claim.status === 'PAID') && !claim.assignmentId) {
    throw validation('Une note de frais soumise doit être imputée à une affectation');
  }
}

// -----------------------------------------------------------------------------
// Documents — modèles, attestations, échéances
// -----------------------------------------------------------------------------

export type DocumentKind = 'ATTESTATION' | 'CONTRACT' | 'POLICY' | 'CERTIFICATE' | 'OTHER';

export interface HrDocument {
  id: string;
  /** Document rattaché à une personne et/ou à un emploi. */
  personId?: string;
  employmentId?: string;
  kind: DocumentKind;
  title: string;
  reference?: string;
  issuedAt?: DateOnly;
  expiresAt?: DateOnly | null;
}

export function assertDocumentDates(issuedAt?: DateOnly, expiresAt?: DateOnly | null): void {
  if (issuedAt !== undefined && !isDateOnly(issuedAt)) throw validation('issuedAt invalide');
  if (expiresAt !== undefined && expiresAt !== null) {
    if (!isDateOnly(expiresAt)) throw validation('expiresAt invalide');
    if (issuedAt && expiresAt < issuedAt) throw validation('expiresAt antérieure à issuedAt');
  }
}

// -----------------------------------------------------------------------------
// Relations — réclamations, discipline, confidentialité
// -----------------------------------------------------------------------------

export type RelationCaseKind = 'GRIEVANCE' | 'DISCIPLINARY' | 'OTHER';
export type RelationCaseStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';

export interface RelationCase {
  id: string;
  personId: string;
  kind: RelationCaseKind;
  subject: string;
  description?: string;
  status: RelationCaseStatus;
  /** Dossier confidentiel : visible uniquement des RH/gestionnaires. */
  confidential: boolean;
  createdAt: DateOnly;
  resolvedAt?: DateOnly | null;
}

export function canTransitionCase(from: RelationCaseStatus, to: RelationCaseStatus): boolean {
  const order: RelationCaseStatus[] = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'];
  return order.indexOf(to) === order.indexOf(from) + 1;
}

export function assertCaseTransition(from: RelationCaseStatus, to: RelationCaseStatus): void {
  if (!canTransitionCase(from, to)) {
    throw conflict(`Transition de dossier impossible : ${from} → ${to}`);
  }
}

// -----------------------------------------------------------------------------
// Accidents du travail et maladies professionnelles (§1, §2 du rapport :
// déclaration à la CNSS sous 2 jours, suivi AT-MP)
// -----------------------------------------------------------------------------

export type WorkIncidentKind = 'ACCIDENT' | 'OCCUPATIONAL_DISEASE';
export type WorkIncidentStatus = 'DECLARED' | 'UNDER_INVESTIGATION' | 'CLOSED';

export interface WorkIncident {
  id: string;
  employmentId: string;
  kind: WorkIncidentKind;
  occurredAt: DateOnly;
  description: string;
  /** Date limite de déclaration CNSS (occurredAt + 2 jours). */
  declarationDueAt: DateOnly;
  status: WorkIncidentStatus;
  cnssDeclaredAt?: DateOnly | null;
}
