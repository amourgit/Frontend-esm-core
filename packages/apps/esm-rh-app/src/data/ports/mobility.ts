// Contrat du domaine mobilité : lectures et commandes, à implémenter par le futur backend.
import type { DateOnly } from '../../domain/dates';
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
  /** Autres dossiers du même groupe. */
  linked: MovementCase[];
}

export interface MobilityRepository {
  config(): Promise<MobilityConfig>;
  /** Les dossiers confidentiels ne sont rendus qu'aux responsables RH. */
  list(query?: { employmentId?: string }): Promise<MovementCase[]>;
  get(id: string): Promise<MovementDossier>;
  /** Simulation : ce qui changerait et ce qui s'y oppose, sans rien enregistrer. */
  preview(input: MovementInput): Promise<{ changes: Change[]; findings: Finding[] }>;
  /** Étapes qui attendent cette personne. */
  pendingFor(actorEmploymentId: string): Promise<Array<{ movement: MovementCase; step: MovementStep }>>;
}

export interface MobilityCommands {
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
  addMovementDocument(input: { caseId: string; kind: string; reference: string }): Promise<void>;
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
