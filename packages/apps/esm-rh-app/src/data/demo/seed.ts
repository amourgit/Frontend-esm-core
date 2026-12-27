import { withHistory } from './history';
import type { PosteProfile } from '../../domain/poste/profile';
import type { Successor } from '../../domain/succession';
import type { TrainingCourse, TrainingEnrollment } from '../../domain/training';
import type { JourneyTemplate } from '../../domain/journey-templates';
import type { ReferenceItem, ReferenceList } from '../../domain/references';
import type { ContractTypeDef } from '../../domain/contract-types';
import type { ApprovalCircuit } from '../../domain/workflow';
import type {
  Assignment,
  Employment,
  EmploymentAmendment,
  Job,
  JobEmployment,
  JobFunction,
  Mandate,
  Person,
  Position,
  PositionEmployment,
} from '../../domain/hr';
import type { Holiday, LeaveAllocation, LeaveRequest, LeaveType } from '../../domain/leave';
import type { AttendanceRequest, OvertimeRequest, ShiftAssignment, ShiftType } from '../../domain/attendance';
import type { PresenceEvent, PresenceSource } from '../../domain/presence';
import type { JobApplication, JobOpening, JourneyTask } from '../../domain/recruitment';
import type {
  Certification,
  Evaluation,
  Objective,
  ReviewCycle,
  Skill,
  SuccessionPlan,
} from '../../domain/performance';
import type { ExpenseClaim, HrDocument, RelationCase, WorkIncident } from '../../domain/admin';
import type { AuditEvent } from '../../domain/policies';
import type { DateOnly } from '../../domain/dates';
import rawSnapshot from './dimensions.snapshot.json';

export interface DemoRhData {
  persons: Person[];
  employments: Employment[];
  jobs: Job[];
  jobFunctions: JobFunction[];
  jobEmployments: JobEmployment[];
  positionEmployments: PositionEmployment[];
  positions: Position[];
  assignments: Assignment[];
  mandates: Mandate[];
  leaveTypes: LeaveType[];
  leaveAllocations: LeaveAllocation[];
  leaveRequests: LeaveRequest[];
  /** Absent des anciens états enregistrés. */
  contractTypes?: ContractTypeDef[];
  references?: Partial<Record<ReferenceList, ReferenceItem[]>>;
  journeyTemplates?: JourneyTemplate[];
  trainingCourses?: TrainingCourse[];
  trainingEnrollments?: TrainingEnrollment[];
  successors?: Successor[];
  posteProfiles?: PosteProfile[];
  approvalCircuits?: ApprovalCircuit[];
  holidays: Holiday[];
  shiftTypes: ShiftType[];
  shiftAssignments: ShiftAssignment[];
  presenceSources: PresenceSource[];
  presenceEvents: PresenceEvent[];
  openings: JobOpening[];
  applications: JobApplication[];
  journeyTasks: JourneyTask[];
  attendanceRequests: AttendanceRequest[];
  overtimeRequests: OvertimeRequest[];
  reviewCycles: ReviewCycle[];
  objectives: Objective[];
  evaluations: Evaluation[];
  skills: Skill[];
  certifications: Certification[];
  expenseClaims: ExpenseClaim[];
  hrDocuments: HrDocument[];
  relationCases: RelationCase[];
  workIncidents: WorkIncident[];
  employmentAmendments: EmploymentAmendment[];
  successionPlans: SuccessionPlan[];
  auditEvents: AuditEvent[];
}

const dimensionIdByCode = new Map<string, string>(
  (rawSnapshot.dimensions as Array<{ id: string; code: string }>).map((dimension) => [dimension.code, dimension.id]),
);

export function demoDimensionId(code: string): string {
  const id = dimensionIdByCode.get(code);
  if (!id) throw new Error(`Dimension de démonstration introuvable : ${code}`);
  return id;
}

export const DEMO_PERSON_MME_N = 'person-mme-n';
export const DEMO_EMPLOYMENT_MME_N = 'employment-mme-n';
export const DEMO_PERSON_ALI = 'person-ali-benali';
export const DEMO_EMPLOYMENT_ALI = 'employment-ali-benali';

// -- Sources de capture des événements de présence ------------------------------
// La réception enregistre les événements en premier ; badgeuses, portail mobile
// et kiosques alimentent le même journal. `deviceId` des pointages est rapproché
// du `code` de la source par `presenceSourceIdForDevice`.
const PRESENCE_SOURCES: PresenceSource[] = [
  {
    id: 'source-reception',
    code: 'RECEPTION',
    name: 'Réception',
    kind: 'RECEPTION',
    location: 'Accueil — guichet unique',
    active: true,
  },
  {
    id: 'source-badgeuse',
    code: 'BADGEUSE',
    name: 'Badgeuse principale',
    kind: 'BADGE_READER',
    location: 'Hall d’entrée',
    active: true,
  },
  {
    id: 'source-mobile',
    code: 'MOBILE',
    name: 'Portail mobile',
    kind: 'MOBILE',
    active: true,
  },
  {
    id: 'source-kiosque',
    code: 'KIOSQUE',
    name: 'Kiosque self-service',
    kind: 'KIOSK',
    location: 'Restaurant universitaire',
    active: true,
  },
];

export function createSeedData(): DemoRhData {
  const univ = demoDimensionId('UNIV');
  const depInfo = demoDimensionId('DEP-INFO');
  const depMath = demoDimensionId('DEP-MATH');
  const filGl = demoDimensionId('FIL-GL');
  const facSci = demoDimensionId('FAC-SCI');
  const comSci = demoDimensionId('COM-SCI');
  const dirRh = demoDimensionId('DIR-RH');
  const srvPers = demoDimensionId('SRV-PERS');
  const facDroit = demoDimensionId('FAC-DROIT');
  const l3gl = demoDimensionId('L3-GL');
  const srvAncien = demoDimensionId('SRV-ANCIEN');
  const dirTech = demoDimensionId('DIR-TECH');
  const srvDev = demoDimensionId('SRV-DEV');
  const labIa = demoDimensionId('LAB-IA');

  const persons: Person[] = [
    {
      id: DEMO_PERSON_MME_N,
      firstName: 'Nadia',
      lastName: 'Mensah',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/0.jpg',
      matricule: 'RH-0001',
      email: 'nadia.mensah@example.invalid',
      phone: '+000 000 000 001',
      status: 'ACTIVE',
      hireDate: '2024-09-01',
    },
    {
      id: DEMO_PERSON_ALI,
      firstName: 'Ali',
      lastName: 'Benali',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/0.jpg',
      matricule: 'RH-0002',
      email: 'ali.benali@example.invalid',
      phone: '+000 000 000 002',
      status: 'ACTIVE',
      hireDate: '2023-01-15',
    },
  ];

  const employments: Employment[] = [
    {
      id: DEMO_EMPLOYMENT_MME_N,
      personId: DEMO_PERSON_MME_N,
      legalEmployerDimensionId: univ,
      contractType: 'CDI',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
      weeklyHours: 40,
      positionTitle: 'Enseignante-chercheuse',
    },
    {
      id: DEMO_EMPLOYMENT_ALI,
      personId: DEMO_PERSON_ALI,
      legalEmployerDimensionId: univ,
      contractType: 'CDI',
      startDate: '2023-01-15',
      endDate: null,
      status: 'ACTIVE',
      weeklyHours: 40,
      positionTitle: 'Gestionnaire RH',
      managerEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
  ];

  const jobs: Job[] = [
    {
      id: 'job-enseignant-chercheur',
      code: 'ENS-CH',
      name: 'Enseignant-chercheur',
      family: 'Enseignement',
      level: 'Senior',
      active: true,
    },
    {
      id: 'job-responsable-departement',
      code: 'RESP-DEP',
      name: 'Responsable de département',
      family: 'Direction',
      level: 'Management',
      active: true,
    },
    {
      id: 'job-direction',
      code: 'DIR',
      name: 'Direction',
      family: 'Direction',
      level: 'Direction',
      active: true,
    },
    {
      id: 'job-administration',
      code: 'ADM',
      name: 'Administration',
      family: 'Support',
      level: 'Agent',
      active: true,
    },
    {
      id: 'job-informatique',
      code: 'INFO',
      name: 'Informatique',
      family: 'Support',
      level: 'Agent',
      active: true,
    },
  ];

  // Référentiel professionnel (ajustement.md) : Emplois/fonctions + liens N:N.
  const jobFunctions: JobFunction[] = [
    {
      id: 'fn-enseignant-chercheur',
      code: 'FN-ENS',
      name: 'Enseignant-chercheur',
      description: 'Activités d’enseignement et de recherche.',
      active: true,
    },
    {
      id: 'fn-gestionnaire-rh',
      code: 'FN-GES-RH',
      name: 'Gestionnaire RH',
      description: 'Administration du personnel et des dossiers RH.',
      active: true,
    },
    {
      id: 'fn-responsable-dept',
      code: 'FN-RESP-DEP',
      name: 'Responsable de département',
      description: 'Management d’une unité académique.',
      active: true,
    },
    {
      id: 'fn-direction',
      code: 'FN-DIR',
      name: 'Direction',
      description: 'Pilotage stratégique de l’organisation.',
      active: true,
    },
    {
      id: 'fn-administration',
      code: 'FN-ADM',
      name: 'Administration générale',
      description: 'Support administratif transversal.',
      active: true,
    },
    {
      id: 'fn-informatique',
      code: 'FN-INFO',
      name: 'Informatique',
      description: 'Développement, administration systèmes et support numérique.',
      active: true,
    },
  ];

  const jobEmployments: JobEmployment[] = [
    {
      id: 'jobemp-ens',
      jobId: 'job-enseignant-chercheur',
      functionId: 'fn-enseignant-chercheur',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'jobemp-gestion',
      jobId: 'job-administration',
      functionId: 'fn-gestionnaire-rh',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'jobemp-gestion2',
      jobId: 'job-administration',
      functionId: 'fn-administration',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'jobemp-respdep',
      jobId: 'job-responsable-departement',
      functionId: 'fn-responsable-dept',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'jobemp-respdep2',
      jobId: 'job-responsable-departement',
      functionId: 'fn-enseignant-chercheur',
      validFrom: '2024-09-01',
      validTo: null,
    },
    { id: 'jobemp-dir', jobId: 'job-direction', functionId: 'fn-direction', validFrom: '2024-09-01', validTo: null },
    {
      id: 'jobemp-info',
      jobId: 'job-informatique',
      functionId: 'fn-informatique',
      validFrom: '2024-09-01',
      validTo: null,
    },
  ];

  const positionEmployments: PositionEmployment[] = [
    {
      id: 'posemp-dir-rh',
      positionId: 'position-dir-rh',
      functionId: 'fn-direction',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-dir-rh2',
      positionId: 'position-dir-rh',
      functionId: 'fn-gestionnaire-rh',
      primary: false,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-gest-rh',
      positionId: 'position-gestionnaire-rh',
      functionId: 'fn-gestionnaire-rh',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-doyen',
      positionId: 'position-doyen-sciences',
      functionId: 'fn-direction',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-chef-info',
      positionId: 'position-chef-dep-info',
      functionId: 'fn-responsable-dept',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-chef-info2',
      positionId: 'position-chef-dep-info',
      functionId: 'fn-enseignant-chercheur',
      primary: false,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-ens-info',
      positionId: 'position-enseignant-info',
      functionId: 'fn-enseignant-chercheur',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-chef-math',
      positionId: 'position-chef-dep-math',
      functionId: 'fn-responsable-dept',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'posemp-ens-fil',
      positionId: 'position-enseignant-fil-gl',
      functionId: 'fn-enseignant-chercheur',
      primary: true,
      validFrom: '2024-09-01',
      validTo: null,
    },
  ];

  const positions: Position[] = [
    {
      id: 'position-dir-rh',
      code: 'DIR-RH',
      title: 'Directeur des ressources humaines',
      jobId: 'job-direction',
      dimensionId: dirRh,
      reportsToPositionId: null,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-gestionnaire-rh',
      code: 'GEST-RH',
      title: 'Gestionnaire RH',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-dir-rh',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-doyen-sciences',
      code: 'DOYEN-SCI',
      title: 'Doyen de la Faculté des Sciences',
      jobId: 'job-direction',
      dimensionId: facSci,
      reportsToPositionId: null,
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-chef-dep-info',
      code: 'CHEF-INFO',
      title: 'Chef de département — Informatique',
      jobId: 'job-responsable-departement',
      dimensionId: depInfo,
      reportsToPositionId: 'position-doyen-sciences',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-enseignant-info',
      code: 'ENS-INFO',
      title: 'Enseignant-chercheur — Informatique',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depInfo,
      reportsToPositionId: 'position-chef-dep-info',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-chef-dep-math',
      code: 'CHEF-MATH',
      title: 'Chef de département — Mathématiques',
      jobId: 'job-responsable-departement',
      dimensionId: depMath,
      reportsToPositionId: 'position-doyen-sciences',
      validFrom: '2024-09-01',
      validTo: null,
    },
    {
      id: 'position-enseignant-fil-gl',
      code: 'ENS-FIL-GL',
      title: 'Enseignant-chercheur — Génie Logiciel',
      jobId: 'job-enseignant-chercheur',
      dimensionId: filGl,
      reportsToPositionId: 'position-chef-dep-info',
      validFrom: '2024-09-01',
      validTo: null,
    },
  ];

  const assignments: Assignment[] = [
    {
      id: 'assignment-mme-n-enseignant',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      positionId: 'position-enseignant-info',
      kind: 'primary',
      startDate: '2024-09-01',
      endDate: null,
      fte: 0.6,
      status: 'ACTIVE',
    },
    {
      id: 'assignment-mme-n-chef-math',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      positionId: 'position-chef-dep-math',
      kind: 'secondary',
      startDate: '2024-09-01',
      endDate: null,
      fte: 0.2,
      status: 'ACTIVE',
      reason: 'Responsabilité de département',
    },
    {
      id: 'assignment-mme-n-interim-fil-gl',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      positionId: 'position-enseignant-fil-gl',
      kind: 'interim',
      startDate: '2025-01-01',
      endDate: '2025-06-30',
      fte: 0.2,
      status: 'ENDED',
      reason: 'Intérim de six mois',
    },
    {
      id: 'assignment-ali-gestionnaire-rh',
      employmentId: DEMO_EMPLOYMENT_ALI,
      positionId: 'position-gestionnaire-rh',
      kind: 'primary',
      startDate: '2023-01-15',
      endDate: null,
      fte: 1,
      status: 'ACTIVE',
    },
  ];

  const mandates: Mandate[] = [
    {
      id: 'mandate-mme-n-srv-pers',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      dimensionId: srvPers,
      type: 'responsible',
      title: 'Responsable du service du personnel',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-mme-n-com-sci',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      dimensionId: comSci,
      type: 'member',
      title: 'Membre de la commission scientifique',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-ali-service-personnel',
      employmentId: DEMO_EMPLOYMENT_ALI,
      dimensionId: srvPers,
      type: 'responsible',
      title: 'Référent service du personnel',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-madeleine-com-sci',
      employmentId: 'employment-madeleine-renombo',
      dimensionId: comSci,
      type: 'president',
      title: 'Présidente de la commission scientifique',
      startDate: '2020-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-paul-srv-pers',
      employmentId: 'employment-paul-ekoue',
      dimensionId: srvPers,
      type: 'member',
      title: 'Membre du service du personnel',
      startDate: '2018-01-15',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-serge-lab-ia',
      employmentId: 'employment-serge-nkoghe',
      dimensionId: labIa,
      type: 'member',
      title: 'Membre du laboratoire IA',
      startDate: '2022-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-hyacinthe-l3gl',
      employmentId: 'employment-hyacinthe-muele',
      dimensionId: l3gl,
      type: 'responsible',
      title: 'Responsable pédagogique L3 GL',
      startDate: '2021-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'mandate-bertrand-com-sci',
      employmentId: 'employment-bertrand-avega',
      dimensionId: comSci,
      type: 'member',
      title: 'Membre de la commission scientifique',
      startDate: '2021-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
  ];

  const leaveTypes: LeaveType[] = [
    {
      id: 'leave-type-conges-payes',
      code: 'CP',
      name: 'Congés payés',
      maxLeavesAllowed: 30,
      // Droit légal : 2 jours ouvrables par mois de travail effectif.
      accrualDaysPerMonth: 2,
      // Le valideur doit statuer sous 3 jours calendaires.
      approvalSlaDays: 3,
      isLwp: false,
      allowNegative: false,
      includeHoliday: false,
      applicableAfterDays: 15,
      active: true,
    },
    {
      id: 'leave-type-maternite',
      code: 'MAT',
      name: 'Congé maternité',
      // 14 semaines (GABON_LABOR_RULES.maternityWeeks) ≈ 70 jours ouvrés.
      maxContinuousDays: 70,
      isLwp: false,
      allowNegative: true,
      includeHoliday: true,
      active: true,
    },
    {
      id: 'leave-type-sans-solde',
      code: 'SS',
      name: 'Congé sans solde',
      isLwp: true,
      allowNegative: true,
      includeHoliday: false,
      active: true,
    },
  ];

  const leaveAllocations: LeaveAllocation[] = [
    {
      id: 'leave-alloc-mme-n-2025',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2025-01-01',
      toDate: '2025-12-31',
      allocated: 30,
    },
    {
      id: 'leave-alloc-ali-2025',
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2025-01-01',
      toDate: '2025-12-31',
      allocated: 30,
    },
  ];

  // Catalogue des jours fériés — 16 jours/an conformément aux règles gabonaises
  // (GABON_LABOR_RULES.publicHolidaysPerYear). Liste configurable, non exhaustive
  // du droit local : à valider avec le service RH pour les jours à caractère local.
  const holidays: Holiday[] = [
    { id: 'holiday-2025-01-01', date: '2025-01-01', name: 'Jour de l’an' },
    { id: 'holiday-2025-04-18', date: '2025-04-18', name: 'Jeudi saint' },
    { id: 'holiday-2025-04-19', date: '2025-04-19', name: 'Vendredi saint' },
    { id: 'holiday-2025-04-21', date: '2025-04-21', name: 'Lundi de Pâques' },
    { id: 'holiday-2025-04-22', date: '2025-04-22', name: 'Mardi de Pâques' },
    { id: 'holiday-2025-05-01', date: '2025-05-01', name: 'Fête du travail' },
    { id: 'holiday-2025-05-29', date: '2025-05-29', name: 'Ascension' },
    { id: 'holiday-2025-06-09', date: '2025-06-09', name: 'Lundi de Pentecôte' },
    { id: 'holiday-2025-06-19', date: '2025-06-19', name: 'Fête-Dieu' },
    { id: 'holiday-2025-08-15', date: '2025-08-15', name: 'Assomption' },
    { id: 'holiday-2025-08-17', date: '2025-08-17', name: 'Fête nationale' },
    { id: 'holiday-2025-11-01', date: '2025-11-01', name: 'Toussaint' },
    { id: 'holiday-2025-11-11', date: '2025-11-11', name: 'Armistice' },
    { id: 'holiday-2025-12-08', date: '2025-12-08', name: 'Immaculée Conception' },
    { id: 'holiday-2025-12-25', date: '2025-12-25', name: 'Noël' },
    { id: 'holiday-2025-12-26', date: '2025-12-26', name: 'Lendemain de Noël' },
    { id: 'holiday-2026-01-01', date: '2026-01-01', name: 'Jour de l’an' },
  ];

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'leave-request-ali-aout',
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2025-08-04',
      toDate: '2025-08-08',
      halfDay: false,
      totalDays: 4,
      reason: 'Congés d’été',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
      createdAt: '2025-07-10',
    },
    {
      id: 'leave-request-junior-aout',
      employmentId: 'employment-junior-obiang',
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2026-08-10',
      toDate: '2026-08-14',
      halfDay: false,
      totalDays: 5,
      reason: 'Congés annuels',
      status: 'APPROVED',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
      createdAt: '2026-07-20',
      decidedAt: '2026-07-22',
    },
    {
      id: 'leave-request-clarisse-decembre',
      employmentId: 'employment-clarisse-mayouba',
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2026-12-20',
      toDate: '2026-12-31',
      halfDay: false,
      totalDays: 8,
      reason: 'Fêtes de fin d’année',
      status: 'APPROVED',
      approverEmploymentId: 'employment-hyacinthe-muele',
      createdAt: '2026-11-15',
      decidedAt: '2026-11-18',
    },
    {
      id: 'leave-request-landry-juillet',
      employmentId: 'employment-landry-ondo',
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2026-07-06',
      toDate: '2026-07-10',
      halfDay: false,
      totalDays: 5,
      reason: 'Congés d’été en famille',
      status: 'REJECTED',
      approverEmploymentId: DEMO_EMPLOYMENT_ALI,
      decisionComment: 'Effectif insuffisant sur la période de clôture',
      createdAt: '2026-06-20',
      decidedAt: '2026-06-24',
    },
    {
      id: 'leave-request-brice-decembre',
      employmentId: 'employment-brice-minko',
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2026-12-14',
      toDate: '2026-12-18',
      halfDay: false,
      totalDays: 5,
      reason: 'Congés de fin d’année',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_ALI,
      createdAt: '2026-12-10',
    },
    {
      id: 'leave-request-ornella-fin-annee',
      employmentId: 'employment-ornella-biyoghe',
      leaveTypeId: 'leave-type-conges-payes',
      fromDate: '2026-12-28',
      toDate: '2026-12-31',
      halfDay: false,
      totalDays: 4,
      reason: 'Pont de fin d’année',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_ALI,
      createdAt: '2026-12-15',
    },
  ];

  const shiftTypes: ShiftType[] = [
    {
      id: 'shift-type-standard',
      code: 'STD',
      name: 'Créneau standard',
      startTime: '08:30',
      endTime: '17:00',
      lateGraceMinutes: 15,
      earlyGraceMinutes: 15,
      active: true,
    },
    {
      id: 'shift-type-matin',
      code: 'MAT',
      name: 'Équipe matin',
      startTime: '06:00',
      endTime: '14:00',
      lateGraceMinutes: 10,
      earlyGraceMinutes: 10,
      active: true,
    },
  ];

  const shiftAssignments: ShiftAssignment[] = [
    {
      id: 'shift-assign-mme-n',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      shiftTypeId: 'shift-type-standard',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
    {
      id: 'shift-assign-ali',
      employmentId: DEMO_EMPLOYMENT_ALI,
      shiftTypeId: 'shift-type-standard',
      startDate: '2024-09-01',
      endDate: null,
      status: 'ACTIVE',
    },
  ];

  const receptionEvents: PresenceEvent[] = [
    {
      id: 'presence-ali-1-in',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'IN',
      occurredAt: '2025-03-03T08:32',
      recordedAt: '2025-03-03T08:32',
      sourceId: 'source-reception',
      status: 'CONFIRMED',
      recordedByEmploymentId: DEMO_EMPLOYMENT_MME_N,
      checkinId: 'checkin-ali-1-in',
    },
    {
      id: 'presence-ali-1-out',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'OUT',
      occurredAt: '2025-03-03T17:05',
      recordedAt: '2025-03-03T17:05',
      sourceId: 'source-badgeuse',
      status: 'CONFIRMED',
      checkinId: 'checkin-ali-1-out',
    },
    {
      id: 'presence-ali-2-in',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'IN',
      occurredAt: '2025-03-04T09:10',
      recordedAt: '2025-03-04T09:10',
      sourceId: 'source-mobile',
      status: 'CONFIRMED',
      checkinId: 'checkin-ali-2-in',
    },
    {
      id: 'presence-ali-2-out',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'OUT',
      occurredAt: '2025-03-04T16:40',
      recordedAt: '2025-03-04T16:40',
      sourceId: 'source-reception',
      status: 'CONFIRMED',
      recordedByEmploymentId: DEMO_EMPLOYMENT_MME_N,
      checkinId: 'checkin-ali-2-out',
    },
    // Les événements récents sont générés par buildAttendancePresenceEvents
    // (bas de fichier) : couverture de tous les actifs sur les ~4 derniers mois.
  ];

  const openings: JobOpening[] = [
    {
      id: 'opening-ens-info',
      code: 'OFF-2025-001',
      title: 'Enseignant-chercheur — Génie Logiciel',
      positionId: 'position-enseignant-fil-gl',
      openings: 1,
      targetStartDate: '2025-09-01',
      status: 'OPEN',
    },
    {
      id: 'opening-gest-rh',
      code: 'OFF-2025-002',
      title: 'Agent du personnel',
      positionId: 'position-agent-personnel-3',
      openings: 1,
      targetStartDate: '2025-10-01',
      status: 'OPEN',
    },
  ];

  const applications: JobApplication[] = [
    {
      id: 'application-candidate-1',
      openingId: 'opening-ens-info',
      firstName: 'Sara',
      lastName: 'Koumba',
      email: 'sara.koumba@example.invalid',
      stage: 'INTERVIEW',
      interviews: [{ id: 'interview-1', at: '2025-04-10T10:00', kind: 'rh', feedback: 'Bon profil', rating: 4 }],
      appliedAt: '2025-03-15',
    },
    {
      id: 'application-candidate-2',
      openingId: 'opening-ens-info',
      firstName: 'Marc',
      lastName: 'Obame',
      email: 'marc.obame@example.invalid',
      stage: 'SCREENING',
      interviews: [],
      appliedAt: '2025-04-01',
    },
  ];

  const journeyTasks: JourneyTask[] = [
    {
      id: 'journey-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'ONBOARDING',
      title: 'Remise du règlement intérieur',
      dueDate: '2023-01-20',
      status: 'DONE',
    },
    {
      id: 'journey-ali-2',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'ONBOARDING',
      title: 'Visite médicale d’embauche',
      dueDate: '2023-02-15',
      status: 'TODO',
    },
    {
      id: 'journey-ornella-1',
      employmentId: 'employment-ornella-biyoghe',
      kind: 'ONBOARDING',
      title: 'Signature du contrat de travail',
      dueDate: '2024-01-31',
      status: 'DONE',
    },
    {
      id: 'journey-ornella-2',
      employmentId: 'employment-ornella-biyoghe',
      kind: 'ONBOARDING',
      title: 'Formation aux outils RH',
      dueDate: '2024-03-15',
      status: 'DONE',
    },
    {
      id: 'journey-naomi-1',
      employmentId: 'employment-naomi-ebot',
      kind: 'ONBOARDING',
      title: 'Accueil et remise du matériel',
      dueDate: '2025-09-30',
      status: 'TODO',
    },
  ];

  const reviewCycles: ReviewCycle[] = [
    {
      id: 'cycle-2025',
      code: 'CYC-2025',
      name: 'Évaluation annuelle 2025',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      status: 'OPEN',
    },
    {
      id: 'cycle-2026',
      code: 'CYC-2026',
      name: 'Évaluation annuelle 2026',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      status: 'OPEN',
    },
  ];

  const objectives: Objective[] = [
    {
      id: 'objective-mme-n-1',
      cycleId: 'cycle-2025',
      employmentId: DEMO_EMPLOYMENT_MME_N,
      assignmentId: 'assignment-mme-n-enseignant',
      title: 'Publier deux articles scientifiques',
      target: '2 articles acceptés',
      progress: 50,
      status: 'IN_PROGRESS',
    },
    {
      id: 'objective-serge-1',
      cycleId: 'cycle-2026',
      employmentId: 'employment-serge-nkoghe',
      assignmentId: 'assignment-extra-1',
      title: 'Encadrer deux stagaires du master IA',
      target: '2 rapports de stage validés',
      progress: 40,
      status: 'IN_PROGRESS',
    },
    {
      id: 'objective-landry-1',
      cycleId: 'cycle-2026',
      employmentId: 'employment-landry-ondo',
      assignmentId: 'assignment-extra-14',
      title: 'Dématérialiser les dossiers du service',
      target: '100 % des dossiers indexés',
      progress: 65,
      status: 'IN_PROGRESS',
    },
    {
      id: 'objective-paulk-1',
      cycleId: 'cycle-2026',
      employmentId: 'employment-paul-ekoue',
      assignmentId: 'assignment-extra-11',
      title: 'Déployer le plan GPEC 2026-2028',
      target: 'Cartographie des besoins validée',
      progress: 30,
      status: 'IN_PROGRESS',
    },
  ];

  const evaluations: Evaluation[] = [
    {
      id: 'evaluation-ali-1',
      cycleId: 'cycle-2025',
      employmentId: DEMO_EMPLOYMENT_ALI,
      rating: 4,
      strengths: 'Rigueur, ponctualité',
      status: 'SUBMITTED',
    },
    {
      id: 'evaluation-landry-1',
      cycleId: 'cycle-2025',
      employmentId: 'employment-landry-ondo',
      rating: 5,
      strengths: 'Organisation, réactivité',
      status: 'SUBMITTED',
    },
    {
      id: 'evaluation-brice-1',
      cycleId: 'cycle-2025',
      employmentId: 'employment-brice-minko',
      rating: 3,
      strengths: 'Ponctualité',
      status: 'DRAFT',
    },
  ];

  const skills: Skill[] = [
    { id: 'skill-mme-n-1', personId: DEMO_PERSON_MME_N, name: 'Mathématiques', level: 5 },
    { id: 'skill-mme-n-2', personId: DEMO_PERSON_MME_N, name: 'Encadrement de la recherche', level: 5 },
    { id: 'skill-ali-1', personId: DEMO_PERSON_ALI, name: 'Gestion administrative', level: 3 },
    { id: 'skill-ali-2', personId: DEMO_PERSON_ALI, name: 'Logiciels RH', level: 4 },
  ];

  const certifications: Certification[] = [
    {
      id: 'cert-mme-n-1',
      personId: DEMO_PERSON_MME_N,
      name: 'Agrégation',
      issuer: 'Ministère de l’Enseignement supérieur',
      issuedAt: '2015-06-30',
      expiresAt: null,
    },
  ];

  const expenseClaims: ExpenseClaim[] = [
    {
      id: 'expense-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      assignmentId: 'assignment-ali-gestionnaire-rh',
      kind: 'transport',
      label: 'Déplacement mission régionale',
      amount: 45000,
      currency: 'XAF',
      incurredAt: '2025-03-14',
      status: 'SUBMITTED',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
    {
      id: 'expense-gael-1',
      employmentId: 'employment-gael-nziengui',
      assignmentId: 'assignment-extra-23',
      kind: 'mission',
      label: 'Déplacement salon professionnel SI',
      amount: 120000,
      currency: 'XAF',
      incurredAt: '2026-10-20',
      status: 'SUBMITTED',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
  ];

  const hrDocuments: HrDocument[] = [
    {
      id: 'doc-mme-n-1',
      personId: DEMO_PERSON_MME_N,
      employmentId: DEMO_EMPLOYMENT_MME_N,
      kind: 'ATTESTATION',
      title: 'Attestation de travail',
      reference: 'ATT-2025-014',
      issuedAt: '2025-01-10',
      expiresAt: null,
    },
    {
      id: 'doc-paul-1',
      personId: 'person-paul-ekoue',
      employmentId: 'employment-paul-ekoue',
      kind: 'ATTESTATION',
      title: 'Attestation de travail',
      reference: 'ATT-2026-003',
      issuedAt: '2026-02-10',
      expiresAt: null,
    },
    {
      id: 'doc-madeleine-1',
      personId: 'person-madeleine-renombo',
      employmentId: 'employment-madeleine-renombo',
      kind: 'DIPLOMA',
      title: 'Diplôme d’État — Droit public',
      reference: 'DIP-1998-117',
      issuedAt: '1998-07-01',
      expiresAt: null,
    },
  ];

  const relationCases: RelationCase[] = [
    {
      id: 'case-ali-1',
      personId: DEMO_PERSON_ALI,
      kind: 'GRIEVANCE',
      subject: 'Conditions de travail',
      status: 'IN_REVIEW',
      confidential: false,
      createdAt: '2025-02-20',
    },
    {
      id: 'case-ornella-1',
      personId: 'person-ornella-biyoghe',
      kind: 'GRIEVANCE',
      subject: 'Charge de travail en période d’intégration',
      status: 'IN_REVIEW',
      confidential: true,
      createdAt: '2026-11-05',
    },
  ];

  const workIncidents: WorkIncident[] = [
    {
      id: 'incident-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      kind: 'ACCIDENT',
      occurredAt: '2025-03-05',
      description: 'Chute dans les escaliers du bâtiment administratif',
      declarationDueAt: '2025-03-07',
      status: 'CLOSED',
      cnssDeclaredAt: '2025-03-06',
    },
    {
      id: 'incident-esther-1',
      employmentId: 'employment-esther-mba',
      kind: 'OCCUPATIONAL_DISEASE',
      occurredAt: '2026-09-14',
      description: 'Fatigue oculaire liée au travail sur écran prolongé',
      declarationDueAt: '2026-09-16',
      status: 'UNDER_INVESTIGATION',
    },
  ];

  const employmentAmendments: EmploymentAmendment[] = [
    {
      id: 'amendment-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      field: 'weeklyHours',
      previousValue: '35',
      newValue: '40',
      reason: 'Passage à temps plein',
      effectiveDate: '2024-06-01',
    },
    {
      id: 'amendment-ornella-1',
      employmentId: 'employment-ornella-biyoghe',
      field: 'weeklyHours',
      previousValue: '24',
      newValue: '35',
      reason: 'Passage à 80 % après période d’essai',
      effectiveDate: '2025-06-01',
    },
    {
      id: 'amendment-naomi-1',
      employmentId: 'employment-naomi-ebot',
      field: 'positionTitle',
      previousValue: 'Agent d’accueil',
      newValue: 'Agent d’accueil et standard',
      reason: 'Évolution de poste après six mois',
      effectiveDate: '2026-03-01',
    },
  ];

  const successionPlans: SuccessionPlan[] = [
    {
      id: 'succession-chef-dept',
      positionId: 'position-chef-dep-info',
      successorEmploymentId: DEMO_EMPLOYMENT_MME_N,
      readiness: 4,
      status: 'PREPARING',
      notes: 'Mme N. pressentie comme successeure du chef de département Info',
    },
  ];

  const auditEvents: AuditEvent[] = [
    {
      id: 'audit-seed-1',
      at: '2025-01-10T09:00',
      actorEmploymentId: DEMO_EMPLOYMENT_MME_N,
      action: 'person.update',
      entityType: 'person',
      entityId: DEMO_PERSON_MME_N,
      summary: 'Mise à jour du dossier personne',
    },
    {
      id: 'audit-seed-2',
      at: '2026-12-15T14:30',
      actorEmploymentId: DEMO_EMPLOYMENT_ALI,
      action: 'leave.request.create',
      entityType: 'leaveRequest',
      entityId: 'leave-request-ornella-fin-annee',
      summary: 'Création d’une demande de congés',
    },
    {
      id: 'audit-seed-3',
      at: '2026-12-20T09:05',
      actorEmploymentId: DEMO_EMPLOYMENT_MME_N,
      action: 'position.assign',
      entityType: 'assignment',
      entityId: 'assignment-extra-15',
      summary: 'Affectation de Hyacinthe Mouele au poste de chef de département Info',
    },
  ];

  const attendanceRequests: AttendanceRequest[] = [
    {
      id: 'attendance-request-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2025-04-02',
      kind: 'CORRECTION',
      note: 'Oubli du pointage de sortie',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
      approverVia: 'supervision',
      approverChain: ['POS-CHEF-DEPT'],
    },
    {
      id: 'attendance-request-junior-1',
      employmentId: 'employment-junior-obiang',
      date: '2026-12-22',
      kind: 'CORRECTION',
      note: 'Pointage d’entrée oublié (télétravail)',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
      approverVia: 'supervision',
      approverChain: ['POS-CHEF-DEPT'],
    },
  ];

  const overtimeRequests: OvertimeRequest[] = [
    {
      id: 'overtime-request-ali-1',
      employmentId: DEMO_EMPLOYMENT_ALI,
      date: '2025-04-05',
      minutes: 120,
      period: 'WEEKEND',
      rate: 0.5,
      reason: 'Clôture du projet de recherche avant échéance',
      status: 'PENDING',
      approverEmploymentId: DEMO_EMPLOYMENT_MME_N,
      approverVia: 'supervision',
      approverChain: ['POS-CHEF-DEPT'],
      createdAt: '2025-04-04',
    },
    {
      id: 'overtime-request-esther-1',
      employmentId: 'employment-esther-mba',
      date: '2026-12-19',
      minutes: 180,
      period: 'WEEKEND',
      rate: 0.5,
      reason: 'Soutenance de master co-encadrée',
      status: 'PENDING',
      approverEmploymentId: 'employment-madeleine-renombo',
      approverVia: 'supervision',
      approverChain: ['POS-DOYEN-SCI'],
      createdAt: '2026-12-18',
    },
  ];

  // ──────────────────────────────────────────────────────────────────────────
  // Effectif complémentaire : 24 recrutements couvrant toute l'organisation.
  // Table-driven : chaque ligne produit Person + Employment + Affectation
  // (primaire, 1 ETP) + allocation CP + compétences. Un poste = un occupant.
  // ──────────────────────────────────────────────────────────────────────────

  // Postes supplémentaires (chacun avec son emploi principal associé).
  const extraPositionSpecs: Array<{
    id: string;
    code: string;
    title: string;
    jobId: string;
    dimensionId: string;
    reportsToPositionId: string | null;
    functionId: string;
  }> = [
    // Enseignants-chercheurs
    {
      id: 'position-ens-info-2',
      code: 'ENS-INFO-2',
      title: 'Enseignant-chercheur — Informatique',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depInfo,
      reportsToPositionId: 'position-chef-dep-info',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-info-3',
      code: 'ENS-INFO-3',
      title: 'Enseignant-chercheur — Informatique',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depInfo,
      reportsToPositionId: 'position-chef-dep-info',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-math-1',
      code: 'ENS-MATH-1',
      title: 'Enseignant-chercheur — Mathématiques',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depMath,
      reportsToPositionId: 'position-chef-dep-math',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-math-2',
      code: 'ENS-MATH-2',
      title: 'Enseignant-chercheur — Mathématiques',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depMath,
      reportsToPositionId: 'position-chef-dep-math',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-math-3',
      code: 'ENS-MATH-3',
      title: 'Enseignant-chercheur — Mathématiques',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depMath,
      reportsToPositionId: 'position-chef-dep-math',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-fil-1',
      code: 'ENS-FIL-1',
      title: 'Enseignant-chercheur — Génie Logiciel',
      jobId: 'job-enseignant-chercheur',
      dimensionId: filGl,
      reportsToPositionId: 'position-chef-dep-info',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-droit-1',
      code: 'ENS-DROIT-1',
      title: 'Enseignant-chercheur — Droit',
      jobId: 'job-enseignant-chercheur',
      dimensionId: facDroit,
      reportsToPositionId: 'position-chef-pole-droit',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-droit-2',
      code: 'ENS-DROIT-2',
      title: 'Enseignant-chercheur — Droit',
      jobId: 'job-enseignant-chercheur',
      dimensionId: facDroit,
      reportsToPositionId: 'position-chef-pole-droit',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-sci-1',
      code: 'ENS-SCI-1',
      title: 'Enseignant-chercheur — Sciences',
      jobId: 'job-enseignant-chercheur',
      dimensionId: facSci,
      reportsToPositionId: 'position-doyen-sciences',
      functionId: 'fn-enseignant-chercheur',
    },
    {
      id: 'position-ens-sci-2',
      code: 'ENS-SCI-2',
      title: 'Enseignant-chercheur — Sciences',
      jobId: 'job-enseignant-chercheur',
      dimensionId: facSci,
      reportsToPositionId: 'position-doyen-sciences',
      functionId: 'fn-enseignant-chercheur',
    },
    // Direction & pédagogie
    {
      id: 'position-doyen-droit',
      code: 'DOYEN-DROIT',
      title: 'Doyen de la Faculté de Droit',
      jobId: 'job-direction',
      dimensionId: facDroit,
      reportsToPositionId: null,
      functionId: 'fn-direction',
    },
    {
      id: 'position-chef-pole-droit',
      code: 'CHEF-DROIT',
      title: 'Chef de pôle — Droit',
      jobId: 'job-responsable-departement',
      dimensionId: facDroit,
      reportsToPositionId: 'position-doyen-droit',
      functionId: 'fn-responsable-dept',
    },
    {
      id: 'position-resp-pedagogique',
      code: 'RESP-PED-L3',
      title: 'Responsable pédagogique — Licence 3 GL',
      jobId: 'job-responsable-departement',
      dimensionId: l3gl,
      reportsToPositionId: 'position-chef-dep-info',
      functionId: 'fn-responsable-dept',
    },
    // RH & administration
    {
      id: 'position-gest-rh-2',
      code: 'GEST-RH-2',
      title: 'Gestionnaire RH adjoint',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-dir-rh',
      functionId: 'fn-gestionnaire-rh',
    },
    {
      id: 'position-charge-etudes-rh',
      code: 'CHARGE-ETU-RH',
      title: 'Chargé d’études RH',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-dir-rh',
      functionId: 'fn-gestionnaire-rh',
    },
    {
      id: 'position-agent-personnel-1',
      code: 'AGT-PERS-1',
      title: 'Agent du personnel',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-gestionnaire-rh',
      functionId: 'fn-administration',
    },
    {
      id: 'position-agent-personnel-2',
      code: 'AGT-PERS-2',
      title: 'Agent du personnel',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-gestionnaire-rh',
      functionId: 'fn-administration',
    },
    // Poste laissé vacant : cible de l’offre OFF-2025-002.
    {
      id: 'position-agent-personnel-3',
      code: 'AGT-PERS-3',
      title: 'Agent du personnel',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-gestionnaire-rh',
      functionId: 'fn-administration',
    },
    {
      id: 'position-archiviste',
      code: 'ARCHIVISTE',
      title: 'Archiviste',
      jobId: 'job-administration',
      dimensionId: srvAncien,
      reportsToPositionId: 'position-dir-rh',
      functionId: 'fn-administration',
    },
    {
      id: 'position-assistant-dir-rh',
      code: 'ASSIST-DIR-RH',
      title: 'Assistant de direction RH',
      jobId: 'job-administration',
      dimensionId: dirRh,
      reportsToPositionId: 'position-dir-rh',
      functionId: 'fn-administration',
    },
    {
      id: 'position-accueil',
      code: 'ACCUEIL',
      title: 'Agent d’accueil',
      jobId: 'job-administration',
      dimensionId: srvPers,
      reportsToPositionId: 'position-gestionnaire-rh',
      functionId: 'fn-administration',
    },
    // Informatique
    {
      id: 'position-dev-fullstack',
      code: 'DEV-FULL',
      title: 'Développeur Fullstack',
      jobId: 'job-informatique',
      dimensionId: srvDev,
      reportsToPositionId: null,
      functionId: 'fn-informatique',
    },
    {
      id: 'position-admin-systeme',
      code: 'ADMIN-SYS',
      title: 'Administrateur système',
      jobId: 'job-informatique',
      dimensionId: dirTech,
      reportsToPositionId: null,
      functionId: 'fn-informatique',
    },
  ];

  const extraPositions: Position[] = extraPositionSpecs.map((spec) => ({
    id: spec.id,
    code: spec.code,
    title: spec.title,
    jobId: spec.jobId,
    dimensionId: spec.dimensionId,
    reportsToPositionId: spec.reportsToPositionId,
    validFrom: '2024-09-01',
    validTo: null,
  }));

  const extraPositionEmployments: PositionEmployment[] = extraPositionSpecs.map((spec, index) => ({
    id: `posemp-extra-${index + 1}`,
    positionId: spec.id,
    functionId: spec.functionId,
    primary: true,
    validFrom: '2024-09-01',
    validTo: null,
  }));

  // Recrutements : l'ordre de la table fixe les matricules RH-0003…RH-0026
  // et les identifiants `employment-<slug>` / `assignment-extra-<n>`.
  const extraHires: Array<{
    personId: string;
    firstName: string;
    lastName: string;
    gender: 'F' | 'M';
    photoUrl: string;
    hireDate: string;
    endDate?: string | null;
    weeklyHours?: number;
    positionId: string;
    contractType: string;
    managerEmploymentId?: string;
  }> = [
    // Enseignants-chercheurs
    {
      personId: 'person-serge-nkoghe',
      firstName: 'Serge',
      lastName: 'Nkoghe',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/1.jpg',
      hireDate: '2021-09-01',
      positionId: 'position-ens-info-2',
      contractType: 'CDI',
      managerEmploymentId: 'employment-hyacinthe-muele',
    },
    {
      personId: 'person-clarisse-mayouba',
      firstName: 'Clarisse',
      lastName: 'Mayouba',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/2.jpg',
      hireDate: '2022-01-10',
      positionId: 'position-ens-info-3',
      contractType: 'CDI',
      managerEmploymentId: 'employment-hyacinthe-muele',
    },
    {
      personId: 'person-junior-obiang',
      firstName: 'Junior',
      lastName: 'Obiang',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/2.jpg',
      hireDate: '2020-09-01',
      positionId: 'position-ens-math-1',
      contractType: 'CDI',
      managerEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
    {
      personId: 'person-prisca-ndong',
      firstName: 'Prisca',
      lastName: 'Ndong',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/3.jpg',
      hireDate: '2023-02-01',
      positionId: 'position-ens-math-2',
      contractType: 'CDI',
      managerEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
    {
      personId: 'person-sandra-obame',
      firstName: 'Sandra',
      lastName: 'Obame',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/4.jpg',
      hireDate: '2024-09-01',
      positionId: 'position-ens-math-3',
      contractType: 'CDI',
      managerEmploymentId: DEMO_EMPLOYMENT_MME_N,
    },
    {
      personId: 'person-rodrigue-mouity',
      firstName: 'Rodrigue',
      lastName: 'Mouity',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/3.jpg',
      hireDate: '2022-09-01',
      positionId: 'position-ens-fil-1',
      contractType: 'CDI',
      managerEmploymentId: 'employment-hyacinthe-muele',
    },
    {
      personId: 'person-grace-atsame',
      firstName: 'Grâce',
      lastName: 'Atsame',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/5.jpg',
      hireDate: '2021-01-15',
      positionId: 'position-ens-droit-1',
      contractType: 'CDI',
      managerEmploymentId: 'employment-bertrand-avega',
    },
    {
      personId: 'person-ulrich-bikoro',
      firstName: 'Ulrich',
      lastName: 'Bikoro',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/4.jpg',
      hireDate: '2023-09-01',
      positionId: 'position-ens-droit-2',
      contractType: 'CDI',
      managerEmploymentId: 'employment-bertrand-avega',
    },
    {
      personId: 'person-esther-mba',
      firstName: 'Esther',
      lastName: 'Mba',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/6.jpg',
      hireDate: '2020-01-10',
      positionId: 'position-ens-sci-1',
      contractType: 'CDI',
      managerEmploymentId: 'employment-madeleine-renombo',
    },
    {
      personId: 'person-sylvie-ombouet',
      firstName: 'Sylvie',
      lastName: 'Ombouet',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/7.jpg',
      hireDate: '2022-09-01',
      positionId: 'position-ens-sci-2',
      contractType: 'CDI',
      managerEmploymentId: 'employment-madeleine-renombo',
    },
    // Direction & pédagogie
    {
      personId: 'person-paul-ekoue',
      firstName: 'Paul',
      lastName: 'Ekoue',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/5.jpg',
      hireDate: '2018-01-15',
      positionId: 'position-dir-rh',
      contractType: 'CDI',
    },
    {
      personId: 'person-madeleine-renombo',
      firstName: 'Madeleine',
      lastName: 'Renombo',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/8.jpg',
      hireDate: '2015-09-01',
      positionId: 'position-doyen-sciences',
      contractType: 'CDI',
    },
    {
      personId: 'person-solange-mboumba',
      firstName: 'Solange',
      lastName: 'Mboumba',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/9.jpg',
      hireDate: '2017-09-01',
      positionId: 'position-doyen-droit',
      contractType: 'CDI',
    },
    {
      personId: 'person-landry-ondo',
      firstName: 'Landry',
      lastName: 'Ondo',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/6.jpg',
      hireDate: '2021-03-01',
      positionId: 'position-charge-etudes-rh',
      contractType: 'CDI',
      managerEmploymentId: DEMO_EMPLOYMENT_ALI,
    },
    {
      personId: 'person-hyacinthe-muele',
      firstName: 'Hyacinthe',
      lastName: 'Mouele',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/7.jpg',
      hireDate: '2019-09-01',
      positionId: 'position-chef-dep-info',
      contractType: 'CDI',
      managerEmploymentId: 'employment-madeleine-renombo',
    },
    {
      personId: 'person-bertrand-avega',
      firstName: 'Bertrand',
      lastName: 'Avega',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/8.jpg',
      hireDate: '2020-09-01',
      positionId: 'position-chef-pole-droit',
      contractType: 'CDI',
      managerEmploymentId: 'employment-solange-mboumba',
    },
    // RH & administration
    {
      personId: 'person-nadege-essono',
      firstName: 'Nadège',
      lastName: 'Essono',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/10.jpg',
      hireDate: '2022-06-01',
      positionId: 'position-gest-rh-2',
      contractType: 'CDI',
      managerEmploymentId: 'employment-paul-ekoue',
    },
    {
      personId: 'person-brice-minko',
      firstName: 'Brice',
      lastName: 'Minko',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/9.jpg',
      hireDate: '2023-01-10',
      positionId: 'position-agent-personnel-1',
      contractType: 'CDI',
      managerEmploymentId: DEMO_EMPLOYMENT_ALI,
    },
    {
      personId: 'person-ornella-biyoghe',
      firstName: 'Ornella',
      lastName: 'Biyoghe',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/11.jpg',
      hireDate: '2024-02-01',
      endDate: '2026-01-31',
      weeklyHours: 35,
      positionId: 'position-agent-personnel-2',
      contractType: 'CDD',
      managerEmploymentId: DEMO_EMPLOYMENT_ALI,
    },
    {
      personId: 'person-cedric-mayack',
      firstName: 'Cédric',
      lastName: 'Mayack',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/10.jpg',
      hireDate: '2019-09-01',
      positionId: 'position-archiviste',
      contractType: 'CDI',
      managerEmploymentId: 'employment-paul-ekoue',
    },
    {
      personId: 'person-yannick-moubelet',
      firstName: 'Yannick',
      lastName: 'Moubelet',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/11.jpg',
      hireDate: '2022-09-01',
      positionId: 'position-assistant-dir-rh',
      contractType: 'CDI',
      managerEmploymentId: 'employment-paul-ekoue',
    },
    {
      personId: 'person-naomi-ebot',
      firstName: 'Naomi',
      lastName: 'Ebot',
      gender: 'F',
      photoUrl: 'https://randomuser.me/api/portraits/women/12.jpg',
      hireDate: '2025-09-01',
      endDate: '2027-08-31',
      weeklyHours: 30,
      positionId: 'position-accueil',
      contractType: 'CDD',
      managerEmploymentId: DEMO_EMPLOYMENT_ALI,
    },
    // Informatique
    {
      personId: 'person-gael-nziengui',
      firstName: 'Gaël',
      lastName: 'Nziengui',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/12.jpg',
      hireDate: '2021-09-01',
      positionId: 'position-dev-fullstack',
      contractType: 'CDI',
    },
    {
      personId: 'person-marcel-tsiba',
      firstName: 'Marcel',
      lastName: 'Tsiba',
      gender: 'M',
      photoUrl: 'https://randomuser.me/api/portraits/men/13.jpg',
      hireDate: '2019-01-15',
      positionId: 'position-admin-systeme',
      contractType: 'CDI',
    },
  ];

  const slug = (personId: string) => personId.replace(/^person-/, '');
  const emailSlug = (value: string) =>
    value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const hireEmploymentId = (personId: string) => `employment-${slug(personId)}`;

  const hireSkillsByJob: Record<string, Array<[string, number]>> = {
    'job-enseignant-chercheur': [
      ['Recherche scientifique', 4],
      ['Pédagogie universitaire', 3],
    ],
    'job-responsable-departement': [
      ['Management d’équipe', 4],
      ['Droit universitaire', 3],
    ],
    'job-direction': [
      ['Pilotage stratégique', 5],
      ['Gestion budgétaire', 4],
    ],
    'job-administration': [
      ['Gestion administrative', 3],
      ['Accueil et orientation', 2],
    ],
    'job-informatique': [
      ['Développement web', 4],
      ['Administration système', 3],
    ],
  };

  const extraPersons: Person[] = extraHires.map((hire, index) => ({
    id: hire.personId,
    firstName: hire.firstName,
    lastName: hire.lastName,
    gender: hire.gender,
    photoUrl: hire.photoUrl,
    matricule: `RH-${String(index + 3).padStart(4, '0')}`,
    email: `${emailSlug(hire.firstName)}.${emailSlug(hire.lastName)}@example.invalid`,
    phone: `+000 000 000 ${String(index + 3).padStart(3, '0')}`,
    status: 'ACTIVE',
    birthDate: `${1978 + ((index * 5) % 22)}-${String((index % 12) + 1).padStart(2, '0')}-${String((index % 27) + 1).padStart(2, '0')}`,
    hireDate: hire.hireDate,
  }));

  const extraEmployments: Employment[] = extraHires.map((hire) => ({
    id: hireEmploymentId(hire.personId),
    personId: hire.personId,
    legalEmployerDimensionId: univ,
    contractType: hire.contractType,
    startDate: hire.hireDate,
    endDate: hire.endDate ?? null,
    status: 'ACTIVE',
    weeklyHours: hire.weeklyHours ?? 40,
    positionTitle: extraPositionSpecs.find((spec) => spec.id === hire.positionId)?.title,
    managerEmploymentId: hire.managerEmploymentId,
  }));

  const extraAssignments: Assignment[] = extraHires.map((hire, index) => ({
    id: `assignment-extra-${index + 1}`,
    employmentId: hireEmploymentId(hire.personId),
    positionId: hire.positionId,
    functionId: extraPositionSpecs.find((spec) => spec.id === hire.positionId)?.functionId,
    kind: 'primary',
    startDate: hire.hireDate,
    endDate: null,
    fte: 1,
    status: 'ACTIVE',
  }));

  const extraLeaveAllocations: LeaveAllocation[] = extraEmployments.map((employment, index) => ({
    id: `leave-alloc-extra-${index + 1}`,
    employmentId: employment.id,
    leaveTypeId: 'leave-type-conges-payes',
    fromDate: '2026-01-01',
    toDate: '2026-12-31',
    allocated: 30,
  }));

  const extraSkills: Skill[] = extraHires.flatMap((hire, index) => {
    const jobId = extraPositionSpecs.find((spec) => spec.id === hire.positionId)?.jobId ?? '';
    return (hireSkillsByJob[jobId] ?? []).map(([name, level], skillIndex) => ({
      id: `skill-extra-${index + 1}-${skillIndex + 1}`,
      personId: hire.personId,
      name,
      level,
    }));
  });

  const extraShiftAssignments: ShiftAssignment[] = extraEmployments
    .filter((employment) => employment.status === 'ACTIVE')
    .map((employment, index) => ({
      id: `shift-assign-extra-${index + 1}`,
      employmentId: employment.id,
      shiftTypeId: index % 2 === 0 ? 'shift-type-standard' : 'shift-type-matin',
      startDate: employment.startDate,
      endDate: null,
      status: 'ACTIVE',
    }));

  // -- Présence de démonstration -------------------------------------------
  // Fenêtre glissante de ~4 mois qui se termine à « aujourd'hui » : les dates
  // futures ne sont jamais seedées, la plus récente est toujours le jour J.
  const attendanceTo = seedToDateOnly(new Date());
  const attendanceFrom = addDaysToDateOnly(attendanceTo, -120);
  const holidayDates = new Set(holidays.map((holiday) => holiday.date));
  const generatedHolidays = buildSundayHolidays(attendanceFrom, attendanceTo);
  for (const holiday of generatedHolidays) holidayDates.add(holiday.date);
  const generatedPresenceEvents = buildAttendancePresenceEvents({
    employments: [...employments, ...extraEmployments],
    shiftAssignments: [...shiftAssignments, ...extraShiftAssignments],
    shiftTypes,
    holidayDates,
    from: attendanceFrom,
    to: attendanceTo,
  });

  const base: DemoRhData = {
    persons: [...persons, ...extraPersons],
    employments: [...employments, ...extraEmployments],
    jobs,
    jobFunctions,
    jobEmployments,
    positionEmployments: [...positionEmployments, ...extraPositionEmployments],
    positions: [...positions, ...extraPositions],
    assignments: [...assignments, ...extraAssignments],
    mandates,
    leaveTypes,
    leaveAllocations: [...leaveAllocations, ...extraLeaveAllocations],
    leaveRequests,
    holidays: [...holidays, ...generatedHolidays],
    shiftTypes,
    shiftAssignments: [...shiftAssignments, ...extraShiftAssignments],
    presenceSources: PRESENCE_SOURCES,
    presenceEvents: [...receptionEvents, ...generatedPresenceEvents],
    openings,
    applications,
    journeyTasks,
    attendanceRequests,
    overtimeRequests,
    reviewCycles,
    objectives,
    evaluations,
    skills: [...skills, ...extraSkills],
    certifications,
    expenseClaims,
    hrDocuments,
    relationCases,
    workIncidents,
    employmentAmendments,
    successionPlans,
    auditEvents,
  };
  return withHistory(base, seedToDateOnly(new Date()));
}

// -----------------------------------------------------------------------------
// Générateur déterministe de pointages (jeu de démonstration)
//   Produit des présences réalistes — très majoritairement des PRESENT, peu
//   d'ABSENT, horaires et retards/sorties variables — sur une fenêtre glissante
//   qui se termine toujours à « aujourd'hui ». Les dimanches sont couverts par
//   des jours fériés « Dimanche » pour éviter des absences de masse le jour de
//   repos. Déterministe : mêmes données d'entrée → mêmes pointages.
// -----------------------------------------------------------------------------

function seedToDateOnly(date: Date): DateOnly {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDaysToDateOnly(date: DateOnly, days: number): DateOnly {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(year, month - 1, day);
  value.setDate(value.getDate() + days);
  return seedToDateOnly(value);
}

function isSundayDateOnly(date: DateOnly): boolean {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).getDay() === 0;
}

function wallMinutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function wallTimeOf(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** PRNG déterministe (FNV-1a puis mulberry32) indexé sur une graine texte. */
function seededRandom(seedText: string): () => number {
  let hash = 2166136261;
  for (const char of seedText) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface AttendanceSeedInput {
  employments: Employment[];
  shiftAssignments: ShiftAssignment[];
  shiftTypes: ShiftType[];
  holidayDates: ReadonlySet<string>;
  from: DateOnly;
  to: DateOnly;
}

/**
 * Génère les événements de présence IN/OUT d'une fenêtre `[from, to]`
 * (aujourd'hui inclus, jamais au-delà) pour chaque emploi actif ayant un
 * horaire actif — les pointages en sont la projection consolidée.
 * Répartition visée : ~6 % d'absences, ~11 % de demi-journées parmi les
 * présents, horaires d'entrée/sortie légèrement variables avec retards et
 * sorties anticipées occasionnels.
 */
function buildAttendancePresenceEvents(input: AttendanceSeedInput): PresenceEvent[] {
  const events: PresenceEvent[] = [];
  const shiftById = new Map(input.shiftTypes.map((shift) => [shift.id, shift]));
  // Sources de capture : la réception enregistre en premier, la badgeuse et
  // le portail mobile alimentent le même journal d'événements.
  const EVENT_SOURCES = ['source-reception', 'source-badgeuse', 'source-mobile'];

  for (const employment of input.employments) {
    if (employment.status !== 'ACTIVE') continue;
    const from = employment.startDate > input.from ? employment.startDate : input.from;
    const to = employment.endDate !== null && employment.endDate < input.to ? employment.endDate : input.to;
    if (from > to) continue;

    for (let date = from; date <= to; date = addDaysToDateOnly(date, 1)) {
      if (isSundayDateOnly(date) || input.holidayDates.has(date)) continue;

      const assignment = input.shiftAssignments.find(
        (item) =>
          item.employmentId === employment.id &&
          item.status === 'ACTIVE' &&
          item.startDate <= date &&
          (item.endDate === null || item.endDate >= date),
      );
      const shift = assignment ? shiftById.get(assignment.shiftTypeId) : undefined;
      if (!shift || !shift.active) continue;

      const startMin = wallMinutesOf(shift.startTime);
      const endMin = wallMinutesOf(shift.endTime);
      if (endMin <= startMin) continue; // poste de nuit : non couvert par le générateur

      const rand = seededRandom(`${employment.id}|${date}`);
      if (rand() < 0.06) continue; // absence : aucun événement

      const halfDay = rand() < 0.12;
      // Journée non clôturée : aujourd'hui, la majorité est encore au travail
      // (IN sans OUT — la journée « tourne ») ; les jours passés, ~4 % ont
      // oublié de pointer la sortie (alerte « journée non clôturée »).
      const stillOpen = !halfDay && (date === input.to ? rand() >= 0.3 : rand() < 0.04);
      // Journée en deux temps : une sortie puis un retour dans la même journée
      // (course, rendez-vous…) — pointages IN/OUT appariés en plusieurs plages.
      const splitDay = !halfDay && !stillOpen && rand() < 0.12;

      // Plages [IN, OUT] de la journée ; `outMin` absent = journée encore ouverte.
      const ranges: Array<{ inMin: number; outMin?: number }> = [];
      if (halfDay) {
        ranges.push({
          inMin: startMin - Math.floor(rand() * 9),
          outMin: startMin + 150 + Math.floor(rand() * 51),
        });
      } else if (splitDay) {
        ranges.push(
          {
            inMin: startMin - Math.floor(rand() * 11) + (rand() < 0.14 ? 20 + Math.floor(rand() * 26) : 0),
            outMin: startMin + 240 + Math.floor(rand() * 30),
          },
          {
            inMin: startMin + 330 + Math.floor(rand() * 40),
            outMin: endMin - Math.floor(rand() * 13) - (rand() < 0.12 ? 20 + Math.floor(rand() * 31) : 0),
          },
        );
      } else {
        const inMin = startMin - Math.floor(rand() * 11) + (rand() < 0.14 ? 20 + Math.floor(rand() * 26) : 0);
        const outMin = endMin - Math.floor(rand() * 13) - (rand() < 0.12 ? 20 + Math.floor(rand() * 31) : 0);
        if (!stillOpen && outMin <= inMin + 30) continue; // garde-fou : journée incohérente
        ranges.push({ inMin, ...(stillOpen ? {} : { outMin }) });
      }

      const pushEvent = (kind: 'IN' | 'OUT', at: string, tag: string) => {
        const sourceId = EVENT_SOURCES[Math.floor(rand() * EVENT_SOURCES.length)];
        events.push({
          id: `presence-gen-${employment.id}-${date}-${tag}`,
          employmentId: employment.id,
          kind,
          occurredAt: at,
          recordedAt: at,
          sourceId,
          status: 'CONFIRMED',
          recordedByEmploymentId: sourceId === 'source-reception' ? DEMO_EMPLOYMENT_MME_N : undefined,
          checkinId: `checkin-gen-${employment.id}-${date}-${tag}`,
        });
      };
      ranges.forEach((range, rangeIndex) => {
        pushEvent('IN', `${date}T${wallTimeOf(Math.max(0, range.inMin))}`, `in${rangeIndex}`);
        if (range.outMin !== undefined && range.outMin > range.inMin + 30) {
          pushEvent('OUT', `${date}T${wallTimeOf(range.outMin)}`, `out${rangeIndex}`);
        }
      });
    }
  }
  return events;
}

/** Couvre chaque dimanche de la fenêtre comme jour férié (« Dimanche »). */
function buildSundayHolidays(from: DateOnly, to: DateOnly): Holiday[] {
  const holidays: Holiday[] = [];
  for (let date = from; date <= to; date = addDaysToDateOnly(date, 1)) {
    if (isSundayDateOnly(date)) {
      holidays.push({ id: `holiday-sunday-${date}`, date, name: 'Dimanche' });
    }
  }
  return holidays;
}
