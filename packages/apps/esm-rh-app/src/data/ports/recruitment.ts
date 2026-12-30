import type { DateOnly } from '../../domain/dates';
import type { ContractType } from '../../domain/hr';
import type { ProcessDefinition } from '../../domain/process/definition';
import type { ChannelStrategy, RecruitmentNeed } from '../../domain/recrutement/needs';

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

export interface RecruitmentCommands {
  listRecruitmentNeeds(): Promise<RecruitmentNeed[]>;
  createRecruitmentNeed(input: CreateRecruitmentNeedInput): Promise<RecruitmentNeed>;
  recordNeedActivity(input: RecordNeedActivityInput): Promise<RecruitmentNeed>;
  cancelRecruitmentNeed(needId: string): Promise<RecruitmentNeed>;
  /** Publie une nouvelle version d'un processus, pour l'organisation ou une Dimension. */
  saveProcessDefinition(input: Omit<ProcessDefinition, 'version'>): Promise<ProcessDefinition>;
}
