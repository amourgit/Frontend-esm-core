// Tronc commun aux deux voies : appels internes et offres externes lus avec les mêmes statuts.
// Les données restent chez leur module ; les actions passent par ses commandes.
import type { DateOnly } from '../dates';
import type { Candidacy, CandidacyStatus, Posting } from '../mobilite/calls';
import type { MovementStatus } from '../mobilite/model';
import type { ApplicationStage, JobApplication, JobOpening } from '../recruitment';
import type { Channel } from './channels';
import { retainedKeys, type Decision } from './deliberation';
import { liveProposal, type Proposal } from './proposal';

/** Statuts stables, quels que soient les noms d'étapes de la voie. */
export type SystemStage = 'RECEIVED' | 'EVALUATING' | 'SELECTED' | 'PROPOSED' | 'HIRED' | 'CLOSED';
export const SYSTEM_STAGES: SystemStage[] = ['RECEIVED', 'EVALUATING', 'SELECTED', 'PROPOSED', 'HIRED', 'CLOSED'];

export type OfferStatus = 'DRAFT' | 'OPEN' | 'SUSPENDED' | 'CLOSED' | 'FILLED' | 'CANCELLED';

export interface RecruitmentOffer {
  /** Unique sur les deux voies : `INTERNAL:…` ou `EXTERNAL:…`. */
  key: string;
  channel: Channel;
  reference: string;
  title: string;
  positionId: string;
  seats: number;
  status: OfferStatus;
  needId?: string;
  closesOn?: DateOnly;
}

export interface RecruitmentApplication {
  key: string;
  offerKey: string;
  channel: Channel;
  /** Un employé pour la voie interne, un nom (et parfois une Personne) pour l'externe. */
  employmentId?: string;
  personId?: string;
  name?: string;
  stage: SystemStage;
  /** Étape d'origine, pour le libellé propre à la voie. */
  sourceStage: ApplicationStage | CandidacyStatus;
  appliedOn: DateOnly;
}

const EXTERNAL_STAGES: Record<ApplicationStage, SystemStage> = {
  APPLIED: 'RECEIVED',
  SCREENING: 'EVALUATING',
  INTERVIEW: 'EVALUATING',
  OFFER: 'PROPOSED',
  HIRED: 'HIRED',
  REJECTED: 'CLOSED',
  WITHDRAWN: 'CLOSED',
};

const INTERNAL_STAGES: Record<CandidacyStatus, SystemStage> = {
  SUBMITTED: 'RECEIVED',
  SHORTLISTED: 'EVALUATING',
  INTERVIEW: 'EVALUATING',
  SELECTED: 'SELECTED',
  NOT_SELECTED: 'CLOSED',
  WITHDRAWN: 'CLOSED',
};

/** Une candidature interne retenue suit ensuite son mouvement. */
function internalStage(candidacy: Candidacy, movement: MovementStatus | undefined): SystemStage {
  if (candidacy.status === 'SELECTED') {
    if (movement === 'IN_FORCE' || movement === 'COMPLETED') return 'HIRED';
    if (movement === 'REJECTED' || movement === 'CANCELLED') return 'CLOSED';
  }
  return INTERNAL_STAGES[candidacy.status];
}

export interface TrunkSources {
  openings: JobOpening[];
  applications: JobApplication[];
  postings: Posting[];
  candidacies: Candidacy[];
  movements: Array<{ id: string; status: MovementStatus }>;
  today: DateOnly;
  /** Une candidature retenue par la commission apparaît comme telle. */
  decisions?: Decision[];
  proposals?: Proposal[];
}

export function recruitmentOffers({ openings, postings, today }: TrunkSources): RecruitmentOffer[] {
  return [
    ...postings.map((posting) => ({
      key: `INTERNAL:${posting.id}`,
      channel: 'INTERNAL' as const,
      reference: posting.reference,
      title: posting.title,
      positionId: posting.positionId,
      seats: posting.seats,
      // Un appel dont la date est passée n'accepte plus personne.
      status: posting.status === 'OPEN' && posting.closesOn < today ? ('CLOSED' as const) : posting.status,
      needId: posting.needId,
      closesOn: posting.closesOn,
    })),
    ...openings.map((opening) => ({
      key: `EXTERNAL:${opening.id}`,
      channel: 'EXTERNAL' as const,
      reference: opening.code,
      title: opening.title,
      positionId: opening.positionId,
      seats: opening.openings,
      status: opening.status === 'ON_HOLD' ? ('SUSPENDED' as const) : opening.status,
      needId: opening.needId,
    })),
  ];
}

export function recruitmentApplications(sources: TrunkSources): RecruitmentApplication[] {
  const listed = baseApplications(sources);
  const retained = new Set((sources.decisions ?? []).filter((d) => !d.revoked).flatMap((d) => retainedKeys(d, listed)));
  return listed.map((a) => {
    if (a.stage === 'CLOSED' || a.stage === 'HIRED') return a;
    if (liveProposal(sources.proposals ?? [], a.key, sources.today)) return { ...a, stage: 'PROPOSED' };
    return retained.has(a.key) && a.stage !== 'PROPOSED' ? { ...a, stage: 'SELECTED' } : a;
  });
}

function baseApplications({ applications, candidacies, movements }: TrunkSources): RecruitmentApplication[] {
  return [
    ...candidacies.map((candidacy) => ({
      key: `INTERNAL:${candidacy.id}`,
      offerKey: `INTERNAL:${candidacy.postingId}`,
      channel: 'INTERNAL' as const,
      employmentId: candidacy.employmentId,
      stage: internalStage(candidacy, movements.find((m) => m.id === candidacy.movementId)?.status),
      sourceStage: candidacy.status,
      appliedOn: candidacy.appliedOn,
    })),
    ...applications.map((application) => ({
      key: `EXTERNAL:${application.id}`,
      offerKey: `EXTERNAL:${application.openingId}`,
      channel: 'EXTERNAL' as const,
      personId: application.personId,
      name: `${application.firstName} ${application.lastName}`,
      stage: EXTERNAL_STAGES[application.stage],
      sourceStage: application.stage,
      appliedOn: application.appliedAt,
    })),
  ];
}
