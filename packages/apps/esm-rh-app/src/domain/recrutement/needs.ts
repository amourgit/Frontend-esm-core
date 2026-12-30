// Besoin de recrutement : la demande, son circuit d'approbation et la stratégie de voies.
import type { DateOnly } from '../dates';
import type { ContractType } from '../hr';
import type { ProcessDefinition } from '../process/definition';
import { canPass, definitionOf, type ProcessInstance } from '../process/instance';

/** Ordre de publication des voies interne (appel) et externe (offre publique). */
export type ChannelStrategy = 'INTERNAL' | 'EXTERNAL' | 'PARALLEL' | 'INTERNAL_THEN_EXTERNAL';
export const CHANNEL_STRATEGIES: ChannelStrategy[] = ['INTERNAL', 'EXTERNAL', 'PARALLEL', 'INTERNAL_THEN_EXTERNAL'];

export interface RecruitmentNeed {
  id: string;
  reference: string;
  positionId: string;
  headcount: number;
  contractType: ContractType;
  justification: string;
  targetStartDate?: DateOnly;
  strategy: ChannelStrategy;
  /** Relation de travail du demandeur : il n'approuve pas sa propre demande. */
  requestedBy: string;
  createdOn: DateOnly;
  cancelledOn?: DateOnly;
  process: ProcessInstance;
}

export type NeedStatus = 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export const NEED_PROCESS_KEY = 'recruitment-need';
export const NEED_GATE = 'approval';

/** Circuit de départ, remplaçable par organisation ou par Dimension. */
export const DEFAULT_NEED_PROCESS: ProcessDefinition = {
  key: NEED_PROCESS_KEY,
  name: 'Approbation d’un besoin',
  version: 1,
  dimensionId: null,
  active: true,
  gates: [{ id: NEED_GATE, label: 'Approbation' }],
  activities: [
    {
      id: 'hr-review',
      label: 'Instruction RH',
      kind: 'APPROVAL',
      owner: { type: 'ROLE', role: 'hr' },
      gate: NEED_GATE,
      severity: 'BLOCKING',
      origin: 'ORGANIZATION',
      slaDays: 5,
    },
    {
      id: 'budget',
      label: 'Disponibilité budgétaire',
      kind: 'EXTERNAL',
      owner: { type: 'SERVICE', service: 'finance' },
      gate: NEED_GATE,
      severity: 'BLOCKING',
      origin: 'ORGANIZATION',
      slaDays: 10,
    },
    {
      id: 'decision',
      label: 'Décision',
      kind: 'APPROVAL',
      owner: { type: 'ROLE', role: 'authority' },
      gate: NEED_GATE,
      severity: 'BLOCKING',
      origin: 'ORGANIZATION',
      dependsOn: ['hr-review', 'budget'],
    },
  ],
};

/** Déduit du dossier : un refus d'approbation rejette, un refus de service se reprend. */
export function needStatus(need: RecruitmentNeed): NeedStatus {
  if (need.cancelledOn) return 'CANCELLED';
  const refused = need.process.activities.some(
    (state) => state.status === 'FAILED' && definitionOf(need.process, state.activityId).kind === 'APPROVAL',
  );
  if (refused) return 'REJECTED';
  return canPass(need.process, NEED_GATE) ? 'APPROVED' : 'IN_REVIEW';
}
