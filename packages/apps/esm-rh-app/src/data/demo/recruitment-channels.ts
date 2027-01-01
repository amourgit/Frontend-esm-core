import { proposalStatus } from '../../domain/recrutement/proposal';
import { conflict } from '../../domain/errors';
import { activeDecision, retainedKeys } from '../../domain/recrutement/deliberation';
import { recruitmentApplications, type TrunkSources } from '../../domain/recrutement/trunk';
import { todayDateOnly } from '../../domain/dates';
import type { ChannelContext } from '../../domain/recrutement/channels';
import { mobilityOf } from './mobility-context';
import type { DemoRhData } from './seed';

/** Les offres et candidatures des deux voies, lues sur le tronc commun. */
export function trunkSources(data: DemoRhData): TrunkSources {
  return {
    ...channelContext(data),
    movements: mobilityOf(data).cases,
    decisions: data.decisions,
    proposals: data.proposals,
  };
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

/** Dès qu'une proposition a été faite, l'embauche exige son acceptation, aux mêmes conditions. */
export function assertAccepted(
  data: DemoRhData,
  applicationKey: string,
  contract: { contractType: string; startDate: string; endDate?: string },
): void {
  const made = (data.proposals ?? []).filter((p) => p.applicationKey === applicationKey);
  if (!made.length) return;
  const accepted = made.find((p) => proposalStatus(p, todayDateOnly()) === 'ACCEPTED');
  if (!accepted) throw conflict('Aucune proposition n’est acceptée pour cette candidature');
  const { terms } = accepted;
  if (
    terms.contractType !== contract.contractType ||
    terms.startDate !== contract.startDate ||
    (terms.endDate ?? '') !== (contract.endDate ?? '')
  ) {
    throw conflict('Le contrat s’écarte des conditions acceptées : faites une nouvelle proposition');
  }
}
