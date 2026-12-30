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
  /**
   * Poste à pourvoir. Source unique du rattachement : la Dimension et les
   * Emplois associés se déduisent du poste (Postes → Dimensions,
   * PositionEmployment), jamais stockés en double sur l'offre.
   */
  positionId: string;
  openings: number;
  targetStartDate?: DateOnly;
  status: OpeningStatus;
  /** Besoin approuvé à l'origine de l'offre, s'il y en a un. */
  needId?: string;
}

export type ApplicationStage = 'APPLIED' | 'SCREENING' | 'INTERVIEW' | 'OFFER' | 'HIRED' | 'REJECTED' | 'WITHDRAWN';

export const APPLICATION_STAGES: ApplicationStage[] = [
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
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
  assigneeEmploymentId?: string;
}

// -- Commandes métier pures ----------------------------------------------------

export function createOpening(input: {
  code: string;
  title: string;
  positionId: string;
  openings?: number;
  targetStartDate?: DateOnly;
}): JobOpening {
  if (!input.code.trim() || !input.title.trim()) throw validation('code et title sont obligatoires');
  if (!input.positionId.trim()) throw validation('positionId requis');
  if (input.targetStartDate && !isDateOnly(input.targetStartDate)) {
    throw validation('targetStartDate invalide');
  }
  return {
    id: '',
    code: input.code.trim(),
    title: input.title.trim(),
    positionId: input.positionId.trim(),
    openings: Math.max(1, input.openings ?? 1),
    targetStartDate: input.targetStartDate,
    status: 'OPEN',
  };
}

const OPENING_TRANSITIONS: Record<OpeningStatus, OpeningStatus[]> = {
  OPEN: ['ON_HOLD', 'FILLED', 'CANCELLED'],
  ON_HOLD: ['OPEN', 'CANCELLED'],
  FILLED: ['OPEN'],
  CANCELLED: [],
};

/** Statut et nombre de places d'une offre évoluent ensemble, au regard des embauches déjà faites. */
export function assertOpeningChange(
  current: JobOpening,
  next: { status: OpeningStatus; openings: number },
  hired: number,
): void {
  if (next.status !== current.status && !OPENING_TRANSITIONS[current.status].includes(next.status)) {
    throw validation(`Changement de statut impossible : ${current.status} → ${next.status}`);
  }
  if (!Number.isFinite(next.openings) || next.openings < 1) throw validation('openings doit être un entier positif');
  if (next.openings < hired) throw validation(`${hired} embauche(s) déjà faite(s) sur cette offre`);
  if ((next.status === 'OPEN' || next.status === 'ON_HOLD') && next.openings === hired) {
    throw validation('Toutes les places sont pourvues');
  }
  if (next.status === 'FILLED' && hired < next.openings) throw validation('Des places restent à pourvoir');
}

/** Une candidature retirée n'empêche pas de postuler à nouveau. */
export function findDuplicateApplication(
  applications: JobApplication[],
  input: { openingId: string; personId?: string; email?: string },
): JobApplication | undefined {
  const email = input.email?.trim().toLowerCase();
  return applications.find(
    (item) =>
      item.openingId === input.openingId &&
      item.stage !== 'WITHDRAWN' &&
      ((!!input.personId && item.personId === input.personId) || (!!email && item.email?.toLowerCase() === email)),
  );
}

export function assertPersonExists(persons: Person[], personId: string): void {
  if (!persons.some((person) => person.id === personId)) throw notFound('Candidat', personId);
}

export function assertEmploymentExists(employments: Employment[], employmentId: string): void {
  if (!employments.some((employment) => employment.id === employmentId)) {
    throw notFound('Emploi', employmentId);
  }
}
