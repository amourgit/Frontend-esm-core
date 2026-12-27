import type { PosteLifecycle, PosteProfile, SectionRecord } from '../../domain/poste/profile';
import type { Successor } from '../../domain/succession';
import type { TrainingCourse, TrainingEnrollment } from '../../domain/training';
import type { JourneyTemplate } from '../../domain/journey-templates';
import type { ReferenceItem, ReferenceList } from '../../domain/references';
import type { ContractTypeDef } from '../../domain/contract-types';
import type {
  AccrualMode,
  LeaveScope,
  Holiday,
  LeaveAllocation,
  LeaveRequest,
  LeaveRequestStatus,
  LeaveType,
} from '../../domain/leave';
import type { ApprovalCircuit } from '../../domain/workflow';
import type { DateOnly } from '../../domain/dates';
import type { AuditEvent } from '../../domain/policies';
import type {
  Assignment,
  Employment,
  DepartureReason,
  EmploymentAmendment,
  EmploymentStatus,
  Job,
  JobEmployment,
  JobFunction,
  Mandate,
  Person,
  PersonGender,
  PersonStatus,
  Position,
  PositionEmployment,
  PositionOccupancy,
  RhRole,
} from '../../domain/hr';
import type {
  DimensionSnapshot,
  DimensionTemplate,
  DimensionTreeNode,
  OrganizationDimension,
} from '../../domain/dimensions';
import type {
  AttendanceRecord,
  AttendanceRequest,
  AttendanceRequestKind,
  AttendanceRequestStatus,
  Checkin,
  CheckinLogType,
  OvertimePeriod,
  OvertimeRequest,
  OvertimeRequestStatus,
  ShiftAssignment,
  ShiftType,
} from '../../domain/attendance';
import type {
  PresenceEvent,
  PresenceEventKind,
  PresenceEventStatus,
  PresenceSource,
  PresenceSourceKind,
} from '../../domain/presence';
import type {
  ApplicationStage,
  Interview,
  JobApplication,
  JobOpening,
  JourneyKind,
  JourneyTask,
  JourneyTaskStatus,
  OpeningStatus,
} from '../../domain/recruitment';
import type {
  Certification,
  Evaluation,
  EvaluationStatus,
  Objective,
  ObjectiveStatus,
  ReviewCycle,
  ReviewCycleStatus,
  Skill,
  SuccessionPlan,
  SuccessionStatus,
} from '../../domain/performance';
import type {
  DocumentKind,
  ExpenseClaim,
  ExpenseClaimStatus,
  HrDocument,
  RelationCase,
  RelationCaseKind,
  RelationCaseStatus,
  WorkIncident,
  WorkIncidentKind,
  WorkIncidentStatus,
} from '../../domain/admin';

export type RhDataSourceKind = 'demo' | 'http';

export interface PageQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface Paged<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface DimensionQuery extends PageQuery {
  at?: DateOnly;
  templateId?: string;
  templateCode?: string;
  status?: string;
  legalEmployer?: boolean;
  assignableAt?: DateOnly;
}

export interface PositionQuery extends PageQuery {
  at?: DateOnly;
  dimensionId?: string;
  jobId?: string;
  vacantOnly?: boolean;
}

export interface PositionListItem extends Position {
  occupancy: PositionOccupancy;
}

export interface DimensionRepository {
  snapshot(): Promise<DimensionSnapshot>;
  templates(query?: PageQuery): Promise<Paged<DimensionTemplate>>;
  dimensions(query?: DimensionQuery): Promise<Paged<OrganizationDimension>>;
  getDimension(id: string): Promise<OrganizationDimension>;
  ancestors(id: string, at?: DateOnly): Promise<OrganizationDimension[]>;
  children(id: string, at?: DateOnly): Promise<OrganizationDimension[]>;
  path(id: string, at?: DateOnly): Promise<OrganizationDimension[]>;
  tree(at?: DateOnly): Promise<DimensionTreeNode[]>;
  canAssignAt(id: string, at?: DateOnly): Promise<{ allowed: boolean; reason?: string }>;
}

export interface PersonRepository {
  list(query?: PageQuery & { status?: PersonStatus }): Promise<Paged<Person>>;
  get(id: string): Promise<Person>;
}

export interface EmploymentRepository {
  list(query?: PageQuery & { personId?: string; status?: EmploymentStatus; at?: DateOnly }): Promise<Paged<Employment>>;
  listByPerson(personId: string, at?: DateOnly): Promise<Employment[]>;
  get(id: string): Promise<Employment>;
}

export interface JobRepository {
  list(query?: PageQuery & { active?: boolean }): Promise<Paged<Job>>;
  get(id: string): Promise<Job>;
}

export interface JobFunctionRepository {
  list(query?: PageQuery & { active?: boolean }): Promise<Paged<JobFunction>>;
  get(id: string): Promise<JobFunction>;
}

/** Liens Métier ↔ Emploi (job_employment). */
export interface JobEmploymentRepository {
  listByJob(jobId: string): Promise<JobEmployment[]>;
  listByFunction(functionId: string): Promise<JobEmployment[]>;
}

/** Liens Poste ↔ Emploi (position_employment). */
export interface PositionEmploymentRepository {
  list(query?: PageQuery): Promise<Paged<PositionEmployment>>;
  listByPosition(positionId: string): Promise<PositionEmployment[]>;
  listByFunction(functionId: string): Promise<PositionEmployment[]>;
}

export interface PositionRepository {
  list(query?: PositionQuery): Promise<Paged<PositionListItem>>;
  get(id: string): Promise<Position>;
  occupancy(id: string, at?: DateOnly): Promise<PositionOccupancy>;
}

export interface AssignmentRepository {
  list(query?: PageQuery & { employmentId?: string; positionId?: string; at?: DateOnly }): Promise<Paged<Assignment>>;
  listByEmployment(employmentId: string, at?: DateOnly): Promise<Assignment[]>;
  listByPosition(positionId: string, at?: DateOnly): Promise<Assignment[]>;
  get(id: string): Promise<Assignment>;
}

export interface MandateRepository {
  list(query?: PageQuery & { employmentId?: string; dimensionId?: string; at?: DateOnly }): Promise<Paged<Mandate>>;
  listByEmployment(employmentId: string, at?: DateOnly): Promise<Mandate[]>;
  listByDimension(dimensionId: string, at?: DateOnly): Promise<Mandate[]>;
  get(id: string): Promise<Mandate>;
}

export interface LeaveTypeRepository {
  list(query?: PageQuery & { active?: boolean }): Promise<Paged<LeaveType>>;
  get(id: string): Promise<LeaveType>;
}

export interface LeaveAllocationRepository {
  list(
    query?: PageQuery & { employmentId?: string; leaveTypeId?: string; at?: DateOnly },
  ): Promise<Paged<LeaveAllocation>>;
  listByEmployment(employmentId: string, at?: DateOnly): Promise<LeaveAllocation[]>;
}

export interface LeaveRequestRepository {
  list(
    query?: PageQuery & {
      employmentId?: string;
      leaveTypeId?: string;
      status?: LeaveRequestStatus;
      approverEmploymentId?: string;
    },
  ): Promise<Paged<LeaveRequest>>;
  listByEmployment(employmentId: string): Promise<LeaveRequest[]>;
  listPendingForApprover(approverEmploymentId: string): Promise<LeaveRequest[]>;
  get(id: string): Promise<LeaveRequest>;
}

export interface HolidayRepository {
  list(query?: PageQuery & { from?: DateOnly; to?: DateOnly }): Promise<Paged<Holiday>>;
  listBetween(fromDate: DateOnly, toDate: DateOnly): Promise<Holiday[]>;
}

export interface ShiftTypeRepository {
  list(query?: PageQuery & { active?: boolean }): Promise<Paged<ShiftType>>;
  get(id: string): Promise<ShiftType>;
}

export interface ShiftAssignmentRepository {
  list(
    query?: PageQuery & { employmentId?: string; shiftTypeId?: string; at?: DateOnly },
  ): Promise<Paged<ShiftAssignment>>;
  listByEmployment(employmentId: string, at?: DateOnly): Promise<ShiftAssignment[]>;
  get(id: string): Promise<ShiftAssignment>;
}

export interface CheckinRepository {
  list(query?: PageQuery & { employmentId?: string; from?: string; to?: string }): Promise<Paged<Checkin>>;
  listByEmployment(employmentId: string): Promise<Checkin[]>;
}

export interface AttendanceRepository {
  list(query: { employmentId?: string; from: DateOnly; to: DateOnly }): Promise<AttendanceRecord[]>;
  get(employmentId: string, date: DateOnly): Promise<AttendanceRecord | null>;
}

/** Sources de capture des événements de présence (réception, badgeuse, mobile…). */
export interface PresenceSourceRepository {
  list(query?: PageQuery & { kind?: PresenceSourceKind; active?: boolean }): Promise<Paged<PresenceSource>>;
  get(id: string): Promise<PresenceSource>;
}

/** Journal des événements de présence (arrivées/départs), avant consolidation en pointages. */
export interface PresenceEventRepository {
  list(
    query?: PageQuery & {
      employmentId?: string;
      sourceId?: string;
      kind?: PresenceEventKind;
      status?: PresenceEventStatus;
      recordedByEmploymentId?: string;
      /** Bornes sur `occurredAt` (`YYYY-MM-DDTHH:MM`, incluses). */
      from?: string;
      to?: string;
    },
  ): Promise<Paged<PresenceEvent>>;
  listByEmployment(employmentId: string, from?: string, to?: string): Promise<PresenceEvent[]>;
  get(id: string): Promise<PresenceEvent>;
}

export interface AttendanceRequestRepository {
  list(
    query?: PageQuery & { employmentId?: string; status?: AttendanceRequestStatus },
  ): Promise<Paged<AttendanceRequest>>;
  listByEmployment(employmentId: string): Promise<AttendanceRequest[]>;
  get(id: string): Promise<AttendanceRequest>;
}

export interface OvertimeRequestRepository {
  list(query?: PageQuery & { employmentId?: string; status?: OvertimeRequestStatus }): Promise<Paged<OvertimeRequest>>;
  listByEmployment(employmentId: string): Promise<OvertimeRequest[]>;
  get(id: string): Promise<OvertimeRequest>;
}

export interface JobOpeningRepository {
  list(
    query?: PageQuery & { status?: OpeningStatus; positionId?: string; dimensionId?: string },
  ): Promise<Paged<JobOpening>>;
  get(id: string): Promise<JobOpening>;
}

export interface JobApplicationRepository {
  list(
    query?: PageQuery & { openingId?: string; stage?: ApplicationStage; search?: string },
  ): Promise<Paged<JobApplication>>;
  get(id: string): Promise<JobApplication>;
}

export interface JourneyTaskRepository {
  list(
    query?: PageQuery & { employmentId?: string; kind?: JourneyKind; status?: JourneyTaskStatus },
  ): Promise<Paged<JourneyTask>>;
  listByEmployment(employmentId: string): Promise<JourneyTask[]>;
  get(id: string): Promise<JourneyTask>;
}

export interface ReviewCycleRepository {
  list(query?: PageQuery & { status?: ReviewCycleStatus }): Promise<Paged<ReviewCycle>>;
  get(id: string): Promise<ReviewCycle>;
}

export interface ObjectiveRepository {
  list(
    query?: PageQuery & { cycleId?: string; employmentId?: string; status?: ObjectiveStatus },
  ): Promise<Paged<Objective>>;
  listByCycle(cycleId: string): Promise<Objective[]>;
  get(id: string): Promise<Objective>;
}

export interface EvaluationRepository {
  list(
    query?: PageQuery & { cycleId?: string; employmentId?: string; status?: EvaluationStatus },
  ): Promise<Paged<Evaluation>>;
  listByCycle(cycleId: string): Promise<Evaluation[]>;
  get(id: string): Promise<Evaluation>;
}

export interface SkillRepository {
  list(query?: PageQuery & { personId?: string }): Promise<Paged<Skill>>;
  listByPerson(personId: string): Promise<Skill[]>;
  get(id: string): Promise<Skill>;
}

export interface CertificationRepository {
  list(query?: PageQuery & { personId?: string }): Promise<Paged<Certification>>;
  listByPerson(personId: string): Promise<Certification[]>;
  get(id: string): Promise<Certification>;
}

export interface ExpenseClaimRepository {
  list(query?: PageQuery & { employmentId?: string; status?: ExpenseClaimStatus }): Promise<Paged<ExpenseClaim>>;
  listByEmployment(employmentId: string): Promise<ExpenseClaim[]>;
  get(id: string): Promise<ExpenseClaim>;
}

export interface HrDocumentRepository {
  list(
    query?: PageQuery & { personId?: string; employmentId?: string; kind?: DocumentKind },
  ): Promise<Paged<HrDocument>>;
  listByPerson(personId: string): Promise<HrDocument[]>;
  get(id: string): Promise<HrDocument>;
}

export interface RelationCaseRepository {
  list(
    query?: PageQuery & {
      personId?: string;
      kind?: RelationCaseKind;
      status?: RelationCaseStatus;
      confidential?: boolean;
    },
  ): Promise<Paged<RelationCase>>;
  get(id: string): Promise<RelationCase>;
}

export interface AuditEventRepository {
  list(
    query?: PageQuery & { entityType?: string; entityId?: string; actorEmploymentId?: string },
  ): Promise<Paged<AuditEvent>>;
  listByEntity(entityType: string, entityId: string): Promise<AuditEvent[]>;
}

export interface EmploymentAmendmentRepository {
  list(query?: PageQuery & { employmentId?: string }): Promise<Paged<EmploymentAmendment>>;
  listByEmployment(employmentId: string): Promise<EmploymentAmendment[]>;
}

export interface WorkIncidentRepository {
  list(
    query?: PageQuery & { employmentId?: string; kind?: WorkIncidentKind; status?: WorkIncidentStatus },
  ): Promise<Paged<WorkIncident>>;
  get(id: string): Promise<WorkIncident>;
}

export interface SuccessionPlanRepository {
  list(query?: PageQuery & { positionId?: string; status?: SuccessionStatus }): Promise<Paged<SuccessionPlan>>;
  listByPosition(positionId: string): Promise<SuccessionPlan[]>;
  get(id: string): Promise<SuccessionPlan>;
}

export interface RhRepositories {
  dimensions: DimensionRepository;
  persons: PersonRepository;
  employments: EmploymentRepository;
  jobs: JobRepository;
  jobFunctions: JobFunctionRepository;
  jobEmployments: JobEmploymentRepository;
  positionEmployments: PositionEmploymentRepository;
  positions: PositionRepository;
  assignments: AssignmentRepository;
  mandates: MandateRepository;
  leaveTypes: LeaveTypeRepository;
  leaveAllocations: LeaveAllocationRepository;
  leaveRequests: LeaveRequestRepository;
  holidays: HolidayRepository;
  shiftTypes: ShiftTypeRepository;
  shiftAssignments: ShiftAssignmentRepository;
  checkins: CheckinRepository;
  presenceSources: PresenceSourceRepository;
  presenceEvents: PresenceEventRepository;
  attendances: AttendanceRepository;
  attendanceRequests: AttendanceRequestRepository;
  overtimeRequests: OvertimeRequestRepository;
  openings: JobOpeningRepository;
  applications: JobApplicationRepository;
  journeyTasks: JourneyTaskRepository;
  reviewCycles: ReviewCycleRepository;
  objectives: ObjectiveRepository;
  evaluations: EvaluationRepository;
  skills: SkillRepository;
  certifications: CertificationRepository;
  expenseClaims: ExpenseClaimRepository;
  hrDocuments: HrDocumentRepository;
  relationCases: RelationCaseRepository;
  auditEvents: AuditEventRepository;
  employmentAmendments: EmploymentAmendmentRepository;
  workIncidents: WorkIncidentRepository;
  successionPlans: SuccessionPlanRepository;
}

export type RhAction = 'view' | 'create' | 'update' | 'validate' | 'administer';
export type RhResource =
  | 'rh'
  | 'mon-espace'
  | 'equipe'
  | 'validations'
  | 'organisation'
  | 'persons'
  | 'person'
  | 'emplois'
  | 'employment'
  | 'positions'
  | 'position'
  | 'assignments'
  | 'assignment'
  | 'mandates'
  | 'mandate'
  | 'leave-requests'
  | 'leave-request'
  | 'conges'
  | 'temps'
  | 'performance'
  | 'talents'
  | 'frais'
  | 'documents'
  | 'relations'
  | 'rapports'
  | 'parametres';

export interface AccessSubject {
  personId?: string;
  employmentId?: string;
  positionId?: string;
  dimensionId?: string;
}

export interface AccessPolicy {
  role(): RhRole;
  roles(): RhRole[];
  setRole(role: RhRole): void;
  subscribe(listener: (role: RhRole) => void): () => void;
  subject(): AccessSubject;
  can(action: RhAction, resource: RhResource, subject?: AccessSubject): boolean;
}

export interface CreatePersonInput {
  firstName: string;
  lastName: string;
  fullName?: string;
  matricule?: string;
  email?: string;
  phone?: string;
  gender?: PersonGender;
  status?: PersonStatus;
  birthDate?: DateOnly;
  hireDate?: DateOnly;
}

export interface UpdatePersonInput {
  personId: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  matricule?: string;
  email?: string;
  phone?: string;
  gender?: PersonGender | null;
  status?: PersonStatus;
  birthDate?: DateOnly | null;
  hireDate?: DateOnly | null;
}

export interface CreateEmploymentInput {
  personId: string;
  legalEmployerDimensionId: string;
  contractType: Employment['contractType'];
  startDate: DateOnly;
  endDate?: DateOnly | null;
  weeklyHours?: number;
  positionTitle?: string;
}

export interface EndEmploymentInput {
  employmentId: string;
  /** Requis pour `TERMINATED`, ignoré pour `SUSPENDED`. */
  endDate?: DateOnly | null;
  status?: Extract<EmploymentStatus, 'TERMINATED' | 'SUSPENDED'>;
  /** Motif de départ (requis pour `TERMINATED`). */
  reason?: DepartureReason;
  /** Fin de préavis (avant endDate). */
  noticeEndDate?: DateOnly | null;
}

export interface CreateJobInput {
  code: string;
  name: string;
  description?: string;
  family?: string;
  level?: string;
}

export interface UpdateJobInput {
  jobId: string;
  code?: string;
  name?: string;
  description?: string;
  family?: string;
  level?: string;
  active?: boolean;
}

export interface CreatePositionInput {
  code: string;
  title: string;
  jobId: string;
  dimensionId: string;
  reportsToPositionId?: string | null;
  validFrom: DateOnly;
  validTo?: DateOnly | null;
}

export interface ClosePositionInput {
  positionId: string;
  validTo: DateOnly;
}

export interface UpdateAssignmentInput {
  assignmentId: string;
  kind?: Assignment['kind'];
  functionId?: string | null;
  startDate?: DateOnly;
  endDate?: DateOnly | null;
  fte?: number;
  reason?: string;
}

export interface AssignPositionInput {
  employmentId: string;
  positionId: string;
  kind: Assignment['kind'];
  /** Emploi exercé, obligatoire de fait quand le poste a plusieurs emplois associés. */
  functionId?: string;
  startDate: DateOnly;
  endDate?: DateOnly | null;
  fte: number;
  reason?: string;
  dimensionId?: string;
  derogation?: string;
}

export interface CloseAssignmentInput {
  assignmentId: string;
  endDate: DateOnly;
  reason?: string;
}

export interface CreateJobFunctionInput {
  code: string;
  name: string;
  description?: string;
}

export interface LinkJobFunctionInput {
  jobId: string;
  functionId: string;
  validFrom?: DateOnly;
  validTo?: DateOnly | null;
}

export interface AddPositionFunctionInput {
  positionId: string;
  functionId: string;
  primary?: boolean;
  validFrom?: DateOnly;
  validTo?: DateOnly | null;
}

export interface RemoveLinkInput {
  linkId: string;
}

export interface CreateMandateInput {
  employmentId: string;
  dimensionId: string;
  type: Mandate['type'];
  title?: string;
  startDate: DateOnly;
  endDate?: DateOnly | null;
}

export interface EndMandateInput {
  mandateId: string;
  endDate: DateOnly;
  reason?: string;
}

export interface LeaveRequestInput {
  employmentId: string;
  /** Pour un type qui suit l’affectation ; la principale en cours sinon. */
  assignmentId?: string;
  leaveTypeId: string;
  fromDate: DateOnly;
  toDate: DateOnly;
  halfDay?: boolean;
  halfDayDate?: DateOnly | null;
  reason?: string;
}

export interface ValidateRequestInput {
  requestId: string;
  decision: 'approve' | 'reject';
  comment?: string;
  /** Emploi du valideur ; résolu depuis le sujet d'accès si absent. */
  actorEmploymentId?: string;
}

export interface CancelLeaveRequestInput {
  requestId: string;
  /** Emploi du demandeur ; résolu depuis le sujet d'accès si absent. */
  actorEmploymentId?: string;
}

export interface CreateLeaveTypeInput {
  code: string;
  name: string;
  maxLeavesAllowed?: number;
  isLwp?: boolean;
  allowNegative?: boolean;
  includeHoliday?: boolean;
  applicableAfterDays?: number;
  maxContinuousDays?: number;
  accrualDaysPerMonth?: number;
  approvalSlaDays?: number;
  restDays?: number[];
  scope?: LeaveScope;
  carryForwardMax?: number;
  accrualMode?: AccrualMode;
}

export interface UpdateLeaveTypeInput {
  leaveTypeId: string;
  code?: string;
  name?: string;
  maxLeavesAllowed?: number | null;
  isLwp?: boolean;
  allowNegative?: boolean;
  includeHoliday?: boolean;
  applicableAfterDays?: number | null;
  maxContinuousDays?: number | null;
  accrualDaysPerMonth?: number | null;
  approvalSlaDays?: number | null;
  active?: boolean;
  restDays?: number[];
  scope?: LeaveScope;
  carryForwardMax?: number | null;
  accrualMode?: AccrualMode;
}

export interface AllocateLeaveInput {
  employmentId: string;
  assignmentId?: string;
  leaveTypeId: string;
  fromDate: DateOnly;
  toDate: DateOnly;
  allocated: number;
  carryForward?: boolean;
}

export interface CreateShiftTypeInput {
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  lateGraceMinutes?: number;
  earlyGraceMinutes?: number;
}

export interface UpdateShiftTypeInput {
  shiftTypeId: string;
  code?: string;
  name?: string;
  startTime?: string;
  endTime?: string;
  lateGraceMinutes?: number;
  earlyGraceMinutes?: number;
  active?: boolean;
}

export interface AssignShiftInput {
  employmentId: string;
  shiftTypeId: string;
  startDate: DateOnly;
  endDate?: DateOnly | null;
}

export interface EndShiftAssignmentInput {
  shiftAssignmentId: string;
  endDate: DateOnly;
}

export interface CheckinInput {
  employmentId: string;
  logType: CheckinLogType;
  /** Horodatage `YYYY-MM-DDTHH:MM` ; `now` si absent. */
  at?: string;
  deviceId?: string;
}

/** Déclaration d'un événement de présence (ex. saisie à la réception). */
export interface RecordPresenceEventInput {
  employmentId: string;
  kind: PresenceEventKind;
  /** Horodatage métier `YYYY-MM-DDTHH:MM`. */
  occurredAt: string;
  sourceId: string;
  recordedByEmploymentId?: string;
  note?: string;
}

export interface CancelPresenceEventInput {
  eventId: string;
  /** Motif obligatoire. */
  note: string;
}

export interface CreateOpeningInput {
  code: string;
  /** Intitulé de l'annonce ; à défaut, l'intitulé du poste. */
  title?: string;
  /** Poste à pourvoir — rattachement obligatoire de l'offre. */
  positionId: string;
  openings?: number;
  targetStartDate?: DateOnly;
}

export interface UpdateOpeningInput {
  openingId: string;
  status?: OpeningStatus;
  title?: string;
  openings?: number;
}

export interface CreateApplicationInput {
  openingId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  personId?: string;
}

export interface AdvanceApplicationInput {
  applicationId: string;
  stage: ApplicationStage;
  rejectionReason?: string;
}

export interface AddInterviewInput {
  applicationId: string;
  at: string;
  kind: string;
  feedback?: string;
  rating?: number;
}

export interface HireApplicationInput {
  applicationId: string;
  /** Employeur légal retenu pour le nouvel emploi. */
  legalEmployerDimensionId: string;
  contractType: Employment['contractType'];
  startDate: DateOnly;
  weeklyHours?: number;
}

export interface CreateAttendanceRequestInput {
  employmentId: string;
  date: DateOnly;
  kind: AttendanceRequestKind;
  note?: string;
}

export interface DecideAttendanceRequestInput {
  requestId: string;
  decision: 'approve' | 'reject';
  comment?: string;
  /** Emploi du décideur ; requis pour vérifier le valideur désigné. */
  actorEmploymentId?: string;
}

export interface CreateOvertimeRequestInput {
  employmentId: string;
  date: DateOnly;
  /** Durée demandée en minutes. */
  minutes: number;
  period: OvertimePeriod;
  reason?: string;
}

export interface DecideOvertimeRequestInput {
  requestId: string;
  decision: 'approve' | 'reject';
  comment?: string;
  /** Emploi du décideur ; requis pour vérifier le valideur désigné. */
  actorEmploymentId?: string;
}

export interface CreateJourneyTaskInput {
  employmentId: string;
  kind: JourneyKind;
  title: string;
  description?: string;
  dueDate?: DateOnly;
}

export interface UpdateJourneyTaskInput {
  taskId: string;
  status?: JourneyTaskStatus;
  title?: string;
  dueDate?: DateOnly | null;
}

export interface CreateReviewCycleInput {
  code: string;
  name: string;
  startDate: DateOnly;
  endDate: DateOnly;
}

export interface TransitionReviewCycleInput {
  cycleId: string;
  status: ReviewCycleStatus;
}

export interface CreateObjectiveInput {
  cycleId: string;
  employmentId: string;
  assignmentId?: string;
  mandateId?: string;
  title: string;
  target?: string;
}

export interface UpdateObjectiveInput {
  objectiveId: string;
  title?: string;
  target?: string;
  progress?: number;
  status?: ObjectiveStatus;
}

export interface CreateEvaluationInput {
  cycleId: string;
  employmentId: string;
  assignmentId?: string;
  mandateId?: string;
}

export interface UpdateEvaluationInput {
  evaluationId: string;
  rating?: number;
  strengths?: string;
  improvements?: string;
  status?: EvaluationStatus;
}

/** Auto-évaluation du salarié — étape SELF_REVIEW du circuit. */
export interface SubmitSelfEvaluationInput {
  evaluationId: string;
  rating?: number;
  comment?: string;
  /** Emploi de l'auteur ; doit être l'emploi évalué sauf habilitation RH. */
  actorEmploymentId?: string;
}

export interface AddSkillInput {
  personId: string;
  name: string;
  level: number;
}

export interface AddCertificationInput {
  personId: string;
  name: string;
  issuer?: string;
  issuedAt?: DateOnly;
  expiresAt?: DateOnly | null;
}

export interface CreateExpenseClaimInput {
  employmentId: string;
  assignmentId?: string;
  kind: string;
  label: string;
  amount: number;
  currency?: string;
  incurredAt: DateOnly;
}

export interface SubmitExpenseClaimInput {
  claimId: string;
  assignmentId: string;
}

export interface DecideExpenseClaimInput {
  claimId: string;
  decision: 'approve' | 'reject' | 'pay';
  comment?: string;
  actorEmploymentId?: string;
}

export interface CreateHrDocumentInput {
  personId?: string;
  employmentId?: string;
  kind: DocumentKind;
  title: string;
  reference?: string;
  issuedAt?: DateOnly;
  expiresAt?: DateOnly | null;
}

export interface CreateRelationCaseInput {
  personId: string;
  kind: RelationCaseKind;
  subject: string;
  description?: string;
  confidential?: boolean;
}

export interface TransitionRelationCaseInput {
  caseId: string;
  status: RelationCaseStatus;
}

export interface CreateEmploymentAmendmentInput {
  employmentId: string;
  field: EmploymentAmendment['field'];
  previousValue?: string;
  newValue?: string;
  reason?: string;
  effectiveDate: DateOnly;
}

export interface DeclareWorkIncidentInput {
  employmentId: string;
  kind: WorkIncidentKind;
  occurredAt: DateOnly;
  description: string;
}

export interface UpdateWorkIncidentInput {
  incidentId: string;
  status?: WorkIncidentStatus;
  cnssDeclaredAt?: DateOnly | null;
}

export interface CreateSuccessionPlanInput {
  positionId: string;
  successorEmploymentId?: string;
  readiness?: number;
  notes?: string;
}

export interface UpdateSuccessionPlanInput {
  planId: string;
  successorEmploymentId?: string;
  readiness?: number;
  status?: SuccessionStatus;
  notes?: string;
}

export interface RhCommands {
  createPerson(input: CreatePersonInput): Promise<Person>;
  updatePerson(input: UpdatePersonInput): Promise<Person>;
  createEmployment(input: CreateEmploymentInput): Promise<Employment>;
  endEmployment(input: EndEmploymentInput): Promise<Employment>;
  createJob(input: CreateJobInput): Promise<Job>;
  updateJob(input: UpdateJobInput): Promise<Job>;
  createPosition(input: CreatePositionInput): Promise<Position>;
  closePosition(input: ClosePositionInput): Promise<Position>;
  assignPosition(input: AssignPositionInput): Promise<Assignment>;
  createJobFunction(input: CreateJobFunctionInput): Promise<JobFunction>;
  linkJobFunction(input: LinkJobFunctionInput): Promise<JobEmployment>;
  unlinkJobFunction(input: RemoveLinkInput): Promise<void>;
  addPositionFunction(input: AddPositionFunctionInput): Promise<PositionEmployment>;
  removePositionFunction(input: RemoveLinkInput): Promise<void>;
  updateAssignment(input: UpdateAssignmentInput): Promise<Assignment>;
  closeAssignment(input: CloseAssignmentInput): Promise<Assignment>;
  createMandate(input: CreateMandateInput): Promise<Mandate>;
  endMandate(input: EndMandateInput): Promise<Mandate>;
  requestLeave(input: LeaveRequestInput): Promise<LeaveRequest>;
  validateRequest(input: ValidateRequestInput): Promise<LeaveRequest>;
  cancelLeaveRequest(input: CancelLeaveRequestInput): Promise<LeaveRequest>;
  createLeaveType(input: CreateLeaveTypeInput): Promise<LeaveType>;
  listReferences(list: ReferenceList): Promise<ReferenceItem[]>;
  saveReference(list: ReferenceList, item: ReferenceItem): Promise<ReferenceItem>;
  listJourneyTemplates(): Promise<JourneyTemplate[]>;
  createJourneyTemplate(input: Omit<JourneyTemplate, 'id'>): Promise<JourneyTemplate>;
  updateJourneyTemplate(template: JourneyTemplate): Promise<JourneyTemplate>;
  deleteJourneyTemplate(id: string): Promise<void>;
  applyJourneyTemplate(input: { templateId: string; employmentId: string; date: DateOnly }): Promise<number>;
  /** Confirme l’essai, ou le prolonge jusqu’à `newEndDate`. La rupture passe par `endEmployment`. */
  decideProbation(input: { employmentId: string; newEndDate?: DateOnly }): Promise<void>;
  listTraining(): Promise<{ courses: TrainingCourse[]; enrollments: TrainingEnrollment[] }>;
  createTrainingCourse(input: Omit<TrainingCourse, 'id'>): Promise<TrainingCourse>;
  updateTrainingCourse(course: TrainingCourse): Promise<TrainingCourse>;
  enrollTraining(input: Omit<TrainingEnrollment, 'id' | 'status'>): Promise<TrainingEnrollment>;
  setTrainingStatus(id: string, status: TrainingEnrollment['status']): Promise<void>;
  listSuccessors(positionId: string): Promise<Successor[]>;
  saveSuccessor(successor: Successor): Promise<void>;
  removeSuccessor(positionId: string, personId: string): Promise<void>;
  getPosteProfile(positionId: string): Promise<PosteProfile>;
  savePosteSection(input: {
    positionId: string;
    sectionId: string;
    records: SectionRecord[];
    note: string;
    effectiveOn?: DateOnly;
  }): Promise<PosteProfile>;
  cancelPosteScheduled(input: { positionId: string; section: string; effectiveOn: DateOnly }): Promise<PosteProfile>;
  /** Postes dont la validation attend cette personne. */
  listPosteApprovals(actorEmploymentId: string): Promise<PosteProfile[]>;
  setPosteLifecycle(input: {
    positionId: string;
    lifecycle: PosteLifecycle;
    note: string;
    actorEmploymentId?: string;
  }): Promise<PosteProfile>;
  listContractTypes(): Promise<ContractTypeDef[]>;
  saveContractType(input: ContractTypeDef): Promise<ContractTypeDef>;
  listApprovalCircuits(): Promise<ApprovalCircuit[]>;
  createApprovalCircuit(input: Omit<ApprovalCircuit, 'id'>): Promise<ApprovalCircuit>;
  deleteApprovalCircuit(id: string): Promise<void>;
  updateLeaveType(input: UpdateLeaveTypeInput): Promise<LeaveType>;
  allocateLeave(input: AllocateLeaveInput): Promise<LeaveAllocation>;
  createShiftType(input: CreateShiftTypeInput): Promise<ShiftType>;
  updateShiftType(input: UpdateShiftTypeInput): Promise<ShiftType>;
  assignShift(input: AssignShiftInput): Promise<ShiftAssignment>;
  endShiftAssignment(input: EndShiftAssignmentInput): Promise<ShiftAssignment>;
  checkIn(input: CheckinInput): Promise<Checkin>;
  checkOut(input: CheckinInput): Promise<Checkin>;
  recordPresenceEvent(input: RecordPresenceEventInput): Promise<PresenceEvent>;
  cancelPresenceEvent(input: CancelPresenceEventInput): Promise<PresenceEvent>;
  requestAttendance(input: CreateAttendanceRequestInput): Promise<AttendanceRequest>;
  decideAttendanceRequest(input: DecideAttendanceRequestInput): Promise<AttendanceRequest>;
  requestOvertime(input: CreateOvertimeRequestInput): Promise<OvertimeRequest>;
  decideOvertimeRequest(input: DecideOvertimeRequestInput): Promise<OvertimeRequest>;
  createOpening(input: CreateOpeningInput): Promise<JobOpening>;
  updateOpening(input: UpdateOpeningInput): Promise<JobOpening>;
  createApplication(input: CreateApplicationInput): Promise<JobApplication>;
  advanceApplication(input: AdvanceApplicationInput): Promise<JobApplication>;
  addInterview(input: AddInterviewInput): Promise<JobApplication>;
  hireApplication(
    input: HireApplicationInput,
  ): Promise<{ application: JobApplication; person: Person; employment: Employment }>;
  createJourneyTask(input: CreateJourneyTaskInput): Promise<JourneyTask>;
  updateJourneyTask(input: UpdateJourneyTaskInput): Promise<JourneyTask>;
  createReviewCycle(input: CreateReviewCycleInput): Promise<ReviewCycle>;
  transitionReviewCycle(input: TransitionReviewCycleInput): Promise<ReviewCycle>;
  createObjective(input: CreateObjectiveInput): Promise<Objective>;
  updateObjective(input: UpdateObjectiveInput): Promise<Objective>;
  createEvaluation(input: CreateEvaluationInput): Promise<Evaluation>;
  submitSelfEvaluation(input: SubmitSelfEvaluationInput): Promise<Evaluation>;
  updateEvaluation(input: UpdateEvaluationInput): Promise<Evaluation>;
  addSkill(input: AddSkillInput): Promise<Skill>;
  addCertification(input: AddCertificationInput): Promise<Certification>;
  createExpenseClaim(input: CreateExpenseClaimInput): Promise<ExpenseClaim>;
  submitExpenseClaim(input: SubmitExpenseClaimInput): Promise<ExpenseClaim>;
  decideExpenseClaim(input: DecideExpenseClaimInput): Promise<ExpenseClaim>;
  createHrDocument(input: CreateHrDocumentInput): Promise<HrDocument>;
  createRelationCase(input: CreateRelationCaseInput): Promise<RelationCase>;
  transitionRelationCase(input: TransitionRelationCaseInput): Promise<RelationCase>;
  createEmploymentAmendment(input: CreateEmploymentAmendmentInput): Promise<EmploymentAmendment>;
  declareWorkIncident(input: DeclareWorkIncidentInput): Promise<WorkIncident>;
  updateWorkIncident(input: UpdateWorkIncidentInput): Promise<WorkIncident>;
  createSuccessionPlan(input: CreateSuccessionPlanInput): Promise<SuccessionPlan>;
  updateSuccessionPlan(input: UpdateSuccessionPlanInput): Promise<SuccessionPlan>;
}

export interface RhMeta {
  kind: RhDataSourceKind;
  canReset: boolean;
  reset(): Promise<void>;
}

export interface RhPorts {
  repositories: RhRepositories;
  access: AccessPolicy;
  commands: RhCommands;
  meta: RhMeta;
}
