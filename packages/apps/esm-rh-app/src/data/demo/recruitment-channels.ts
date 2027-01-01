import { conflict } from '../../domain/errors';
import { activeDecision, retainedKeys } from '../../domain/recrutement/deliberation';
import { recruitmentApplications, type TrunkSources } from '../../domain/recrutement/trunk';
import { todayDateOnly } from '../../domain/dates';
import type { ChannelContext } from '../../domain/recrutement/channels';
import { mobilityOf } from './mobility-context';
import type { DemoRhData } from './seed';

/** Les offres et candidatures des deux voies, lues sur le tronc commun. */
export function trunkSources(data: DemoRhData): TrunkSources {
  return { ...channelContext(data), movements: mobilityOf(data).cases, decisions: data.decisions };
}

export function channelContext(data: DemoRhData): ChannelContext {
  const mobility = mobilityOf(data);
  return {
    postings: mobility.postings,
    candidacies: mobility.candidacies,
    openings: data.openings,
    applications: data.applications,
    droppedMovementIds: mobility.cases
      .filter((item) => item.status === 'REJECTED' || item.status === 'CANCELLED')
      .map((item) => item.id),
    today: todayDateOnly(),
  };
}

/** Une offre délibérée n'engage que ses retenus (liste d'attente comprise). */
export function assertRetained(data: DemoRhData, applicationKey: string, offerKey: string): void {
  const decision = activeDecision(data.decisions ?? [], offerKey);
  if (decision && !retainedKeys(decision, recruitmentApplications(trunkSources(data))).includes(applicationKey)) {
    throw conflict('Cette candidature n’a pas été retenue par la décision de l’offre');
  }
}
