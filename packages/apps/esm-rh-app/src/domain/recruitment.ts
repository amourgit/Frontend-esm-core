import { isDateOnly, type DateOnly } from './dates';
import type { Employment, Person } from './hr';
import { conflict, notFound, validation } from './errors';

// -----------------------------------------------------------------------------
// Recrutement — besoins/offres, candidatures, entretiens, décision, embauche
// -----------------------------------------------------------------------------

export type OpeningStatus = 'OPEN' | 'ON_HOLD' | 'FILLED' | 'CANCELLED';

export interface JobOpening {
  id: string;
  code: string;
  title: string;
  jobId?: string;
  dimensionId: string;
  openings: number;
  targetStartDate?: DateOnly;
  status: OpeningStatus;
}

export type ApplicationStage =
  | 'APPLIED'
  | 'SCREENING'
  | 'INTERVIEW'
  | 'OFFER'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN';

export const APPLICATION_STAGES: ApplicationStage[] = [
  'APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED', 'WITHDRAWN',
];

export interface Interview {
  id: string;
  at: string; // YYYY-MM-DDTHH:MM
  kind: string; // 'technique' | 'rh' | 'direction' | ...
  feedback?: string;
  rating?: number; // 1..5
}

export interface JobApplication {
  id: string;
  openingId: string;
  /** Candidat externe : pas de `personId` tant qu'il n'est pas embauché. */
  personId?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  stage: ApplicationStage;
  interviews: Interview[];
  appliedAt: DateOnly;
  decidedAt?: DateOnly | null;
  rejectionReason?: string;
}

export function canAdvanceStage(from: ApplicationStage, to: ApplicationStage): boolean {
  const order: ApplicationStage[] = ['APPLIED', 'SCREENING', 'INTERVIEW', 'OFFER', 'HIRED'];
  const terminal: ApplicationStage[] = ['REJECTED', 'WITHDRAWN'];
  if (terminal.includes(from)) return false;
  if (terminal.includes(to)) return true;
  return order.indexOf(to) === order.indexOf(from) + 1;
}

export function assertStageTransition(from: ApplicationStage, to: ApplicationStage): void {
  if (from === to) throw conflict('La candidature est déjà dans cette étape');
  if (!canAdvanceStage(from, to)) {
    throw validation(`Transition d’étape impossible : ${from} → ${to}`);
  }
}

// -----------------------------------------------------------------------------
// Parcours — tâches d'intégration, mobilité, départ
// -----------------------------------------------------------------------------

export type JourneyKind = 'ONBOARDING' | 'MOBILITY' | 'OFFBOARDING';
export type JourneyTaskStatus = 'TODO' | 'DONE' | 'CANCELLED';

export interface JourneyTask {
  id: string;
  employmentId: string;
  kind: JourneyKind;
  title: string;
  description?: string;
  dueDate?: DateOnly;
  status: JourneyTaskStatus;
}

// -- Commandes métier pures ----------------------------------------------------

export function createOpening(input: {
  code: string; title: string; dimensionId: string; openings?: number;
  jobId?: string; targetStartDate?: DateOnly;
}): JobOpening {
  if (!input.code.trim() || !input.title.trim()) throw validation('code et title sont obligatoires');
  if (!isDateOnly(input.dimensionId)) throw validation('dimensionId invalide');
  if (input.targetStartDate && !isDateOnly(input.targetStartDate)) {
    throw validation('targetStartDate invalide');
  }
  return {
    id: '',
    code: input.code.trim(),
    title: input.title.trim(),
    jobId: input.jobId,
    dimensionId: input.dimensionId,
    openings: Math.max(1, input.openings ?? 1),
    targetStartDate: input.targetStartDate,
    status: 'OPEN',
  };
}

export function assertPersonExists(persons: Person[], personId: string): void {
  if (!persons.some((person) => person.id === personId)) throw notFound('Personne', personId);
}

export function assertEmploymentExists(employments: Employment[], employmentId: string): void {
  if (!employments.some((employment) => employment.id === employmentId)) {
    throw notFound('Emploi', employmentId);
  }
}
