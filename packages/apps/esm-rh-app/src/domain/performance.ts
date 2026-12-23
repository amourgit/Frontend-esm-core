import type { DateOnly } from './dates';
import { isDateOnly } from './dates';
import { conflict, validation } from './errors';

// -----------------------------------------------------------------------------
// Performance — cycles d'évaluation, objectifs, évaluations
//   Règle §8 : évaluation et objectifs rattachés à une affectation OU un mandat.
// -----------------------------------------------------------------------------

export type ReviewCycleStatus = 'DRAFT' | 'OPEN' | 'CLOSED';

export interface ReviewCycle {
  id: string;
  code: string;
  name: string;
  startDate: DateOnly;
  endDate: DateOnly;
  status: ReviewCycleStatus;
}

export type ObjectiveStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';

export interface Objective {
  id: string;
  cycleId: string;
  employmentId: string;
  /** L'objectif porte sur une affectation ou un mandat (jamais les deux). */
  assignmentId?: string;
  mandateId?: string;
  title: string;
  target?: string;
  /** Progression 0..100. */
  progress: number;
  status: ObjectiveStatus;
}

/**
 * Circuit d'évaluation (rapport §2) : DRAFT → SELF_REVIEW (auto-évaluation du
 * salarié) → SUBMITTED (évaluation du manager) → VALIDATED (DRH) → APPROVED
 * (direction). Chaque étape est tracée dans le journal d'audit.
 */
export type EvaluationStatus = 'DRAFT' | 'SELF_REVIEW' | 'SUBMITTED' | 'VALIDATED' | 'APPROVED';

export interface Evaluation {
  id: string;
  cycleId: string;
  employmentId: string;
  assignmentId?: string;
  mandateId?: string;
  /** Auto-évaluation du salarié (note 1..5 + commentaire). */
  selfRating?: number;
  selfComment?: string;
  selfEvaluatedAt?: DateOnly | null;
  /** Note consolidée du manager (fixée à l'étape SUBMITTED). */
  rating?: number;
  strengths?: string;
  improvements?: string;
  status: EvaluationStatus;
  validatedByEmploymentId?: string;
  validatedAt?: DateOnly | null;
  /** Approbation direction (étape finale du circuit). */
  approvedByEmploymentId?: string;
  approvedAt?: DateOnly | null;
}

// -----------------------------------------------------------------------------
// Talents — compétences (personne) et certifications (personne, §8)
// -----------------------------------------------------------------------------

export interface Skill {
  id: string;
  personId: string;
  name: string;
  /** Niveau 1..5. */
  level: number;
}

export interface Certification {
  id: string;
  personId: string;
  name: string;
  issuer?: string;
  issuedAt?: DateOnly;
  expiresAt?: DateOnly | null;
}

// -----------------------------------------------------------------------------
// Règles pures
// -----------------------------------------------------------------------------

export function assertObjectiveScope(objective: Pick<Objective, 'assignmentId' | 'mandateId'>): void {
  if (objective.assignmentId && objective.mandateId) {
    throw validation('Un objectif porte sur une affectation OU un mandat, pas les deux');
  }
}

export function assertRating(rating: number | undefined): void {
  if (rating === undefined) return;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw validation('La note doit être un entier entre 1 et 5');
  }
}

export function assertSkillLevel(level: number): void {
  if (!Number.isInteger(level) || level < 1 || level > 5) {
    throw validation('Le niveau doit être un entier entre 1 et 5');
  }
}

export function assertCertificationDates(issuedAt?: DateOnly, expiresAt?: DateOnly | null): void {
  if (issuedAt !== undefined && !isDateOnly(issuedAt)) throw validation('issuedAt invalide');
  if (expiresAt !== undefined && expiresAt !== null) {
    if (!isDateOnly(expiresAt)) throw validation('expiresAt invalide');
    if (issuedAt && expiresAt < issuedAt) throw validation('expiresAt antérieure à issuedAt');
  }
}

export function assertCycleDates(startDate: DateOnly, endDate: DateOnly): void {
  if (!isDateOnly(startDate) || !isDateOnly(endDate)) throw validation('Dates de cycle invalides');
  if (endDate < startDate) throw validation('La fin du cycle précède son début');
}

export function canTransitionCycle(from: ReviewCycleStatus, to: ReviewCycleStatus): boolean {
  const order: ReviewCycleStatus[] = ['DRAFT', 'OPEN', 'CLOSED'];
  return order.indexOf(to) === order.indexOf(from) + 1;
}

export function assertCycleTransition(from: ReviewCycleStatus, to: ReviewCycleStatus): void {
  if (!canTransitionCycle(from, to)) {
    throw conflict(`Transition de cycle impossible : ${from} → ${to}`);
  }
}

export function assertEvaluationTransition(from: EvaluationStatus, to: EvaluationStatus): void {
  const order: EvaluationStatus[] = ['DRAFT', 'SELF_REVIEW', 'SUBMITTED', 'VALIDATED', 'APPROVED'];
  // SELF_REVIEW est répétable (le salarié peut compléter/rectifier son auto-évaluation).
  if (from === 'SELF_REVIEW' && to === 'SELF_REVIEW') return;
  if (order.indexOf(to) !== order.indexOf(from) + 1) {
    throw conflict(`Transition d’évaluation impossible : ${from} → ${to}`);
  }
}

// -----------------------------------------------------------------------------
// Succession — poste critique → successeur potentiel (§1, §8 du rapport)
// -----------------------------------------------------------------------------

export type SuccessionStatus = 'IDENTIFIED' | 'PREPARING' | 'READY' | 'CLOSED';

export interface SuccessionPlan {
  id: string;
  positionId: string;
  /** Emploi du successeur potentiel. */
  successorEmploymentId?: string;
  /** Niveau de préparation 1..5. */
  readiness: number;
  status: SuccessionStatus;
  notes?: string;
}

export function assertSuccessionReadiness(readiness: number): void {
  if (!Number.isInteger(readiness) || readiness < 1 || readiness > 5) {
    throw validation('Le niveau de préparation doit être un entier entre 1 et 5');
  }
}
