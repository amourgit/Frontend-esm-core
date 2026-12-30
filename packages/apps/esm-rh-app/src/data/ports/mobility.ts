// Contrat du domaine mobilité : lectures et commandes, à implémenter par le futur backend.
import type { DateOnly } from '../../domain/dates';
import type { IssuedAct } from '../../domain/mobilite/acts';
import type { Candidacy, CandidacyStatus, Posting, PostingStatus } from '../../domain/mobilite/calls';
import type { MobilityNotification, Reminder } from '../../domain/mobilite/notifications';
import type {
  MobilityConfig,
  MovementCase,
  MovementDecision,
  MovementDocument,
  MovementEvent,
  MovementExecution,
  MovementStep,
  MovementTarget,
  MovementType,
  StepOutcome,
} from '../../domain/mobilite/model';
import type { Change, Finding } from '../../domain/mobilite/rules';

export interface MovementInput {
  employmentId: string;
  typeCode: string;
  originCode: string;
  reasonCode: string;
  target: MovementTarget;
  effectiveDate: DateOnly;
  plannedEndDate?: DateOnly | null;
  justification?: string;
  disciplinaryCaseId?: string;
  payrollImpact?: boolean;
}

export interface MovementDossier {
  movement: MovementCase;
  type: MovementType;
  requiresDecisionAct: boolean;
  changes: Change[];
  findings: Finding[];
  steps: MovementStep[];
  events: MovementEvent[];
  documents: MovementDocument[];
  decision?: MovementDecision;
  execution?: MovementExecution;
  acts: IssuedAct[];
  /** Autres dossiers du même groupe. */
  linked: MovementCase[];
}

export interface BatchLine {
  employmentId: string;
  positionId: string;
  fte: number;
}

export interface BatchInput {
  name: string;
  typeCode: string;
  originCode: string;
  reasonCode: string;
  effectiveDate: DateOnly;
  plannedEndDate?: DateOnly | null;
  /** Prise de fonction indivisible : tout ou rien. */
  together: boolean;
  lines: BatchLine[];
}

export interface BatchResult {
  done: number;
  errors: Array<{ reference: string; message: string }>;
}

export interface PostingView {
  posting: Posting;
  /** Toutes les candidatures pour un gestionnaire, la sienne seulement sinon. */
  candidacies: Candidacy[];
}

export interface MobilityExtraCommands {
  issueAct(input: { caseId: string; templateId: string }): Promise<IssuedAct>;
  remindMovement(input: { caseId: string }): Promise<void>;
  markNotificationRead(input: { notificationId: string }): Promise<void>;
  createPosting(input: Omit<Posting, 'id' | 'reference' | 'status'>): Promise<Posting>;
  setPostingStatus(input: { postingId: string; status: PostingStatus }): Promise<Posting>;
  applyToPosting(input: {
    postingId: string;
    employmentId: string;
    motivation: string;
    file?: File;
  }): Promise<Candidacy>;
  withdrawCandidacy(input: { candidacyId: string }): Promise<Candidacy>;
  assessCandidacy(input: {
    candidacyId: string;
    status: Exclude<CandidacyStatus, 'SELECTED' | 'WITHDRAWN'>;
    score?: number;
    assessment?: string;
  }): Promise<Candidacy>;
  /** Retient la personne et ouvre son dossier de mouvement, en brouillon. */
  selectCandidacy(input: { candidacyId: string; effectiveDate: DateOnly }): Promise<MovementCase>;
  createMovementBatch(input: BatchInput): Promise<string>;
  submitBatch(input: { batchId: string }): Promise<BatchResult>;
  /** Donne un avis favorable sur les étapes que cette personne peut traiter. */
  approveBatchSteps(input: { batchId: string; actorEmploymentId: string }): Promise<BatchResult>;
  decideBatch(input: {
    batchId: string;
    reference: string;
    authority: string;
    decidedOn: DateOnly;
  }): Promise<BatchResult>;
  executeBatch(input: { batchId: string; takenOfficeOn: DateOnly }): Promise<BatchResult>;
}

export interface MobilityRepository {
  postings(): Promise<PostingView[]>;
  notifications(recipientEmploymentId: string): Promise<MobilityNotification[]>;
  reminders(): Promise<Reminder[]>;
  /** Contrôles de chaque ligne d'une réorganisation, avant toute écriture. */
  previewBatch(input: BatchInput): Promise<Array<{ employmentId: string; findings: Finding[] }>>;
  /** Contenu d'une pièce ou d'un CV, sous les mêmes droits que son dossier. */
  file(fileId: string): Promise<Blob>;
  config(): Promise<MobilityConfig>;
  /** Les dossiers confidentiels ne sont rendus qu'aux responsables RH. */
  list(query?: { employmentId?: string }): Promise<MovementCase[]>;
  get(id: string): Promise<MovementDossier>;
  /** Simulation : ce qui changerait et ce qui s'y oppose, sans rien enregistrer. */
  preview(input: MovementInput): Promise<{ changes: Change[]; findings: Finding[] }>;
  /** Étapes qui attendent cette personne. */
  pendingFor(actorEmploymentId: string): Promise<Array<{ movement: MovementCase; step: MovementStep }>>;
}

export interface MobilityCommands extends MobilityExtraCommands {
  createMovement(input: MovementInput): Promise<MovementCase>;
  submitMovement(input: { caseId: string }): Promise<MovementCase>;
  decideMovementStep(input: {
    caseId: string;
    outcome: StepOutcome;
    comment?: string;
    actorEmploymentId?: string;
  }): Promise<MovementCase>;
  /** Confie l'étape en cours à une autre personne, avec motif (absence, poste vacant). */
  reassignMovementStep(input: { caseId: string; employmentId: string; note: string }): Promise<MovementCase>;
  holdMovement(input: { caseId: string; hold: boolean; note: string }): Promise<MovementCase>;
  cancelMovement(input: { caseId: string; note: string }): Promise<MovementCase>;
  addMovementDocument(input: { caseId: string; kind: string; reference: string; file?: File }): Promise<void>;
  recordMovementDecision(input: {
    caseId: string;
    reference: string;
    authority: string;
    decidedOn: DateOnly;
  }): Promise<MovementCase>;
  /** Prise de fonction ; les dossiers liés sont exécutés ensemble ou pas du tout. */
  executeMovement(input: { caseId: string; takenOfficeOn: DateOnly }): Promise<MovementCase>;
  extendMovement(input: { caseId: string; plannedEndDate: DateOnly; note: string }): Promise<MovementCase>;
  /** Retour : dernier jour d'exercice temporaire. */
  endMovement(input: { caseId: string; lastDay: DateOnly; note: string }): Promise<MovementCase>;
  linkMovements(input: { caseId: string; otherCaseId: string }): Promise<MovementCase>;
  saveMobilityConfig(config: MobilityConfig): Promise<MobilityConfig>;
}
