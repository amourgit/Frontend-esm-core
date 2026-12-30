// Mobilité et mouvements internes : modèle. Domaine autonome ; il ne touche aux affectations
// qu'à la prise de fonction et au retour. Nature, origine, motif et destination restent séparés.
import type { DateOnly } from '../dates';
import type { ActTemplate, IssuedAct } from './acts';
import type { Candidacy, Posting } from './calls';
import type { MobilityNotification } from './notifications';

/** Ce que la prise de fonction fait aux affectations. */
export type MovementEffect =
  /** Définitif : clôt l'affectation d'origine et en crée une principale. */
  | 'REPLACE'
  /** Temporaire : le poste d'origine reste réservé, hors quotité. */
  | 'SUBSTITUTE'
  /** Temporaire : responsabilité ajoutée au poste d'origine. */
  | 'CUMULATE'
  /** Délégation de fonctions : tracée, sans affectation. */
  | 'NONE';
export type Direction = 'UP' | 'SAME' | 'DOWN' | 'ANY';
export type Severity = 'BLOCKING' | 'WARNING';

export type RuleCode =
  | 'MIN_SENIORITY_MONTHS'
  | 'MIN_MONTHS_IN_POSITION'
  | 'NOT_ON_PROBATION'
  | 'NO_OPEN_MOVEMENT'
  | 'DIRECTION'
  | 'TARGET_VACANT'
  | 'TARGET_OPEN_TO_MOBILITY'
  | 'END_DATE_REQUIRED'
  | 'MAX_DURATION_MONTHS'
  | 'MAX_EXTENSIONS'
  | 'JUSTIFICATION_REQUIRED'
  | 'DISCIPLINARY_CASE_REQUIRED'
  | 'DOCUMENTS_COMPLETE';

/** Règles qui prennent un nombre. */
export const VALUED_RULES: RuleCode[] = [
  'MIN_SENIORITY_MONTHS',
  'MIN_MONTHS_IN_POSITION',
  'MAX_DURATION_MONTHS',
  'MAX_EXTENSIONS',
];

export interface TypeRule {
  rule: RuleCode;
  severity: Severity;
  value?: number;
}

export interface CatalogItem {
  code: string;
  label: string;
  active: boolean;
}

export interface MovementType extends CatalogItem {
  family: string;
  effect: MovementEffect;
  direction: Direction;
  /** Circuit par défaut. */
  processId: string;
  /** Circuit propre à une origine (ex. demande de l'agent). */
  processByOrigin?: Record<string, string>;
  /** Vide : toutes les origines. */
  origins: string[];
  rules: TypeRule[];
  requiredDocuments: string[];
  /** Visible des seuls responsables RH. */
  confidential?: boolean;
  version: number;
}

export type ActorRule = 'employee' | 'current_manager' | 'current_manager_next' | 'target_manager' | 'hr' | 'specific';
/** Un avis ou un entretien n'arrête pas le dossier ; un accord ou une validation défavorable le rejette. */
export type StepKind = 'OPINION' | 'INTERVIEW' | 'CONSENT' | 'APPROVAL';

export interface ProcessStepDef {
  label: string;
  kind: StepKind;
  actor: ActorRule;
  employmentId?: string;
  slaDays?: number;
}

export interface MovementProcess {
  id: string;
  name: string;
  steps: ProcessStepDef[];
  /** Un acte de décision est exigé avant la prise de fonction. */
  requiresDecisionAct: boolean;
}

export interface MobilityConfig {
  families: CatalogItem[];
  origins: CatalogItem[];
  reasons: CatalogItem[];
  types: MovementType[];
  processes: MovementProcess[];
  /** Niveaux professionnels du plus bas au plus haut (codes de la fiche de poste). */
  levelOrder: string[];
  numberPrefix: string;
  actTemplates: ActTemplate[];
  /** Fenêtre d'annonce des échéances. */
  reminderDays: number;
  maxFileMb: number;
}

export type MovementStatus =
  'DRAFT' | 'IN_REVIEW' | 'ON_HOLD' | 'APPROVED' | 'DECIDED' | 'IN_FORCE' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

export const CLOSED_STATUSES: MovementStatus[] = ['COMPLETED', 'REJECTED', 'CANCELLED'];

export interface MovementTarget {
  positionId?: string;
  functionId?: string;
  fte: number;
}

export interface MovementCase {
  id: string;
  reference: string;
  employmentId: string;
  sourceAssignmentId?: string;
  typeCode: string;
  originCode: string;
  reasonCode: string;
  target: MovementTarget;
  effectiveDate: DateOnly;
  plannedEndDate: DateOnly | null;
  justification?: string;
  disciplinaryCaseId?: string;
  /** À transmettre au service paie ; aucun montant n'est géré ici. */
  payrollImpact: boolean;
  status: MovementStatus;
  /** Numéro de passage dans le circuit ; change après un renvoi pour complément. */
  round: number;
  currentStep: number;
  /** Dossiers liés, pris en fonction ensemble (permutation, réorganisation). */
  groupId?: string;
  /** Réorganisation en masse d'origine. */
  batchId?: string;
  batchName?: string;
  extensions: number;
  requestedBy: string | null;
  createdOn: DateOnly;
  /** Règles et circuit figés à la soumission : un paramétrage modifié ne réécrit pas le passé. */
  frozen?: { type: MovementType; process: MovementProcess };
}

export type StepOutcome = 'FAVOURABLE' | 'UNFAVOURABLE' | 'RETURNED';

export interface MovementStep {
  id: string;
  caseId: string;
  round: number;
  order: number;
  label: string;
  kind: StepKind;
  actor: ActorRule;
  approverEmploymentId: string | null;
  dueDate?: DateOnly;
  outcome?: StepOutcome;
  decidedBy?: string;
  decidedOn?: DateOnly;
  comment?: string;
}

/** Journal du dossier : on ajoute, on ne réécrit jamais. */
export interface MovementEvent {
  id: string;
  caseId: string;
  at: string;
  actorEmploymentId: string | null;
  action: string;
  note?: string;
}

export interface MovementDocument {
  id: string;
  caseId: string;
  kind: string;
  reference: string;
  addedOn: DateOnly;
  fileId?: string;
  fileName?: string;
}

export interface MovementDecision {
  id: string;
  caseId: string;
  reference: string;
  authority: string;
  decidedOn: DateOnly;
}

export interface MovementExecution {
  id: string;
  caseId: string;
  takenOfficeOn: DateOnly;
  closedAssignmentId?: string;
  createdAssignmentId?: string;
  returnedOn?: DateOnly;
}

export interface MobilityState {
  config: MobilityConfig;
  cases: MovementCase[];
  steps: MovementStep[];
  events: MovementEvent[];
  documents: MovementDocument[];
  decisions: MovementDecision[];
  executions: MovementExecution[];
  acts: IssuedAct[];
  postings: Posting[];
  candidacies: Candidacy[];
  notifications: MobilityNotification[];
  sequence: number;
}

export const isTemporary = (effect: MovementEffect): boolean => effect !== 'REPLACE';
