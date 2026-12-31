// Voies d'un besoin : appel interne (mobilité) et offre externe, sur les mêmes places.
import type { DateOnly } from '../dates';
import type { Candidacy, Posting } from '../mobilite/calls';
import type { JobApplication, JobOpening } from '../recruitment';
import { needStatus, type RecruitmentNeed } from './needs';

export type Channel = 'INTERNAL' | 'EXTERNAL';

export interface ChannelContext {
  postings: Posting[];
  candidacies: Candidacy[];
  openings: JobOpening[];
  applications: JobApplication[];
  /** Mouvements rejetés ou annulés : la place qu'ils visaient se libère. */
  droppedMovementIds: string[];
  today: DateOnly;
}

const postingsOf = (need: RecruitmentNeed, context: ChannelContext) =>
  context.postings.filter((posting) => posting.needId === need.id && posting.status !== 'CANCELLED');

/** Places du besoin que ni un candidat interne retenu ni une embauche n'occupent. */
export function remainingSeats(need: RecruitmentNeed, context: ChannelContext): number {
  const postings = new Set(context.postings.filter((p) => p.needId === need.id).map((p) => p.id));
  const openings = new Set(context.openings.filter((o) => o.needId === need.id).map((o) => o.id));
  const selected = context.candidacies.filter(
    (c) => postings.has(c.postingId) && c.status === 'SELECTED' && !context.droppedMovementIds.includes(c.movementId!),
  ).length;
  const hired = context.applications.filter((a) => openings.has(a.openingId) && a.stage === 'HIRED').length;
  return Math.max(0, need.headcount - selected - hired);
}

const stillRunning = (posting: Posting, today: DateOnly) =>
  posting.status === 'DRAFT' || (posting.status === 'OPEN' && posting.closesOn >= today);

/** Raison qui interdit de lancer une voie pour ce besoin, ou `null`. */
export function channelBlocker(need: RecruitmentNeed, channel: Channel, context: ChannelContext): string | null {
  if (needStatus(need) !== 'APPROVED') return 'Le besoin n’est pas approuvé';
  if (need.strategy === (channel === 'INTERNAL' ? 'EXTERNAL' : 'INTERNAL')) {
    return channel === 'INTERNAL'
      ? 'Ce besoin se pourvoit par la voie externe seulement'
      : 'Ce besoin se pourvoit en interne seulement';
  }
  if (!remainingSeats(need, context)) return 'Toutes les places du besoin sont pourvues';

  const postings = postingsOf(need, context);
  const live =
    channel === 'INTERNAL'
      ? postings.some((posting) => stillRunning(posting, context.today))
      : context.openings.some((o) => o.needId === need.id && (o.status === 'OPEN' || o.status === 'ON_HOLD'));
  if (live) return channel === 'INTERNAL' ? 'Un appel interne est déjà en cours' : 'Une offre est déjà en cours';

  if (channel === 'EXTERNAL' && need.strategy === 'INTERNAL_THEN_EXTERNAL') {
    if (!postings.length || postings.some((posting) => stillRunning(posting, context.today))) {
      return 'L’appel interne doit d’abord être clos';
    }
    const ids = new Set(postings.map((posting) => posting.id));
    const undecided = context.candidacies.some(
      (c) => ids.has(c.postingId) && ['SUBMITTED', 'SHORTLISTED', 'INTERVIEW'].includes(c.status),
    );
    if (undecided) return 'Décidez d’abord les candidatures internes';
  }
  return null;
}
