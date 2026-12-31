// Appels à candidatures internes.
import { addMonths, type DateOnly } from '../dates';
import { isEmploymentInEffectAt, type Employment } from '../hr';

export type PostingStatus = 'DRAFT' | 'OPEN' | 'CLOSED' | 'FILLED' | 'CANCELLED';
export type CandidacyStatus = 'SUBMITTED' | 'SHORTLISTED' | 'INTERVIEW' | 'SELECTED' | 'NOT_SELECTED' | 'WITHDRAWN';

export interface Posting {
  id: string;
  reference: string;
  title: string;
  description?: string;
  positionId: string;
  /** Mouvement ouvert pour la personne retenue. */
  typeCode: string;
  opensOn: DateOnly;
  closesOn: DateOnly;
  seats: number;
  minSeniorityMonths?: number;
  status: PostingStatus;
  /** Besoin de recrutement dont découle l'appel, s'il y en a un. */
  needId?: string;
}

export interface Candidacy {
  id: string;
  postingId: string;
  employmentId: string;
  motivation: string;
  appliedOn: DateOnly;
  status: CandidacyStatus;
  /** Note sur 20 et appréciation : visibles des seuls gestionnaires. */
  score?: number;
  assessment?: string;
  fileId?: string;
  fileName?: string;
  movementId?: string;
}

export const isPostingOpen = (posting: Posting, at: DateOnly): boolean =>
  posting.status === 'OPEN' && posting.opensOn <= at && at <= posting.closesOn;

/** Raison qui empêche de candidater, ou `null`. */
export function ineligibility(
  posting: Posting,
  employment: Employment | undefined,
  currentPositionId: string | undefined,
  existing: Candidacy[],
  at: DateOnly,
): string | null {
  if (!isPostingOpen(posting, at)) return 'L’appel n’est pas ouvert';
  if (!employment || !isEmploymentInEffectAt(employment, at)) return 'Relation de travail non active';
  if (currentPositionId === posting.positionId) return 'Ce poste est déjà occupé par cette personne';
  if (existing.some((c) => c.postingId === posting.id && c.employmentId === employment.id)) {
    return 'Une candidature existe déjà pour cet appel';
  }
  if (posting.minSeniorityMonths && addMonths(employment.startDate, posting.minSeniorityMonths) > at) {
    return `Ancienneté minimale de ${posting.minSeniorityMonths} mois non atteinte`;
  }
  return null;
}
