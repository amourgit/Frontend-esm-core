import { todayDateOnly } from '../../domain/dates';
import type { ChannelContext } from '../../domain/recrutement/channels';
import { mobilityOf } from './mobility-context';
import type { DemoRhData } from './seed';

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
