// Proposition au candidat externe : des conditions, une échéance, une réponse prouvée.
// La voie interne recueille le consentement dans le circuit de mobilité.
import type { DateOnly } from '../dates';
import type { ContractType } from '../hr';

/** Sans montant : la rémunération relève de la paie. */
export interface ProposalTerms {
  contractType: ContractType;
  startDate: DateOnly;
  endDate?: DateOnly;
  termReason?: string;
  weeklyHours?: number;
  fte: number;
  notes?: string;
}

export interface Proposal {
  id: string;
  applicationKey: string;
  offerKey: string;
  terms: ProposalTerms;
  sentOn: DateOnly;
  expiresOn: DateOnly;
  response?: { accepted: boolean; on: DateOnly; evidence: string; comment?: string };
  withdrawn?: { on: DateOnly; reason: string };
}

export type ProposalStatus = 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'WITHDRAWN';

export function proposalStatus(proposal: Proposal, today: DateOnly): ProposalStatus {
  if (proposal.withdrawn) return 'WITHDRAWN';
  if (proposal.response) return proposal.response.accepted ? 'ACCEPTED' : 'DECLINED';
  return proposal.expiresOn < today ? 'EXPIRED' : 'SENT';
}

/** La proposition en cours ou acceptée d'une candidature : il n'y en a qu'une. */
export const liveProposal = (proposals: Proposal[], applicationKey: string, today: DateOnly): Proposal | undefined =>
  proposals.find((p) => p.applicationKey === applicationKey && ['SENT', 'ACCEPTED'].includes(proposalStatus(p, today)));
