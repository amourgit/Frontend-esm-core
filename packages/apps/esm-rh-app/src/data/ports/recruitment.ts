import type { Proposal, ProposalTerms } from '../../domain/recrutement/proposal';
import type { Committee, Decision } from '../../domain/recrutement/deliberation';
import type { DateOnly } from '../../domain/dates';
import type { ContractType } from '../../domain/hr';
import type { ProcessDefinition } from '../../domain/process/definition';
import type { ChannelStrategy, RecruitmentNeed } from '../../domain/recrutement/needs';
import type { Scorecard, EvaluationGrid, OfferGrid } from '../../domain/recrutement/evaluation';

export interface CreateRecruitmentNeedInput {
  positionId: string;
  headcount: number;
  contractType: ContractType;
  justification: string;
  targetStartDate?: DateOnly;
  strategy: ChannelStrategy;
  requestedBy: string;
}

export interface RecordNeedActivityInput {
  needId: string;
  activityId: string;
  succeeded: boolean;
  /** Justificatif, requis pour la réponse d'un service saisie à la main. */
  evidence?: string;
  /** Requis pour un refus. */
  reason?: string;
}

export interface SubmitEvaluationInput {
  /** Clé du tronc commun : `INTERNAL:…` ou `EXTERNAL:…`. */
  applicationKey: string;
  evaluatorId: string;
  scores: Record<string, number>;
  comment?: string;
}

export interface EvaluationBoard {
  grids: EvaluationGrid[];
  offerGrids: OfferGrid[];
  scorecards: Scorecard[];
  committees: Committee[];
  decisions: Decision[];
  proposals: Proposal[];
}

export interface RecruitmentCommands {
  /** Place la candidature externe à l'étape « proposition ». */
  sendProposal(input: { applicationKey: string; terms: ProposalTerms; expiresOn: DateOnly }): Promise<Proposal>;
  /** Réponse saisie à la main, avec son justificatif ; un refus clôt la candidature. */
  answerProposal(input: {
    proposalId: string;
    accepted: boolean;
    evidence: string;
    comment?: string;
  }): Promise<Proposal>;
  withdrawProposal(input: { proposalId: string; reason: string; closeApplication: boolean }): Promise<Proposal>;
  setCommittee(input: { offerKey: string; memberIds: string[]; chairId: string }): Promise<Committee>;
  recuseMember(input: { offerKey: string; memberId: string; reason: string }): Promise<Committee>;
  /** Fige le classement au procès-verbal. */
  recordDecision(input: {
    offerKey: string;
    retained: string[];
    waiting: string[];
    justification?: string;
  }): Promise<Decision>;
  /** Possible tant que personne n'est engagé ; la décision annulée reste au dossier. */
  revokeDecision(input: { offerKey: string; reason: string }): Promise<Decision>;
  /** Les offres où l'acteur concourt n'y figurent pas. */
  getEvaluationBoard(): Promise<EvaluationBoard>;
  saveEvaluationGrid(input: Omit<EvaluationGrid, 'id'> & { id?: string }): Promise<EvaluationGrid>;
  /** Choisit la grille d'une offre, tant qu'aucune note n'est saisie. */
  setOfferGrid(input: { offerKey: string; gridId: string }): Promise<OfferGrid>;
  /** Une nouvelle saisie du même évaluateur remplace la précédente. */
  submitEvaluation(input: SubmitEvaluationInput): Promise<Scorecard>;
  listRecruitmentNeeds(): Promise<RecruitmentNeed[]>;
  createRecruitmentNeed(input: CreateRecruitmentNeedInput): Promise<RecruitmentNeed>;
  recordNeedActivity(input: RecordNeedActivityInput): Promise<RecruitmentNeed>;
  cancelRecruitmentNeed(needId: string): Promise<RecruitmentNeed>;
  /** Publie une nouvelle version d'un processus, pour l'organisation ou une Dimension. */
  saveProcessDefinition(input: Omit<ProcessDefinition, 'version'>): Promise<ProcessDefinition>;
}
