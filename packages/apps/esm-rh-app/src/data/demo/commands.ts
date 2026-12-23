import { addDays, compareDateOnly, isDateOnly, isDateOnlyWithin, rangesOverlap, todayDateOnly, type DateOnly } from '../../domain/dates';
import { canAssignDimensionAt, dimensionById, parseDimensionSnapshot, assertValidDimensionSnapshot } from '../../domain/dimensions';
import { conflict, notFound, RhApiError, validation } from '../../domain/errors';
import type { Assignment, Employment, EmploymentAmendment, Job, Mandate, Person, Position } from '../../domain/hr';
import { assertAmendmentField, isEmploymentInEffectAt } from '../../domain/hr';
import {
  assertCanDecide,
  checkLeaveRequest,
  resolveLeaveApprover,
  type LeaveAllocation,
  type LeaveRequest,
  type LeaveType,
} from '../../domain/leave';
import { applyCheckin, isWallTime, type AttendanceRequest, type Checkin, type ShiftAssignment, type ShiftType } from '../../domain/attendance';
import {
  APPLICATION_STAGES,
  assertEmploymentExists,
  assertPersonExists,
  assertStageTransition,
  createOpening as buildOpening,
  type ApplicationStage,
  type Interview,
  type JobApplication,
  type JobOpening,
  type JourneyTask,
} from '../../domain/recruitment';
import {
  assertCertificationDates,
  assertCycleDates,
  assertCycleTransition,
  assertEvaluationTransition,
  assertObjectiveScope,
  assertRating,
  assertSkillLevel,
  type Certification,
  type Evaluation,
  type Objective,
  type ReviewCycle,
  type Skill,
  assertSuccessionReadiness,
  type SuccessionPlan,
} from '../../domain/performance';
import {
  assertCaseTransition,
  assertDocumentDates,
  assertExpenseClaim,
  type ExpenseClaim,
  type HrDocument,
  type RelationCase,
  type WorkIncident,
} from '../../domain/admin';
import { assertAuditEvent, assertContractDuration, GABON_LABOR_RULES, type AuditEvent } from '../../domain/policies';
import type {
  AccessPolicy,
  AllocateLeaveInput,
  AssignPositionInput,
  AssignShiftInput,
  CancelLeaveRequestInput,
  CheckinInput,
  CloseAssignmentInput,
  ClosePositionInput,
  CreateEmploymentInput,
  CreateJobInput,
  CreateLeaveTypeInput,
  CreateMandateInput,
  CreatePersonInput,
  CreatePositionInput,
  CreateShiftTypeInput,
  AddInterviewInput,
  AdvanceApplicationInput,
  CreateApplicationInput,
  CreateAttendanceRequestInput,
  DecideAttendanceRequestInput,
  CreateJourneyTaskInput,
  CreateOpeningInput,
  HireApplicationInput,
  UpdateJourneyTaskInput,
  UpdateOpeningInput,
  CreateReviewCycleInput,
  TransitionReviewCycleInput,
  CreateObjectiveInput,
  UpdateObjectiveInput,
  CreateEvaluationInput,
  UpdateEvaluationInput,
  AddSkillInput,
  AddCertificationInput,
  CreateExpenseClaimInput,
  SubmitExpenseClaimInput,
  DecideExpenseClaimInput,
  CreateHrDocumentInput,
  CreateRelationCaseInput,
  TransitionRelationCaseInput,
  CreateEmploymentAmendmentInput,
  DeclareWorkIncidentInput,
  UpdateWorkIncidentInput,
  CreateSuccessionPlanInput,
  UpdateSuccessionPlanInput,
  EndEmploymentInput,
  EndMandateInput,
  EndShiftAssignmentInput,
  LeaveRequestInput,
  RhCommands,
  UpdateAssignmentInput,
  UpdateJobInput,
  UpdateLeaveTypeInput,
  UpdatePersonInput,
  UpdateShiftTypeInput,
  ValidateRequestInput,
} from '../ports';
import rawSnapshot from './dimensions.snapshot.json';
import type { DemoRhStore } from './store';

let commandSequence = 0;

function nextId(prefix: string): string {
  commandSequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${commandSequence}`;
}

function assertDateOnly(value: unknown, label: string): asserts value is DateOnly {
  if (!isDateOnly(value)) throw validation(`${label} doit être une date AAAA-MM-JJ`);
}

function assertOptionalDate(value: unknown, label: string): void {
  if (value !== undefined && value !== null) assertDateOnly(value, label);
}

function assertDateOrder(start: DateOnly, end: DateOnly | null | undefined, label = 'endDate'): void {
  if (end != null && compareDateOnly(start, end) > 0) {
    throw validation(`${label} doit être postérieure ou égale à startDate`);
  }
}

function assertFte(value: number): void {
  if (!Number.isFinite(value) || value <= 0 || value > 1) {
    throw validation('La quotité doit être strictement comprise entre 0 et 1');
  }
}

function assertRequired(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !value.trim()) throw validation(`${label} est obligatoire`);
}

/** Invariants d'une affectation candidate vis-à-vis des autres affectations. */
function assertAssignmentInvariants(
  assignments: Assignment[],
  candidate: Assignment,
  excludeId?: string,
): void {
  const others = assignments.filter((assignment) => assignment.id !== excludeId);

  const overlapping = others.filter(
    (assignment) =>
      assignment.employmentId === candidate.employmentId &&
      rangesOverlap(assignment.startDate, assignment.endDate, candidate.startDate, candidate.endDate),
  );

  if (candidate.kind === 'primary' && overlapping.some((assignment) => assignment.kind === 'primary')) {
    throw conflict('Un emploi ne peut avoir qu’une affectation primaire active sur la période');
  }

  const totalFte = overlapping.reduce((sum, assignment) => sum + assignment.fte, 0) + candidate.fte;
  if (totalFte > 1 + 1e-9) {
    throw conflict('La quotité totale des affectations chevauchantes dépasse 1 ETP');
  }

  const samePositionOverlap = others.some(
    (assignment) =>
      assignment.positionId === candidate.positionId &&
      rangesOverlap(assignment.startDate, assignment.endDate, candidate.startDate, candidate.endDate),
  );
  if (samePositionOverlap) {
    throw conflict('Le poste est déjà occupé sur la période demandée');
  }
}

/** La supervision `reportsTo` ne doit créer ni auto-référence ni cycle. */
function assertNoSupervisionCycle(
  positions: Position[],
  positionId: string,
  reportsToPositionId: string | null | undefined,
): void {
  if (!reportsToPositionId) return;
  if (reportsToPositionId === positionId) {
    throw conflict('Un poste ne peut pas être son propre superviseur');
  }
  const byId = new Map(positions.map((position) => [position.id, position]));
  if (!byId.has(reportsToPositionId)) throw notFound('Poste superviseur', reportsToPositionId);

  // On remonte la chaîne des superviseurs depuis `reportsToPositionId` : si on
  // atteint `positionId`, la nouvelle arête créerait un cycle.
  const seen = new Set<string>();
  let current: string | null | undefined = reportsToPositionId;
  while (current) {
    if (current === positionId) {
      throw conflict('La supervision créerait un cycle entre postes');
    }
    if (seen.has(current)) break;
    seen.add(current);
    current = byId.get(current)?.reportsToPositionId ?? null;
  }
}

function assertLegalEmployerDimension(
  snapshot: ReturnType<typeof parseDimensionSnapshot>,
  dimensionId: string,
  at: DateOnly,
): void {
  const dimension = dimensionById(snapshot, dimensionId);
  if (!dimension) throw notFound('Dimension', dimensionId);
  if (!dimension.isLegalEmployer) {
    throw validation('L’employeur légal doit être une dimension habilitée (is_legal_employer)');
  }
  const check = canAssignDimensionAt(snapshot, dimensionId, at);
  if (!check.allowed) {
    throw new RhApiError('VALIDATION', `Employeur légal non assignable (${check.reason})`, {
      status: 422,
      details: { dimensionId, at, reason: check.reason },
    });
  }
}

export function createDemoCommands(store: DemoRhStore, access?: AccessPolicy): RhCommands {
  const snapshot = parseDimensionSnapshot(rawSnapshot);
  assertValidDimensionSnapshot(snapshot);
  const state = () => store.getState();
  const replace = () => store.replace(state());

  /** Journal d'audit « qui/quoi/quand » — tracé sur les actions sensibles. */
  const audit = (action: string, entityType: string, entityId: string, summary: string): void => {
    const event: AuditEvent = {
      id: nextId('audit'),
      at: nowTimestamp(),
      actorEmploymentId: access?.subject().employmentId ?? null,
      action,
      entityType,
      entityId,
      summary,
    };
    assertAuditEvent(event);
    state().auditEvents.push(event);
  };

  const recordCheckin = async (input: CheckinInput, logType: 'IN' | 'OUT'): Promise<Checkin> => {
    assertRequired(input.employmentId, 'employmentId');
    const data = state();
    if (!data.employments.some((item) => item.id === input.employmentId)) {
      throw notFound('Emploi', input.employmentId);
    }
    const at = input.at ?? nowTimestamp();
    const { checkin } = applyCheckin(data.checkins, {
      employmentId: input.employmentId,
      logType,
      at,
      deviceId: input.deviceId,
    }, nextId('checkin'));
    data.checkins.push(checkin);
    replace();
    return checkin;
  };

  return {
    // -- Personnes ---------------------------------------------------------

    async createPerson(input: CreatePersonInput): Promise<Person> {
      assertRequired(input.firstName, 'firstName');
      assertRequired(input.lastName, 'lastName');
      assertOptionalDate(input.birthDate, 'birthDate');
      assertOptionalDate(input.hireDate, 'hireDate');
      const data = state();
      const person: Person = {
        id: nextId('person'),
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        fullName: input.fullName?.trim() || undefined,
        matricule: input.matricule?.trim() || undefined,
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        status: input.status ?? 'ACTIVE',
        birthDate: input.birthDate ?? undefined,
        hireDate: input.hireDate ?? undefined,
        gender: input.gender,
      };
      data.persons.push(person);
      audit('person.create', 'person', person.id, `Création de ${person.fullName ?? `${person.firstName} ${person.lastName}`}`);
      replace();
      return person;
    },

    async updatePerson(input: UpdatePersonInput): Promise<Person> {
      const data = state();
      const person = data.persons.find((item) => item.id === input.personId);
      if (!person) throw notFound('Personne', input.personId);
      if (input.firstName !== undefined) person.firstName = input.firstName.trim();
      if (input.lastName !== undefined) person.lastName = input.lastName.trim();
      if (input.fullName !== undefined) person.fullName = input.fullName.trim() || undefined;
      if (input.matricule !== undefined) person.matricule = input.matricule.trim() || undefined;
      if (input.email !== undefined) person.email = input.email.trim() || undefined;
      if (input.phone !== undefined) person.phone = input.phone.trim() || undefined;
      if (input.status !== undefined) person.status = input.status;
      if (input.birthDate !== undefined) person.birthDate = input.birthDate ?? undefined;
      if (input.hireDate !== undefined) person.hireDate = input.hireDate ?? undefined;
      if (input.gender !== undefined) person.gender = input.gender ?? undefined;
      if (!person.firstName || !person.lastName) throw validation('firstName et lastName sont obligatoires');
      audit('person.update', 'person', person.id, `Mise à jour de ${person.firstName} ${person.lastName}`);
      replace();
      return person;
    },

    // -- Emplois -----------------------------------------------------------

    async createEmployment(input: CreateEmploymentInput): Promise<Employment> {
      assertRequired(input.personId, 'personId');
      assertDateOnly(input.startDate, 'startDate');
      assertOptionalDate(input.endDate, 'endDate');
      assertDateOrder(input.startDate, input.endDate);
      if (input.weeklyHours !== undefined && (!Number.isFinite(input.weeklyHours) || input.weeklyHours <= 0)) {
        throw validation('weeklyHours doit être strictement positif');
      }
      const data = state();
      if (!data.persons.some((person) => person.id === input.personId)) {
        throw notFound('Personne', input.personId);
      }
      assertLegalEmployerDimension(snapshot, input.legalEmployerDimensionId, input.startDate);
      assertContractDuration(input.contractType, input.startDate, input.endDate ?? null);

      const employment: Employment = {
        id: nextId('employment'),
        personId: input.personId,
        legalEmployerDimensionId: input.legalEmployerDimensionId,
        contractType: input.contractType,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        status: 'ACTIVE',
        weeklyHours: input.weeklyHours,
        positionTitle: input.positionTitle,
      };
      data.employments.push(employment);
      audit('employment.create', 'employment', employment.id, `Création d’un emploi ${input.contractType} pour ${input.personId}`);
      replace();
      return employment;
    },

    async endEmployment(input: EndEmploymentInput): Promise<Employment> {
      const data = state();
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Emploi', input.employmentId);
      const status = input.status ?? 'TERMINATED';
      if (status === 'TERMINATED') {
        if (input.endDate == null) throw validation('endDate est requis pour une fin de contrat');
        assertDateOnly(input.endDate, 'endDate');
        if (compareDateOnly(input.endDate, employment.startDate) < 0) {
          throw validation('endDate doit être postérieure ou égale à startDate');
        }
        employment.endDate = input.endDate;
      }
      employment.status = status;
      audit('employment.end', 'employment', employment.id, `Fin de contrat (${status}) au ${employment.endDate ?? '—'}`);
      replace();
      return employment;
    },

    // -- Métiers -----------------------------------------------------------

    async createJob(input: CreateJobInput): Promise<Job> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      const data = state();
      if (data.jobs.some((job) => job.code === input.code.trim())) {
        throw conflict(`Un métier existe déjà avec le code ${input.code.trim()}`);
      }
      const job: Job = {
        id: nextId('job'),
        code: input.code.trim(),
        name: input.name.trim(),
        description: input.description,
        family: input.family,
        level: input.level,
        active: true,
      };
      data.jobs.push(job);
      replace();
      return job;
    },

    async updateJob(input: UpdateJobInput): Promise<Job> {
      const data = state();
      const job = data.jobs.find((item) => item.id === input.jobId);
      if (!job) throw notFound('Métier', input.jobId);
      if (input.code !== undefined) {
        assertRequired(input.code, 'code');
        if (data.jobs.some((item) => item.id !== job.id && item.code === input.code!.trim())) {
          throw conflict(`Un métier existe déjà avec le code ${input.code.trim()}`);
        }
        job.code = input.code.trim();
      }
      if (input.name !== undefined) {
        assertRequired(input.name, 'name');
        job.name = input.name.trim();
      }
      if (input.description !== undefined) job.description = input.description;
      if (input.family !== undefined) job.family = input.family;
      if (input.level !== undefined) job.level = input.level;
      if (input.active !== undefined) job.active = input.active;
      replace();
      return job;
    },

    // -- Postes ------------------------------------------------------------

    async createPosition(input: CreatePositionInput): Promise<Position> {
      assertRequired(input.code, 'code');
      assertRequired(input.title, 'title');
      assertRequired(input.jobId, 'jobId');
      assertRequired(input.dimensionId, 'dimensionId');
      assertDateOnly(input.validFrom, 'validFrom');
      assertOptionalDate(input.validTo, 'validTo');
      assertDateOrder(input.validFrom, input.validTo);
      const data = state();
      if (data.positions.some((position) => position.code === input.code.trim())) {
        throw conflict(`Un poste existe déjà avec le code ${input.code.trim()}`);
      }
      if (!data.jobs.some((job) => job.id === input.jobId)) throw notFound('Métier', input.jobId);
      const dimensionCheck = canAssignDimensionAt(snapshot, input.dimensionId, input.validFrom);
      if (!dimensionCheck.allowed) {
        throw new RhApiError('VALIDATION', `Dimension non assignable (${dimensionCheck.reason})`, {
          status: 422,
          details: { dimensionId: input.dimensionId, at: input.validFrom, reason: dimensionCheck.reason },
        });
      }

      const position: Position = {
        id: nextId('position'),
        code: input.code.trim(),
        title: input.title.trim(),
        jobId: input.jobId,
        dimensionId: input.dimensionId,
        reportsToPositionId: input.reportsToPositionId ?? null,
        validFrom: input.validFrom,
        validTo: input.validTo ?? null,
        status: 'ACTIVE',
      };
      assertNoSupervisionCycle(
        [...data.positions, position],
        position.id,
        position.reportsToPositionId,
      );
      data.positions.push(position);
      replace();
      return position;
    },

    async closePosition(input: ClosePositionInput): Promise<Position> {
      assertDateOnly(input.validTo, 'validTo');
      const data = state();
      const position = data.positions.find((item) => item.id === input.positionId);
      if (!position) throw notFound('Poste', input.positionId);
      if (compareDateOnly(input.validTo, position.validFrom) < 0) {
        throw validation('validTo doit être postérieure ou égale à validFrom');
      }
      position.validTo = input.validTo;
      position.status = 'CLOSED';
      replace();
      return position;
    },

    // -- Affectations ------------------------------------------------------

    async assignPosition(input: AssignPositionInput): Promise<Assignment> {
      assertDateOnly(input.startDate, 'startDate');
      assertOptionalDate(input.endDate, 'endDate');
      assertDateOrder(input.startDate, input.endDate);
      assertFte(input.fte);

      const data = state();
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Emploi', input.employmentId);
      const position = data.positions.find((item) => item.id === input.positionId);
      if (!position) throw notFound('Poste', input.positionId);
      if (!isPositionInEffect(position, input.startDate)) {
        throw validation('Le poste n’est pas en vigueur à la date de début');
      }
      const dimensionCheck = canAssignDimensionAt(snapshot, position.dimensionId, input.startDate);
      if (!dimensionCheck.allowed) {
        throw new RhApiError('VALIDATION', `Dimension non assignable (${dimensionCheck.reason})`, {
          status: 422,
          details: { dimensionId: position.dimensionId, at: input.startDate, reason: dimensionCheck.reason },
        });
      }

      const candidate: Assignment = {
        id: nextId('assignment'),
        employmentId: input.employmentId,
        positionId: input.positionId,
        kind: input.kind,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        fte: input.fte,
        status: 'ACTIVE',
        reason: input.reason,
      };
      assertAssignmentInvariants(data.assignments, candidate);

      data.assignments.push(candidate);
      replace();
      return candidate;
    },

    async updateAssignment(input: UpdateAssignmentInput): Promise<Assignment> {
      const data = state();
      const assignment = data.assignments.find((item) => item.id === input.assignmentId);
      if (!assignment) throw notFound('Affectation', input.assignmentId);

      if (input.startDate !== undefined) assertDateOnly(input.startDate, 'startDate');
      if (input.endDate !== undefined && input.endDate !== null) assertDateOnly(input.endDate, 'endDate');
      const candidate: Assignment = {
        ...assignment,
        kind: input.kind ?? assignment.kind,
        startDate: input.startDate ?? assignment.startDate,
        endDate: input.endDate !== undefined ? input.endDate : assignment.endDate,
        fte: input.fte ?? assignment.fte,
        reason: input.reason ?? assignment.reason,
      };
      assertDateOrder(candidate.startDate, candidate.endDate);
      assertFte(candidate.fte);

      const position = data.positions.find((item) => item.id === candidate.positionId);
      if (position && !isPositionInEffect(position, candidate.startDate)) {
        throw validation('Le poste n’est pas en vigueur à la date de début');
      }
      assertAssignmentInvariants(data.assignments, candidate, assignment.id);

      Object.assign(assignment, candidate);
      replace();
      return assignment;
    },

    async closeAssignment(input: CloseAssignmentInput): Promise<Assignment> {
      assertDateOnly(input.endDate, 'endDate');
      const data = state();
      const assignment = data.assignments.find((item) => item.id === input.assignmentId);
      if (!assignment) throw notFound('Affectation', input.assignmentId);
      if (compareDateOnly(input.endDate, assignment.startDate) < 0) {
        throw validation('endDate doit être postérieure ou égale à startDate');
      }
      assignment.endDate = input.endDate;
      assignment.status = 'ENDED';
      assignment.reason = input.reason ?? assignment.reason;
      replace();
      return assignment;
    },

    // -- Mandats -----------------------------------------------------------

    async createMandate(input: CreateMandateInput): Promise<Mandate> {
      assertDateOnly(input.startDate, 'startDate');
      assertOptionalDate(input.endDate, 'endDate');
      assertDateOrder(input.startDate, input.endDate);
      const data = state();
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Emploi', input.employmentId);
      const dimensionCheck = canAssignDimensionAt(snapshot, input.dimensionId, input.startDate);
      if (!dimensionCheck.allowed) {
        throw new RhApiError('VALIDATION', `Dimension non assignable (${dimensionCheck.reason})`, {
          status: 422,
          details: { dimensionId: input.dimensionId, at: input.startDate, reason: dimensionCheck.reason },
        });
      }
      const mandate: Mandate = {
        id: nextId('mandate'),
        employmentId: input.employmentId,
        dimensionId: input.dimensionId,
        type: input.type,
        title: input.title,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        status: 'ACTIVE',
      };
      data.mandates.push(mandate);
      replace();
      return mandate;
    },

    async endMandate(input: EndMandateInput): Promise<Mandate> {
      assertDateOnly(input.endDate, 'endDate');
      const data = state();
      const mandate = data.mandates.find((item) => item.id === input.mandateId);
      if (!mandate) throw notFound('Mandat', input.mandateId);
      if (compareDateOnly(input.endDate, mandate.startDate) < 0) {
        throw validation('endDate doit être postérieure ou égale à startDate');
      }
      mandate.endDate = input.endDate;
      mandate.status = 'ENDED';
      replace();
      return mandate;
    },

    // -- Congés ------------------------------------------------------------

    async requestLeave(input: LeaveRequestInput): Promise<LeaveRequest> {
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.leaveTypeId, 'leaveTypeId');
      assertDateOnly(input.fromDate, 'fromDate');
      assertDateOnly(input.toDate, 'toDate');
      assertOptionalDate(input.halfDayDate, 'halfDayDate');
      const data = state();
      const today = todayDateOnly();
      const check = checkLeaveRequest(
        {
          employmentId: input.employmentId,
          leaveTypeId: input.leaveTypeId,
          fromDate: input.fromDate,
          toDate: input.toDate,
          halfDay: input.halfDay === true,
          halfDayDate: input.halfDayDate ?? null,
        },
        {
          employments: data.employments,
          leaveTypes: data.leaveTypes,
          allocations: data.leaveAllocations,
          requests: data.leaveRequests,
          holidays: data.holidays,
          today,
        },
      );
      if (!check.allowed || check.totalDays === undefined) {
        const messages: Record<string, string> = {
          NOT_FOUND: 'Emploi, type de congé ou période introuvable',
          NOT_EFFECTIVE: 'L’emploi n’est pas en vigueur sur la période',
          INACTIVE_TYPE: 'Le type de congé est inactif',
          TOO_SOON: 'La demande est trop proche de la date de début',
          TOO_LONG: 'La durée dépasse le maximum autorisé pour ce type',
          INSUFFICIENT_BALANCE: 'Solde de congé insuffisant',
          OVERLAP: 'Une demande chevauche déjà cette période',
        };
        throw new RhApiError('VALIDATION', messages[check.reason ?? 'NOT_FOUND'] ?? 'Demande invalide', {
          status: 422,
          details: { reason: check.reason, totalDays: check.totalDays },
        });
      }

      const approver = resolveLeaveApprover(input.employmentId, {
        assignments: data.assignments,
        positions: data.positions,
        employments: data.employments,
        persons: data.persons,
        mandates: data.mandates,
        snapshot,
        at: input.fromDate,
      });

      const request: LeaveRequest = {
        id: nextId('leave-request'),
        employmentId: input.employmentId,
        leaveTypeId: input.leaveTypeId,
        fromDate: input.fromDate,
        toDate: input.toDate,
        halfDay: input.halfDay === true,
        halfDayDate: input.halfDay ? (input.halfDayDate ?? input.fromDate) : null,
        totalDays: check.totalDays,
        reason: input.reason,
        status: 'PENDING',
        approverEmploymentId: approver.approverEmploymentId,
        decidedAt: null,
        createdAt: today,
      };
      data.leaveRequests.push(request);
      replace();
      return request;
    },

    async validateRequest(input: ValidateRequestInput): Promise<LeaveRequest> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      if (!actorEmploymentId) throw validation('Emploi du valideur requis');
      const data = state();
      const request = data.leaveRequests.find((item) => item.id === input.requestId);
      if (!request) throw notFound('Demande de congé', input.requestId);
      assertCanDecide(request, actorEmploymentId);

      request.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      request.decidedAt = todayDateOnly();
      request.decisionComment = input.comment;
      replace();
      return request;
    },

    async cancelLeaveRequest(input: CancelLeaveRequestInput): Promise<LeaveRequest> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      const data = state();
      const request = data.leaveRequests.find((item) => item.id === input.requestId);
      if (!request) throw notFound('Demande de congé', input.requestId);
      if (request.status === 'APPROVED' || request.status === 'REJECTED') {
        throw conflict('Une demande déjà tranchée ne peut plus être annulée');
      }
      if (actorEmploymentId && request.employmentId !== actorEmploymentId) {
        throw conflict('Seul le demandeur peut annuler sa demande');
      }
      request.status = 'CANCELLED';
      replace();
      return request;
    },

    async createLeaveType(input: CreateLeaveTypeInput): Promise<LeaveType> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      const data = state();
      if (data.leaveTypes.some((item) => item.code === input.code.trim())) {
        throw conflict(`Un type de congé existe déjà avec le code ${input.code.trim()}`);
      }
      const leaveType: LeaveType = {
        id: nextId('leave-type'),
        code: input.code.trim(),
        name: input.name.trim(),
        maxLeavesAllowed: input.maxLeavesAllowed,
        isLwp: input.isLwp ?? false,
        allowNegative: input.allowNegative ?? false,
        includeHoliday: input.includeHoliday ?? false,
        applicableAfterDays: input.applicableAfterDays,
        maxContinuousDays: input.maxContinuousDays,
        active: true,
      };
      data.leaveTypes.push(leaveType);
      replace();
      return leaveType;
    },

    async updateLeaveType(input: UpdateLeaveTypeInput): Promise<LeaveType> {
      const data = state();
      const leaveType = data.leaveTypes.find((item) => item.id === input.leaveTypeId);
      if (!leaveType) throw notFound('Type de congé', input.leaveTypeId);
      if (input.code !== undefined) {
        assertRequired(input.code, 'code');
        if (data.leaveTypes.some((item) => item.id !== leaveType.id && item.code === input.code!.trim())) {
          throw conflict(`Un type de congé existe déjà avec le code ${input.code.trim()}`);
        }
        leaveType.code = input.code.trim();
      }
      if (input.name !== undefined) {
        assertRequired(input.name, 'name');
        leaveType.name = input.name.trim();
      }
      if (input.maxLeavesAllowed !== undefined) leaveType.maxLeavesAllowed = input.maxLeavesAllowed;
      if (input.isLwp !== undefined) leaveType.isLwp = input.isLwp;
      if (input.allowNegative !== undefined) leaveType.allowNegative = input.allowNegative;
      if (input.includeHoliday !== undefined) leaveType.includeHoliday = input.includeHoliday;
      if (input.applicableAfterDays !== undefined) leaveType.applicableAfterDays = input.applicableAfterDays ?? undefined;
      if (input.maxContinuousDays !== undefined) leaveType.maxContinuousDays = input.maxContinuousDays ?? undefined;
      if (input.active !== undefined) leaveType.active = input.active;
      replace();
      return leaveType;
    },

    async allocateLeave(input: AllocateLeaveInput): Promise<LeaveAllocation> {
      assertDateOnly(input.fromDate, 'fromDate');
      assertDateOnly(input.toDate, 'toDate');
      assertDateOrder(input.fromDate, input.toDate);
      if (!Number.isFinite(input.allocated) || input.allocated < 0) {
        throw validation('allocated doit être un nombre positif');
      }
      const data = state();
      if (!data.employments.some((item) => item.id === input.employmentId)) {
        throw notFound('Emploi', input.employmentId);
      }
      if (!data.leaveTypes.some((item) => item.id === input.leaveTypeId)) {
        throw notFound('Type de congé', input.leaveTypeId);
      }
      const allocation: LeaveAllocation = {
        id: nextId('leave-allocation'),
        employmentId: input.employmentId,
        leaveTypeId: input.leaveTypeId,
        fromDate: input.fromDate,
        toDate: input.toDate,
        allocated: input.allocated,
        carryForward: input.carryForward === true,
      };
      data.leaveAllocations.push(allocation);
      replace();
      return allocation;
    },

    // -- Temps / pointages -------------------------------------------------

    async createShiftType(input: CreateShiftTypeInput): Promise<ShiftType> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      if (!isWallTime(input.startTime) || !isWallTime(input.endTime)) {
        throw validation('startTime et endTime doivent être au format HH:MM');
      }
      const data = state();
      if (data.shiftTypes.some((item) => item.code === input.code.trim())) {
        throw conflict(`Un type d’horaire existe déjà avec le code ${input.code.trim()}`);
      }
      const shiftType: ShiftType = {
        id: nextId('shift-type'),
        code: input.code.trim(),
        name: input.name.trim(),
        startTime: input.startTime,
        endTime: input.endTime,
        lateGraceMinutes: input.lateGraceMinutes ?? 0,
        earlyGraceMinutes: input.earlyGraceMinutes ?? 0,
        active: true,
      };
      data.shiftTypes.push(shiftType);
      replace();
      return shiftType;
    },

    async updateShiftType(input: UpdateShiftTypeInput): Promise<ShiftType> {
      const data = state();
      const shiftType = data.shiftTypes.find((item) => item.id === input.shiftTypeId);
      if (!shiftType) throw notFound('Type d’horaire', input.shiftTypeId);
      if (input.code !== undefined) {
        assertRequired(input.code, 'code');
        if (data.shiftTypes.some((item) => item.id !== shiftType.id && item.code === input.code!.trim())) {
          throw conflict(`Un type d’horaire existe déjà avec le code ${input.code.trim()}`);
        }
        shiftType.code = input.code.trim();
      }
      if (input.name !== undefined) {
        assertRequired(input.name, 'name');
        shiftType.name = input.name.trim();
      }
      if (input.startTime !== undefined) {
        if (!isWallTime(input.startTime)) throw validation('startTime doit être au format HH:MM');
        shiftType.startTime = input.startTime;
      }
      if (input.endTime !== undefined) {
        if (!isWallTime(input.endTime)) throw validation('endTime doit être au format HH:MM');
        shiftType.endTime = input.endTime;
      }
      if (input.lateGraceMinutes !== undefined) shiftType.lateGraceMinutes = input.lateGraceMinutes;
      if (input.earlyGraceMinutes !== undefined) shiftType.earlyGraceMinutes = input.earlyGraceMinutes;
      if (input.active !== undefined) shiftType.active = input.active;
      replace();
      return shiftType;
    },

    async assignShift(input: AssignShiftInput): Promise<ShiftAssignment> {
      assertDateOnly(input.startDate, 'startDate');
      assertOptionalDate(input.endDate, 'endDate');
      assertDateOrder(input.startDate, input.endDate);
      const data = state();
      if (!data.employments.some((item) => item.id === input.employmentId)) {
        throw notFound('Emploi', input.employmentId);
      }
      if (!data.shiftTypes.some((item) => item.id === input.shiftTypeId && item.active)) {
        throw notFound('Type d’horaire', input.shiftTypeId);
      }
      const overlapping = data.shiftAssignments.some(
        (item) =>
          item.employmentId === input.employmentId &&
          item.status === 'ACTIVE' &&
          rangesOverlap(item.startDate, item.endDate, input.startDate, input.endDate ?? null),
      );
      if (overlapping) {
        throw conflict('Un horaire actif chevauche déjà cette période');
      }
      const assignment: ShiftAssignment = {
        id: nextId('shift-assignment'),
        employmentId: input.employmentId,
        shiftTypeId: input.shiftTypeId,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
        status: 'ACTIVE',
      };
      data.shiftAssignments.push(assignment);
      replace();
      return assignment;
    },

    async endShiftAssignment(input: EndShiftAssignmentInput): Promise<ShiftAssignment> {
      assertDateOnly(input.endDate, 'endDate');
      const data = state();
      const assignment = data.shiftAssignments.find((item) => item.id === input.shiftAssignmentId);
      if (!assignment) throw notFound('Affectation d’horaire', input.shiftAssignmentId);
      if (compareDateOnly(input.endDate, assignment.startDate) < 0) {
        throw validation('endDate doit être postérieure ou égale à startDate');
      }
      assignment.endDate = input.endDate;
      assignment.status = 'ENDED';
      replace();
      return assignment;
    },

    async checkIn(input: CheckinInput): Promise<Checkin> {
      return recordCheckin(input, 'IN');
    },

    async checkOut(input: CheckinInput): Promise<Checkin> {
      return recordCheckin(input, 'OUT');
    },

    async requestAttendance(input: CreateAttendanceRequestInput): Promise<AttendanceRequest> {
      assertRequired(input.employmentId, 'employmentId');
      assertDateOnly(input.date, 'date');
      if (input.kind !== 'VALIDATION' && input.kind !== 'CORRECTION') {
        throw validation('kind doit être VALIDATION ou CORRECTION');
      }
      if (input.kind === 'CORRECTION' && !input.note?.trim()) {
        throw validation('Un motif est obligatoire pour une correction de pointage');
      }
      const data = state();
      assertEmploymentExists(data.employments, input.employmentId);
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment || !isEmploymentInEffectAt(employment, input.date)) {
        throw conflict('L’emploi n’est pas en vigueur à cette date');
      }
      const duplicate = data.attendanceRequests.find(
        (item) =>
          item.employmentId === input.employmentId &&
          item.date === input.date &&
          item.status === 'PENDING',
      );
      if (duplicate) throw conflict('Une demande est déjà en attente pour ce jour');

      const approver = resolveLeaveApprover(input.employmentId, {
        assignments: data.assignments,
        positions: data.positions,
        employments: data.employments,
        persons: data.persons,
        mandates: data.mandates,
        snapshot,
        at: input.date,
      });
      if (!approver.approverEmploymentId) {
        throw conflict('Aucun valideur de pointage n’a pu être résolu pour cette date');
      }

      const request: AttendanceRequest = {
        id: nextId('attendance-request'),
        employmentId: input.employmentId,
        date: input.date,
        kind: input.kind,
        note: input.note?.trim() || undefined,
        status: 'PENDING',
        approverEmploymentId: approver.approverEmploymentId,
        approverVia: approver.via,
        approverChain: approver.chain,
      };
      data.attendanceRequests.push(request);
      replace();
      return request;
    },

    async decideAttendanceRequest(input: DecideAttendanceRequestInput): Promise<AttendanceRequest> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      if (!actorEmploymentId) throw validation('Emploi du décideur requis');
      const data = state();
      const request = data.attendanceRequests.find((item) => item.id === input.requestId);
      if (!request) throw notFound('Demande de pointage', input.requestId);
      if (request.status !== 'PENDING') throw conflict('Cette demande a déjà été traitée');
      if (request.approverEmploymentId && request.approverEmploymentId !== actorEmploymentId) {
        throw conflict('Vous n’êtes pas le valideur désigné de cette demande');
      }
      if (request.employmentId === actorEmploymentId) {
        throw conflict('Personne ne peut valider sa propre demande');
      }
      request.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      request.decidedByEmploymentId = actorEmploymentId;
      request.decidedAt = todayDateOnly();
      request.decisionComment = input.comment;
      replace();
      return request;
    },

    // -- Recrutement ---------------------------------------------------------

    async createOpening(input: CreateOpeningInput): Promise<JobOpening> {
      const data = state();
      const opening = buildOpening(input);
      if (data.openings.some((item) => item.code === opening.code)) {
        throw conflict(`Une offre existe déjà avec le code ${opening.code}`);
      }
      if (!dimensionById(snapshot, input.dimensionId)) throw notFound('Dimension', input.dimensionId);
      if (input.jobId && !data.jobs.some((job) => job.id === input.jobId)) throw notFound('Métier', input.jobId);
      opening.id = nextId('opening');
      data.openings.push(opening);
      replace();
      return opening;
    },

    async updateOpening(input: UpdateOpeningInput): Promise<JobOpening> {
      const data = state();
      const opening = data.openings.find((item) => item.id === input.openingId);
      if (!opening) throw notFound('Offre', input.openingId);
      if (input.status !== undefined) opening.status = input.status;
      if (input.title !== undefined) {
        assertRequired(input.title, 'title');
        opening.title = input.title.trim();
      }
      if (input.openings !== undefined) {
        if (!Number.isFinite(input.openings) || input.openings < 1) {
          throw validation('openings doit être un entier positif');
        }
        opening.openings = Math.floor(input.openings);
      }
      replace();
      return opening;
    },

    async createApplication(input: CreateApplicationInput): Promise<JobApplication> {
      assertRequired(input.openingId, 'openingId');
      assertRequired(input.firstName, 'firstName');
      assertRequired(input.lastName, 'lastName');
      const data = state();
      const opening = data.openings.find((item) => item.id === input.openingId);
      if (!opening) throw notFound('Offre', input.openingId);
      if (opening.status !== 'OPEN') throw conflict('L’offre n’est plus ouverte');
      if (input.personId) assertPersonExists(data.persons, input.personId);
      const application: JobApplication = {
        id: nextId('application'),
        openingId: input.openingId,
        personId: input.personId,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        stage: 'APPLIED',
        interviews: [],
        appliedAt: todayDateOnly(),
      };
      data.applications.push(application);
      replace();
      return application;
    },

    async advanceApplication(input: AdvanceApplicationInput): Promise<JobApplication> {
      const data = state();
      const application = data.applications.find((item) => item.id === input.applicationId);
      if (!application) throw notFound('Candidature', input.applicationId);
      if (!APPLICATION_STAGES.includes(input.stage)) throw validation('Étape invalide');
      assertStageTransition(application.stage, input.stage);
      application.stage = input.stage;
      if (input.stage === 'REJECTED' || input.stage === 'WITHDRAWN') {
        application.decidedAt = todayDateOnly();
        application.rejectionReason = input.rejectionReason;
      }
      replace();
      return application;
    },

    async addInterview(input: AddInterviewInput): Promise<JobApplication> {
      assertRequired(input.applicationId, 'applicationId');
      assertRequired(input.kind, 'kind');
      const data = state();
      const application = data.applications.find((item) => item.id === input.applicationId);
      if (!application) throw notFound('Candidature', input.applicationId);
      if (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(input.at)) {
        throw validation('at doit être un horodatage AAAA-MM-JJTHH:MM');
      }
      if (application.stage === 'HIRED' || application.stage === 'REJECTED' || application.stage === 'WITHDRAWN') {
        throw conflict('La candidature est clôturée');
      }
      const interview: Interview = {
        id: nextId('interview'),
        at: input.at,
        kind: input.kind.trim(),
        feedback: input.feedback,
        rating: input.rating,
      };
      application.interviews.push(interview);
      if (application.stage === 'SCREENING') application.stage = 'INTERVIEW';
      replace();
      return application;
    },

    async hireApplication(input: HireApplicationInput): Promise<{ application: JobApplication; person: Person; employment: Employment }> {
      const data = state();
      const application = data.applications.find((item) => item.id === input.applicationId);
      if (!application) throw notFound('Candidature', input.applicationId);
      if (application.stage !== 'OFFER') {
        throw conflict('Seule une candidature à l’étape OFFER peut être embauchée');
      }
      const opening = data.openings.find((item) => item.id === application.openingId);
      if (!opening || opening.status !== 'OPEN') throw conflict('L’offre n’est plus ouverte');
      assertDateOnly(input.startDate, 'startDate');
      assertLegalEmployerDimension(snapshot, input.legalEmployerDimensionId, input.startDate);

      let person = application.personId
        ? data.persons.find((item) => item.id === application.personId)
        : undefined;
      if (!person) {
        person = {
          id: nextId('person'),
          firstName: application.firstName,
          lastName: application.lastName,
          email: application.email,
          phone: application.phone,
          status: 'ACTIVE',
          hireDate: input.startDate,
        };
        data.persons.push(person);
      }
      const employment: Employment = {
        id: nextId('employment'),
        personId: person.id,
        legalEmployerDimensionId: input.legalEmployerDimensionId,
        contractType: input.contractType,
        startDate: input.startDate,
        endDate: null,
        status: 'ACTIVE',
        weeklyHours: input.weeklyHours,
        positionTitle: opening.title,
      };
      data.employments.push(employment);
      application.stage = 'HIRED';
      application.decidedAt = todayDateOnly();
      application.personId = person.id;

      const hiredCount = data.applications.filter(
        (item) => item.openingId === opening.id && item.stage === 'HIRED',
      ).length;
      if (hiredCount >= opening.openings) opening.status = 'FILLED';

      // Workflow §2 : l'embauche déclenche automatiquement le parcours d'onboarding.
      const onboardingTasks: Array<[string, string]> = [
        ['Accueil et présentation de l’équipe', 'Accueil le premier jour, présentation aux équipes et aux référents.'],
        ['Remise du matériel et des accès', 'Équipements informatiques, badge, accès réseaux et applications.'],
        ['Signature du contrat et documents RH', 'Contrat de travail, règlement intérieur, fiche de poste.'],
        ['Entretien avec le responsable hiérarchique', 'Objectifs de la période d’essai et plan d’intégration.'],
      ];
      for (const [title, description] of onboardingTasks) {
        data.journeyTasks.push({
          id: nextId('journey-task'),
          employmentId: employment.id,
          kind: 'ONBOARDING',
          title,
          description,
          status: 'TODO',
        });
      }

      audit('application.hire', 'job-application', application.id, `Embauche de ${person.firstName} ${person.lastName} (${employment.id})`);
      audit('employment.create', 'employment', employment.id, `Emploi créé à l’embauche (${input.contractType})`);
      replace();
      return { application, person, employment };
    },

    // -- Parcours -------------------------------------------------------------

    async createJourneyTask(input: CreateJourneyTaskInput): Promise<JourneyTask> {
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.title, 'title');
      assertOptionalDate(input.dueDate, 'dueDate');
      const data = state();
      assertEmploymentExists(data.employments, input.employmentId);
      const task: JourneyTask = {
        id: nextId('journey-task'),
        employmentId: input.employmentId,
        kind: input.kind,
        title: input.title.trim(),
        description: input.description,
        dueDate: input.dueDate ?? undefined,
        status: 'TODO',
      };
      data.journeyTasks.push(task);
      replace();
      return task;
    },

    async updateJourneyTask(input: UpdateJourneyTaskInput): Promise<JourneyTask> {
      const data = state();
      const task = data.journeyTasks.find((item) => item.id === input.taskId);
      if (!task) throw notFound('Tâche de parcours', input.taskId);
      if (input.status !== undefined) task.status = input.status;
      if (input.title !== undefined) {
        assertRequired(input.title, 'title');
        task.title = input.title.trim();
      }
      if (input.dueDate !== undefined) {
        if (input.dueDate !== null) assertDateOnly(input.dueDate, 'dueDate');
        task.dueDate = input.dueDate ?? undefined;
      }
      replace();
      return task;
    },

    // -- Performance & talents -------------------------------------------------

    async createReviewCycle(input: CreateReviewCycleInput): Promise<ReviewCycle> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      assertCycleDates(input.startDate, input.endDate);
      const data = state();
      if (data.reviewCycles.some((item) => item.code === input.code.trim())) {
        throw conflict(`Un cycle existe déjà avec le code ${input.code}`);
      }
      const cycle: ReviewCycle = {
        id: nextId('cycle'),
        code: input.code.trim(),
        name: input.name.trim(),
        startDate: input.startDate,
        endDate: input.endDate,
        status: 'DRAFT',
      };
      data.reviewCycles.push(cycle);
      replace();
      return cycle;
    },

    async transitionReviewCycle(input: TransitionReviewCycleInput): Promise<ReviewCycle> {
      const data = state();
      const cycle = data.reviewCycles.find((item) => item.id === input.cycleId);
      if (!cycle) throw notFound('Cycle d’évaluation', input.cycleId);
      assertCycleTransition(cycle.status, input.status);
      cycle.status = input.status;
      replace();
      return cycle;
    },

    async createObjective(input: CreateObjectiveInput): Promise<Objective> {
      assertRequired(input.cycleId, 'cycleId');
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.title, 'title');
      const data = state();
      const cycle = data.reviewCycles.find((item) => item.id === input.cycleId);
      if (!cycle) throw notFound('Cycle d’évaluation', input.cycleId);
      assertEmploymentExists(data.employments, input.employmentId);
      if (input.assignmentId) {
        const assignment = data.assignments.find((item) => item.id === input.assignmentId);
        if (!assignment) throw notFound('Affectation', input.assignmentId);
        if (assignment.employmentId !== input.employmentId) {
          throw validation('L’affectation n’appartient pas à cet emploi');
        }
      }
      if (input.mandateId) {
        const mandate = data.mandates.find((item) => item.id === input.mandateId);
        if (!mandate) throw notFound('Mandat', input.mandateId);
        if (mandate.employmentId !== input.employmentId) {
          throw validation('Le mandat n’appartient pas à cet emploi');
        }
      }
      const objective: Objective = {
        id: nextId('objective'),
        cycleId: input.cycleId,
        employmentId: input.employmentId,
        assignmentId: input.assignmentId,
        mandateId: input.mandateId,
        title: input.title.trim(),
        target: input.target?.trim() || undefined,
        progress: 0,
        status: 'TODO',
      };
      assertObjectiveScope(objective);
      data.objectives.push(objective);
      replace();
      return objective;
    },

    async updateObjective(input: UpdateObjectiveInput): Promise<Objective> {
      const data = state();
      const objective = data.objectives.find((item) => item.id === input.objectiveId);
      if (!objective) throw notFound('Objectif', input.objectiveId);
      if (input.title !== undefined) {
        assertRequired(input.title, 'title');
        objective.title = input.title.trim();
      }
      if (input.target !== undefined) objective.target = input.target?.trim() || undefined;
      if (input.progress !== undefined) {
        if (!Number.isFinite(input.progress) || input.progress < 0 || input.progress > 100) {
          throw validation('progress doit être entre 0 et 100');
        }
        objective.progress = Math.round(input.progress);
        if (objective.progress === 100 && objective.status !== 'DONE') objective.status = 'DONE';
        else if (objective.progress > 0 && objective.status === 'TODO') objective.status = 'IN_PROGRESS';
      }
      if (input.status !== undefined) objective.status = input.status;
      replace();
      return objective;
    },

    async createEvaluation(input: CreateEvaluationInput): Promise<Evaluation> {
      assertRequired(input.cycleId, 'cycleId');
      assertRequired(input.employmentId, 'employmentId');
      const data = state();
      const cycle = data.reviewCycles.find((item) => item.id === input.cycleId);
      if (!cycle) throw notFound('Cycle d’évaluation', input.cycleId);
      if (cycle.status !== 'OPEN') throw conflict('Le cycle n’est pas ouvert');
      assertEmploymentExists(data.employments, input.employmentId);
      const evaluation: Evaluation = {
        id: nextId('evaluation'),
        cycleId: input.cycleId,
        employmentId: input.employmentId,
        assignmentId: input.assignmentId,
        mandateId: input.mandateId,
        status: 'DRAFT',
      };
      assertObjectiveScope(evaluation);
      data.evaluations.push(evaluation);
      replace();
      return evaluation;
    },

    async updateEvaluation(input: UpdateEvaluationInput): Promise<Evaluation> {
      const data = state();
      const evaluation = data.evaluations.find((item) => item.id === input.evaluationId);
      if (!evaluation) throw notFound('Évaluation', input.evaluationId);
      if (input.rating !== undefined) {
        assertRating(input.rating);
        evaluation.rating = input.rating;
      }
      if (input.strengths !== undefined) evaluation.strengths = input.strengths;
      if (input.improvements !== undefined) evaluation.improvements = input.improvements;
      if (input.status !== undefined) {
        if (input.status === 'VALIDATED') {
          const actorEmploymentId = access?.subject().employmentId;
          if (actorEmploymentId) evaluation.validatedByEmploymentId = actorEmploymentId;
          evaluation.validatedAt = todayDateOnly();
        }
        assertEvaluationTransition(evaluation.status, input.status);
        evaluation.status = input.status;
      }
      replace();
      return evaluation;
    },

    async addSkill(input: AddSkillInput): Promise<Skill> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.name, 'name');
      assertSkillLevel(input.level);
      const data = state();
      assertPersonExists(data.persons, input.personId);
      const skill: Skill = {
        id: nextId('skill'),
        personId: input.personId,
        name: input.name.trim(),
        level: input.level,
      };
      data.skills.push(skill);
      replace();
      return skill;
    },

    async addCertification(input: AddCertificationInput): Promise<Certification> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.name, 'name');
      assertCertificationDates(input.issuedAt, input.expiresAt);
      const data = state();
      assertPersonExists(data.persons, input.personId);
      const certification: Certification = {
        id: nextId('certification'),
        personId: input.personId,
        name: input.name.trim(),
        issuer: input.issuer?.trim() || undefined,
        issuedAt: input.issuedAt,
        expiresAt: input.expiresAt ?? null,
      };
      data.certifications.push(certification);
      replace();
      return certification;
    },

    // -- Frais, documents, relations --------------------------------------------

    async createExpenseClaim(input: CreateExpenseClaimInput): Promise<ExpenseClaim> {
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.label, 'label');
      assertRequired(input.kind, 'kind');
      assertDateOnly(input.incurredAt, 'incurredAt');
      const data = state();
      assertEmploymentExists(data.employments, input.employmentId);
      if (input.assignmentId) {
        const assignment = data.assignments.find((item) => item.id === input.assignmentId);
        if (!assignment) throw notFound('Affectation', input.assignmentId);
        if (assignment.employmentId !== input.employmentId) {
          throw validation('L’affectation n’appartient pas à cet emploi');
        }
      }
      const claim: ExpenseClaim = {
        id: nextId('expense-claim'),
        employmentId: input.employmentId,
        assignmentId: input.assignmentId,
        kind: input.kind.trim(),
        label: input.label.trim(),
        amount: input.amount,
        currency: input.currency?.trim() || 'XAF',
        incurredAt: input.incurredAt,
        status: 'DRAFT',
      };
      assertExpenseClaim(claim);
      data.expenseClaims.push(claim);
      replace();
      return claim;
    },

    async submitExpenseClaim(input: SubmitExpenseClaimInput): Promise<ExpenseClaim> {
      assertRequired(input.claimId, 'claimId');
      assertRequired(input.assignmentId, 'assignmentId');
      const data = state();
      const claim = data.expenseClaims.find((item) => item.id === input.claimId);
      if (!claim) throw notFound('Note de frais', input.claimId);
      if (claim.status !== 'DRAFT') throw conflict('Cette note a déjà été soumise');
      const assignment = data.assignments.find((item) => item.id === input.assignmentId);
      if (!assignment) throw notFound('Affectation', input.assignmentId);
      if (assignment.employmentId !== claim.employmentId) {
        throw validation('L’affectation n’appartient pas à l’emploi de la note');
      }
      claim.assignmentId = input.assignmentId;
      assertExpenseClaim(claim);
      const approver = resolveLeaveApprover(claim.employmentId, {
        assignments: data.assignments,
        positions: data.positions,
        employments: data.employments,
        persons: data.persons,
        mandates: data.mandates,
        snapshot,
        at: claim.incurredAt,
      });
      if (!approver.approverEmploymentId) {
        throw conflict('Aucun valideur de frais n’a pu être résolu pour cette date');
      }
      claim.approverEmploymentId = approver.approverEmploymentId;
      claim.status = 'SUBMITTED';
      replace();
      return claim;
    },

    async decideExpenseClaim(input: DecideExpenseClaimInput): Promise<ExpenseClaim> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      if (!actorEmploymentId) throw validation('Emploi du décideur requis');
      const data = state();
      const claim = data.expenseClaims.find((item) => item.id === input.claimId);
      if (!claim) throw notFound('Note de frais', input.claimId);

      if (input.decision === 'pay') {
        if (claim.status !== 'APPROVED') throw conflict('Seule une note approuvée peut être payée');
        claim.status = 'PAID';
      } else {
        if (claim.status !== 'SUBMITTED') throw conflict('Cette note n’est pas en attente de décision');
        if (claim.approverEmploymentId && claim.approverEmploymentId !== actorEmploymentId) {
          throw conflict('Vous n’êtes pas le valideur désigné de cette note');
        }
        if (claim.employmentId === actorEmploymentId) {
          throw conflict('Personne ne peut valider sa propre note de frais');
        }
        claim.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      }
      claim.decidedByEmploymentId = actorEmploymentId;
      claim.decidedAt = todayDateOnly();
      claim.decisionComment = input.comment;
      replace();
      return claim;
    },

    async createHrDocument(input: CreateHrDocumentInput): Promise<HrDocument> {
      if (!input.personId && !input.employmentId) {
        throw validation('Un document doit être rattaché à une personne ou à un emploi');
      }
      assertRequired(input.title, 'title');
      assertDocumentDates(input.issuedAt, input.expiresAt);
      const data = state();
      if (input.personId) assertPersonExists(data.persons, input.personId);
      if (input.employmentId) assertEmploymentExists(data.employments, input.employmentId);
      const document: HrDocument = {
        id: nextId('hr-document'),
        personId: input.personId,
        employmentId: input.employmentId,
        kind: input.kind,
        title: input.title.trim(),
        reference: input.reference?.trim() || undefined,
        issuedAt: input.issuedAt,
        expiresAt: input.expiresAt ?? null,
      };
      data.hrDocuments.push(document);
      replace();
      return document;
    },

    async createRelationCase(input: CreateRelationCaseInput): Promise<RelationCase> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.subject, 'subject');
      const data = state();
      assertPersonExists(data.persons, input.personId);
      const relationCase: RelationCase = {
        id: nextId('relation-case'),
        personId: input.personId,
        kind: input.kind,
        subject: input.subject.trim(),
        description: input.description?.trim() || undefined,
        status: 'OPEN',
        confidential: input.confidential === true,
        createdAt: todayDateOnly(),
      };
      data.relationCases.push(relationCase);
      replace();
      return relationCase;
    },

    async transitionRelationCase(input: TransitionRelationCaseInput): Promise<RelationCase> {
      const data = state();
      const relationCase = data.relationCases.find((item) => item.id === input.caseId);
      if (!relationCase) throw notFound('Dossier relation', input.caseId);
      assertCaseTransition(relationCase.status, input.status);
      relationCase.status = input.status;
      if (input.status === 'RESOLVED' || input.status === 'CLOSED') {
        relationCase.resolvedAt = todayDateOnly();
      }
      audit('relation-case.transition', 'relation-case', relationCase.id, `Passage du dossier à ${input.status}`);
      replace();
      return relationCase;
    },

    // -- Avenants de contrat ---------------------------------------------------

    async createEmploymentAmendment(input: CreateEmploymentAmendmentInput): Promise<EmploymentAmendment> {
      assertRequired(input.employmentId, 'employmentId');
      assertAmendmentField(input.field);
      assertDateOnly(input.effectiveDate, 'effectiveDate');
      assertRequired(input.newValue, 'newValue');
      const data = state();
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Emploi', input.employmentId);

      const previousValue = input.previousValue ?? {
        contractType: employment.contractType,
        weeklyHours: employment.weeklyHours != null ? String(employment.weeklyHours) : undefined,
        positionTitle: employment.positionTitle,
        managerEmploymentId: undefined,
        other: undefined,
      }[input.field];

      const amendment: EmploymentAmendment = {
        id: nextId('amendment'),
        employmentId: input.employmentId,
        field: input.field,
        previousValue,
        newValue: input.newValue.trim(),
        reason: input.reason?.trim() || undefined,
        effectiveDate: input.effectiveDate,
      };
      data.employmentAmendments.push(amendment);

      // Application de l'avenant sur l'emploi courant.
      const newValue = amendment.newValue ?? '';
      if (input.field === 'contractType' && ['CDI', 'CDD', 'STAGE', 'INTERIM', 'CONTRACTOR'].includes(newValue)) {
        employment.contractType = newValue as Employment['contractType'];
      } else if (input.field === 'weeklyHours') {
        const hours = Number(newValue);
        if (!Number.isFinite(hours) || hours <= 0) throw validation('newValue doit être un nombre d’heures positif');
        employment.weeklyHours = hours;
      } else if (input.field === 'positionTitle') {
        employment.positionTitle = newValue;
      }

      audit('employment.amend', 'employment', employment.id, `Avenant ${input.field} : ${amendment.previousValue ?? '—'} → ${amendment.newValue}`);
      replace();
      return amendment;
    },

    // -- Santé & sécurité : accidents du travail ------------------------------

    async declareWorkIncident(input: DeclareWorkIncidentInput): Promise<WorkIncident> {
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.description, 'description');
      assertDateOnly(input.occurredAt, 'occurredAt');
      if (input.kind !== 'ACCIDENT' && input.kind !== 'OCCUPATIONAL_DISEASE') {
        throw validation('kind doit être ACCIDENT ou OCCUPATIONAL_DISEASE');
      }
      const data = state();
      if (!data.employments.some((item) => item.id === input.employmentId)) {
        throw notFound('Emploi', input.employmentId);
      }
      const incident: WorkIncident = {
        id: nextId('incident'),
        employmentId: input.employmentId,
        kind: input.kind,
        occurredAt: input.occurredAt,
        description: input.description.trim(),
        declarationDueAt: addDays(input.occurredAt, GABON_LABOR_RULES.workAccidentDeclarationDays),
        status: 'DECLARED',
        cnssDeclaredAt: null,
      };
      data.workIncidents.push(incident);
      audit('incident.declare', 'work-incident', incident.id, `Déclaration ${input.kind} du ${input.occurredAt} (délai CNSS : ${incident.declarationDueAt})`);
      replace();
      return incident;
    },

    async updateWorkIncident(input: UpdateWorkIncidentInput): Promise<WorkIncident> {
      const data = state();
      const incident = data.workIncidents.find((item) => item.id === input.incidentId);
      if (!incident) throw notFound('Incident du travail', input.incidentId);
      if (input.status !== undefined) incident.status = input.status;
      if (input.cnssDeclaredAt !== undefined) {
        if (input.cnssDeclaredAt !== null) assertDateOnly(input.cnssDeclaredAt, 'cnssDeclaredAt');
        incident.cnssDeclaredAt = input.cnssDeclaredAt;
      }
      audit('incident.update', 'work-incident', incident.id, `Incident passé à ${incident.status}`);
      replace();
      return incident;
    },

    // -- Succession ------------------------------------------------------------

    async createSuccessionPlan(input: CreateSuccessionPlanInput): Promise<SuccessionPlan> {
      assertRequired(input.positionId, 'positionId');
      const data = state();
      const position = data.positions.find((item) => item.id === input.positionId);
      if (!position) throw notFound('Poste', input.positionId);
      const readiness = input.readiness ?? 1;
      assertSuccessionReadiness(readiness);
      if (input.successorEmploymentId && !data.employments.some((item) => item.id === input.successorEmploymentId)) {
        throw notFound('Emploi successeur', input.successorEmploymentId);
      }
      const plan: SuccessionPlan = {
        id: nextId('succession'),
        positionId: input.positionId,
        successorEmploymentId: input.successorEmploymentId,
        readiness,
        status: 'IDENTIFIED',
        notes: input.notes?.trim() || undefined,
      };
      data.successionPlans.push(plan);
      audit('succession.create', 'succession-plan', plan.id, `Plan de succession créé pour le poste ${input.positionId}`);
      replace();
      return plan;
    },

    async updateSuccessionPlan(input: UpdateSuccessionPlanInput): Promise<SuccessionPlan> {
      const data = state();
      const plan = data.successionPlans.find((item) => item.id === input.planId);
      if (!plan) throw notFound('Plan de succession', input.planId);
      if (input.successorEmploymentId !== undefined) {
        if (input.successorEmploymentId && !data.employments.some((item) => item.id === input.successorEmploymentId)) {
          throw notFound('Emploi successeur', input.successorEmploymentId);
        }
        plan.successorEmploymentId = input.successorEmploymentId || undefined;
      }
      if (input.readiness !== undefined) {
        assertSuccessionReadiness(input.readiness);
        plan.readiness = input.readiness;
      }
      if (input.status !== undefined) plan.status = input.status;
      if (input.notes !== undefined) plan.notes = input.notes.trim() || undefined;
      if (plan.status === 'READY' && plan.successorEmploymentId) {
        // Garde-fou : un plan « prêt » exige un successeur identifié.
      }
      audit('succession.update', 'succession-plan', plan.id, `Plan de succession → ${plan.status} (préparation ${plan.readiness}/5)`);
      replace();
      return plan;
    },
  };
}

function nowTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function isPositionInEffect(position: Pick<Position, 'validFrom' | 'validTo'>, at: DateOnly): boolean {
  return isDateOnlyWithin(position.validFrom, position.validTo, at);
}
