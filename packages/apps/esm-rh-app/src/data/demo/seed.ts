import type { Assignment, Employment, Job, Mandate, Person, Position } from '../../domain/hr';
import type { Holiday, LeaveAllocation, LeaveRequest, LeaveType } from '../../domain/leave';
import type { AttendanceRequest, Checkin, ShiftAssignment, ShiftType } from '../../domain/attendance';
import type { JobApplication, JobOpening, JourneyTask } from '../../domain/recruitment';
import type { Certification, Evaluation, Objective, ReviewCycle, Skill } from '../../domain/performance';
import type { ExpenseClaim, HrDocument, RelationCase, WorkIncident } from '../../domain/admin';
import type { EmploymentAmendment } from '../../domain/hr';
import type { SuccessionPlan } from '../../domain/performance';
import type { AuditEvent } from '../../domain/policies';
import rawSnapshot from './dimensions.snapshot.json';

export interface DemoRhData {
  persons: Person[];
  employments: Employment[];
  jobs: Job[];
  positions: Position[];
  assignments: Assignment[];
  mandates: Mandate[];
  leaveTypes: LeaveType[];
  leaveAllocations: LeaveAllocation[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  shiftTypes: ShiftType[];
  shiftAssignments: ShiftAssignment[];
  checkins: Checkin[];
  openings: JobOpening[];
  applications: JobApplication[];
  journeyTasks: JourneyTask[];
  attendanceRequests: AttendanceRequest[];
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
  (rawSnapshot.dimensions as Array<{ id: string; code: string }>).map((dimension) => [
    dimension.code,
    dimension.id,
  ]),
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

export function createSeedData(): DemoRhData {
  const univ = demoDimensionId('UNIV');
  const depInfo = demoDimensionId('DEP-INFO');
  const depMath = demoDimensionId('DEP-MATH');
  const filGl = demoDimensionId('FIL-GL');
  const facSci = demoDimensionId('FAC-SCI');
  const comSci = demoDimensionId('COM-SCI');
  const dirRh = demoDimensionId('DIR-RH');
  const srvPers = demoDimensionId('SRV-PERS');

  const persons: Person[] = [
    {
      id: DEMO_PERSON_MME_N,
      firstName: 'Nadia',
      lastName: 'Mensah',
      gender: 'F',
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
  ];

  const leaveTypes: LeaveType[] = [
    {
      id: 'leave-type-conges-payes',
      code: 'CP',
      name: 'Congés payés',
      maxLeavesAllowed: 30,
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

  const holidays: Holiday[] = [
    { id: 'holiday-2025-01-01', date: '2025-01-01', name: 'Jour de l’an' },
    { id: 'holiday-2025-04-21', date: '2025-04-21', name: 'Fête du travail' },
    { id: 'holiday-2025-05-01', date: '2025-05-01', name: 'Fête du travail' },
    { id: 'holiday-2025-05-29', date: '2025-05-29', name: 'Ascension' },
    { id: 'holiday-2025-08-15', date: '2025-08-15', name: 'Assomption' },
    { id: 'holiday-2025-11-01', date: '2025-11-01', name: 'Toussaint' },
    { id: 'holiday-2025-12-25', date: '2025-12-25', name: 'Noël' },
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
  ];

  const shiftTypes: ShiftType[] = [
    {
      id: 'shift-type-standard',
      code: 'STD',
      name: 'Horaires standards',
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

  const checkins: Checkin[] = [
    { id: 'checkin-ali-1-in', employmentId: DEMO_EMPLOYMENT_ALI, logType: 'IN', at: '2025-03-03T08:32' },
    { id: 'checkin-ali-1-out', employmentId: DEMO_EMPLOYMENT_ALI, logType: 'OUT', at: '2025-03-03T17:05' },
    { id: 'checkin-ali-2-in', employmentId: DEMO_EMPLOYMENT_ALI, logType: 'IN', at: '2025-03-04T09:10' },
    { id: 'checkin-ali-2-out', employmentId: DEMO_EMPLOYMENT_ALI, logType: 'OUT', at: '2025-03-04T16:40' },
  ];

  const openings: JobOpening[] = [
    {
      id: 'opening-ens-info',
      code: 'OFF-2025-001',
      title: 'Enseignant-chercheur — Informatique',
      jobId: 'job-enseignant-chercheur',
      dimensionId: depInfo,
      openings: 1,
      targetStartDate: '2025-09-01',
      status: 'OPEN',
    },
    {
      id: 'opening-gest-rh',
      code: 'OFF-2025-002',
      title: 'Gestionnaire RH',
      jobId: 'job-administration',
      dimensionId: srvPers,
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
      interviews: [
        { id: 'interview-1', at: '2025-04-10T10:00', kind: 'rh', feedback: 'Bon profil', rating: 4 },
      ],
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
  ];

  const skills: Skill[] = [
    { id: 'skill-mme-n-1', personId: DEMO_PERSON_MME_N, name: 'Mathématiques', level: 5 },
    { id: 'skill-ali-1', personId: DEMO_PERSON_ALI, name: 'Gestion administrative', level: 3 },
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
  ];

  return {
    persons,
    employments,
    jobs,
    positions,
    assignments,
    mandates,
    leaveTypes,
    leaveAllocations,
    leaveRequests,
    holidays,
    shiftTypes,
    shiftAssignments,
    checkins,
    openings,
    applications,
    journeyTasks,
    attendanceRequests,
    reviewCycles,
    objectives,
    evaluations,
    skills,
    certifications,
    expenseClaims,
    hrDocuments,
    relationCases,
    workIncidents,
    employmentAmendments,
    successionPlans,
    auditEvents,
  };
}
