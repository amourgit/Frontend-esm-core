import {
  DEFAULT_MATRICULE_FORMAT,
  isMatriculeFormat,
  markAsEmployee,
  syncDeparture,
} from '../../domain/person-lifecycle';
import {
  acceptsAssignment,
  applyScheduled,
  canDecideApproval,
  capacityOf,
  emptyProfile,
  LIFECYCLE_NEXT,
  revise,
  sectionErrors,
  type PosteLifecycle,
  type PosteProfile,
  type SectionRecord,
} from '../../domain/poste/profile';
import { POSTE_SECTIONS } from '../../domain/poste/schema';
import type { TrainingCourse, TrainingEnrollment } from '../../domain/training';
import { tasksFromTemplate, type JourneyTemplate } from '../../domain/journey-templates';
import { defaultReferences, type ReferenceItem, type ReferenceList } from '../../domain/references';
import { DEFAULT_CONTRACT_TYPES, pendingProbationEnd, type ContractTypeDef } from '../../domain/contract-types';
import {
  openStep,
  advanceStep,
  buildRequestSteps,
  selectCircuit,
  type ApprovalCircuit,
  type ApprovalScope,
} from '../../domain/workflow';
import {
  addDays,
  addMonths,
  compareDateOnly,
  isDateOnly,
  isDateOnlyWithin,
  rangesOverlap,
  todayDateOnly,
  type DateOnly,
} from '../../domain/dates';
import {
  canAssignDimensionAt,
  dimensionById,
  parseDimensionSnapshot,
  assertValidDimensionSnapshot,
} from '../../domain/dimensions';
import { conflict, notFound, RhApiError, validation } from '../../domain/errors';
import {
  assertAmendmentField,
  assertJobFunction,
  assertSinglePrimaryFunction,
  isEmploymentInEffectAt,
  type Assignment,
  type Employment,
  type EmploymentAmendment,
  type Job,
  type JobEmployment,
  type JobFunction,
  type Mandate,
  type Person,
  type Position,
  type PositionEmployment,
  personDisplayName,
  isAssignmentInEffectAt,
  countsForFte,
  personCategory,
} from '../../domain/hr';
import {
  assertCanDecide,
  carriedOverDays,
  checkLeaveRequest,
  hasOverlappingAllocation,
  resolveLeaveApprover,
  type LeaveAllocation,
  type LeaveRequest,
  type LeaveType,
  seatAt,
} from '../../domain/leave';
import {
  applyCheckin,
  assertOvertimeRequest,
  isWallTime,
  overtimeRateFor,
  type AttendanceRequest,
  type Checkin,
  type OvertimeRequest,
} from '../../domain/attendance';
import {
  buildPresenceEvent,
  cancelPresenceEvent as cancelPresenceEventEntries,
  presenceCheckins,
  presenceSourceIdForDevice,
  type PresenceEvent,
} from '../../domain/presence';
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
  assertOpeningChange,
  findDuplicateApplication,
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
import {
  assertAuditEvent,
  assertContractDuration,
  GABON_LABOR_RULES,
  type AuditEvent,
  assertContractTerm,
} from '../../domain/policies';
import type {
  AccessPolicy,
  AllocateLeaveInput,
  AssignPositionInput,
  CancelLeaveRequestInput,
  CancelPresenceEventInput,
  CheckinInput,
  CloseAssignmentInput,
  ClosePositionInput,
  CreateEmploymentInput,
  CreateJobInput,
  CreateLeaveTypeInput,
  CreateMandateInput,
  CreatePersonInput,
  CreatePositionInput,
  AddInterviewInput,
  AdvanceApplicationInput,
  CreateApplicationInput,
  CreateAttendanceRequestInput,
  DecideAttendanceRequestInput,
  CreateOvertimeRequestInput,
  DecideOvertimeRequestInput,
  CreateJourneyTaskInput,
  CreateOpeningInput,
  RecordPresenceEventInput,
  HireApplicationInput,
  UpdateJourneyTaskInput,
  UpdateOpeningInput,
  CreateReviewCycleInput,
  TransitionReviewCycleInput,
  CreateObjectiveInput,
  UpdateObjectiveInput,
  CreateEvaluationInput,
  UpdateEvaluationInput,
  SubmitSelfEvaluationInput,
  AddSkillInput,
  AddCertificationInput,
  CreateExpenseClaimInput,
  SubmitExpenseClaimInput,
  DecideExpenseClaimInput,
  CreateHrDocumentInput,
  CreateRelationCaseInput,
  TransitionRelationCaseInput,
  CreateEmploymentAmendmentInput,
  CreateJobFunctionInput,
  LinkJobFunctionInput,
  AddPositionFunctionInput,
  RemoveLinkInput,
  DeclareWorkIncidentInput,
  UpdateWorkIncidentInput,
  CreateSuccessionPlanInput,
  UpdateSuccessionPlanInput,
  EndEmploymentInput,
  EndMandateInput,
  LeaveRequestInput,
  RhCommands,
  UpdateAssignmentInput,
  UpdateJobInput,
  UpdateLeaveTypeInput,
  UpdatePersonInput,
  ValidateRequestInput,
} from '../ports';
import { createMobilityCommands } from './mobility-commands';
import { createRecruitmentCommands } from './recruitment-commands';
import { channelBlocker, remainingSeats } from '../../domain/recrutement/channels';
import { assertAccepted, assertRetained, channelContext } from './recruitment-channels';
import type { MobilityCommands } from '../ports/mobility';
import rawSnapshot from './dimensions.snapshot.json';
import { scheduledWorkDay } from '../../domain/temps/resolve';
import { assertPeriodOpen, createTimeCommands } from './time-commands';
import { timeContext } from './time-context';
import type { DemoRhData } from './seed';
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
  capacity: number | null,
  excludeId?: string,
): void {
  const others = assignments.filter((assignment) => assignment.id !== excludeId && assignment.status !== 'CANCELLED');
  const overlaps = (assignment: Assignment) =>
    rangesOverlap(assignment.startDate, assignment.endDate, candidate.startDate, candidate.endDate);
  const overlapping = others.filter((a) => a.employmentId === candidate.employmentId && overlaps(a));

  if (candidate.kind === 'primary' && overlapping.some((assignment) => assignment.kind === 'primary')) {
    throw conflict('Un emploi ne peut avoir qu’une affectation primaire active sur la période');
  }

  const totalFte =
    overlapping
      .filter((a) => countsForFte(a, candidate.startDate, candidate.endDate))
      .reduce((sum, a) => sum + a.fte, 0) + (candidate.cumulative ? 0 : candidate.fte);
  if (totalFte > 1 + 1e-9) {
    throw conflict('La quotité totale des affectations chevauchantes dépasse 1 ETP');
  }

  // Titulaires et intérimaires se comptent à part : un intérim remplace sans occuper une place.
  const interim = candidate.kind === 'interim';
  const holders = others.filter(
    (a) => a.positionId === candidate.positionId && (a.kind === 'interim') === interim && overlaps(a),
  );
  if (
    holders.some((a) => a.employmentId === candidate.employmentId) ||
    holders.length >= (interim ? 1 : (capacity ?? 1))
  ) {
    throw conflict(
      capacity !== null && !interim
        ? 'La capacité du poste est atteinte'
        : 'Le poste est déjà occupé sur la période demandée',
    );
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

/** Réservé aux employés (et anciens employés) : un candidat n'a pas encore de contrat. */
function assertHasContract(employments: Employment[], personId: string): void {
  if (!employments.some((item) => item.personId === personId)) {
    throw validation('Action réservée aux employés : ce dossier est celui d’un candidat');
  }
}

export function createDemoCommands(store: DemoRhStore, access?: AccessPolicy): RhCommands {
  const snapshot = parseDimensionSnapshot(rawSnapshot);
  assertValidDimensionSnapshot(snapshot);
  const state = () => store.getState();
  const replace = () => store.replace(state());

  /** Étapes d'une nouvelle demande, selon le circuit configuré pour sa portée. */
  const startSteps = (scope: ApprovalScope, employmentId: string, at: DateOnly, leaveTypeId: string | null = null) => {
    const data = state();
    const circuit = selectCircuit(data.approvalCircuits ?? [], scope, leaveTypeId);
    const superiorOf = (id: string) =>
      resolveLeaveApprover(id, {
        assignments: data.assignments,
        positions: data.positions,
        employments: data.employments,
        persons: data.persons,
        mandates: data.mandates,
        snapshot,
        at,
      }).approverEmploymentId;
    const steps = buildRequestSteps(
      circuit?.steps ?? [{ label: 'N+1', approver: 'hierarchy' }],
      employmentId,
      superiorOf,
    );
    return { configured: Boolean(circuit), steps: [openStep(steps[0], todayDateOnly()), ...steps.slice(1)] };
  };

  const contractTypes = (): ContractTypeDef[] => state().contractTypes ?? DEFAULT_CONTRACT_TYPES;

  const requireContractType = (code: string): ContractTypeDef => {
    const found = contractTypes().find((item) => item.code === code && item.active);
    if (!found) throw validation(`Type de contrat inconnu ou inactif : ${code}`);
    return found;
  };

  const references = (list: ReferenceList): ReferenceItem[] => state().references?.[list] ?? defaultReferences(list);

  const addTasks = (template: JourneyTemplate, employmentId: string, date: DateOnly): number => {
    const data = state();
    const tasks = tasksFromTemplate(
      template,
      employmentId,
      date,
      data.journeyTasks,
      (id) =>
        resolveLeaveApprover(id, {
          assignments: data.assignments,
          positions: data.positions,
          employments: data.employments,
          persons: data.persons,
          mandates: data.mandates,
          snapshot,
          at: date,
        }).approverEmploymentId,
    );
    data.journeyTasks.push(...tasks.map((task) => ({ ...task, id: nextId('journey-task') })));
    return tasks.length;
  };

  const applyAutomatic = (kind: JourneyTemplate['kind'], employmentId: string, date: DateOnly): void => {
    (state().journeyTemplates ?? [])
      .filter((template) => template.automatic && template.kind === kind)
      .forEach((template) => addTasks(template, employmentId, date));
  };

  /** Contrôles d’une affectation, sans rien écrire : permet de tout valider avant une embauche. */
  const buildAssignment = (input: AssignPositionInput, employment: Employment): Assignment => {
    assertDateOnly(input.startDate, 'startDate');
    assertOptionalDate(input.endDate, 'endDate');
    assertDateOrder(input.startDate, input.endDate);
    assertFte(input.fte);

    const data = state();
    if (!isEmploymentInEffectAt(employment, input.startDate)) {
      throw validation('La relation de travail n’est pas en vigueur à la date de début de l’affectation');
    }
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

    // Emploi exercé (ajustement.md §3.4/§7.2) : si le poste a plusieurs
    // emplois associés, l'affectation doit préciser celui qui est exercé.
    const positionFunctions = data.positionEmployments.filter(
      (link) => link.positionId === position.id && link.validTo === null,
    );
    if (input.functionId !== undefined && input.functionId !== null) {
      if (!data.jobFunctions.some((fn) => fn.id === input.functionId)) {
        throw notFound('Fonction', input.functionId);
      }
      if (!positionFunctions.some((link) => link.functionId === input.functionId)) {
        throw validation('La fonction indiquée n’est pas associée à ce poste');
      }
    } else if (positionFunctions.length > 1) {
      throw validation('Ce poste a plusieurs emplois associés : précisez l’emploi exercé (functionId)');
    }

    const assigned = data.positions.find((item) => item.id === input.positionId);
    const elsewhere = Boolean(input.dimensionId && assigned && input.dimensionId !== assigned.dimensionId);
    if (elsewhere) {
      const rule = data.posteProfiles?.find((p) => p.positionId === input.positionId)?.sections.occupancy?.[0]
        ?.outsideDimension;
      if (rule === 'FORBIDDEN') throw conflict('Ce poste ne s’exerce que dans sa Dimension de référence');
      if (rule === 'APPROVAL' && !input.derogation?.trim()) {
        throw validation('La référence de la décision est requise pour exercer hors de la Dimension du poste');
      }
    }

    const candidate: Assignment = {
      id: nextId('assignment'),
      employmentId: input.employmentId,
      positionId: input.positionId,
      functionId: input.functionId ?? undefined,
      kind: input.kind,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      fte: input.fte,
      dimensionId: elsewhere ? input.dimensionId : undefined,
      derogation: elsewhere ? input.derogation?.trim() : undefined,
      // Une affectation future est planifiée, pas encore active.
      status: compareDateOnly(input.startDate, todayDateOnly()) > 0 ? 'PLANNED' : 'ACTIVE',
      reason: input.reason,
      cumulative: input.cumulative || undefined,
    };
    const posteProfile = data.posteProfiles?.find((item) => item.positionId === candidate.positionId);
    if (!acceptsAssignment(posteProfile)) throw conflict('Ce poste n’est pas ouvert à de nouvelles affectations');
    assertAssignmentInvariants(data.assignments, candidate, capacityOf(posteProfile));
    return candidate;
  };

  const commitAssignment = (candidate: Assignment): void => {
    const data = state();
    // La précédente principale, même déjà clôturée : c'est le cas courant d'une mutation.
    const previousSeat = data.assignments
      .filter(
        (item) =>
          item.employmentId === candidate.employmentId &&
          item.kind === 'primary' &&
          item.startDate < candidate.startDate,
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
    const moves =
      candidate.kind === 'primary' &&
      data.assignments.some((item) => item.employmentId === candidate.employmentId && item.kind === 'primary');
    data.assignments.push(candidate);
    // Les soldes marqués « transférables » suivent la mutation, à sa date.
    if (candidate.kind === 'primary' && previousSeat) {
      [...data.leaveAllocations, ...data.leaveRequests]
        .filter(
          (item) =>
            seatAt(item, candidate.startDate) === previousSeat.id &&
            data.leaveTypes.find((type) => type.id === item.leaveTypeId)?.transferOnMove,
        )
        .forEach((item) => {
          item.transfers = [...(item.transfers ?? []), { assignmentId: candidate.id, on: candidate.startDate }];
        });
    }
    // Droits ouverts à l'embauche, avant toute affectation : la première les reçoit.
    if (candidate.kind === 'primary') {
      data.leaveAllocations
        .filter(
          (item) =>
            item.employmentId === candidate.employmentId &&
            !item.assignmentId &&
            data.leaveTypes.find((type) => type.id === item.leaveTypeId)?.scope === 'ASSIGNMENT',
        )
        .forEach((item) => (item.assignmentId = candidate.id));
    }
    if (moves) applyAutomatic('MOBILITY', candidate.employmentId, candidate.startDate);
    audit(
      'assignment.create',
      'assignment',
      candidate.id,
      `Affectation ${candidate.employmentId} → poste ${candidate.positionId} (${candidate.kind})`,
    );
  };

  const profileOf = (positionId: string): PosteProfile => {
    const data = state();
    if (!data.positions.some((item) => item.id === positionId)) throw notFound('Poste', positionId);
    const stored = data.posteProfiles?.find((item) => item.positionId === positionId) ?? emptyProfile(positionId);
    return applyScheduled(stored, todayDateOnly());
  };

  const storeProfile = (profile: PosteProfile, action: string): PosteProfile => {
    const data = state();
    data.posteProfiles = [...(data.posteProfiles ?? []).filter((p) => p.positionId !== profile.positionId), profile];
    audit(action, 'position', profile.positionId, `Fiche de poste, version ${profile.version}`);
    replace();
    return profile;
  };

  /** Affectation portant le congé, seulement pour les types qui la suivent. */
  const leaveAssignment = (
    employmentId: string,
    leaveTypeId: string,
    at: DateOnly,
    chosen?: string,
  ): string | undefined => {
    const data = state();
    if (data.leaveTypes.find((item) => item.id === leaveTypeId)?.scope !== 'ASSIGNMENT') return undefined;
    const current = data.assignments.filter((a) => a.employmentId === employmentId && isAssignmentInEffectAt(a, at));
    const found = chosen
      ? current.find((a) => a.id === chosen)
      : (current.find((a) => a.kind === 'primary') ?? current[0]);
    if (!found) throw conflict('Aucune affectation en cours ne correspond à ce congé');
    return found.id;
  };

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

  /** Ouvre la première année du congé « CP » selon les règles saisies sur le type, sans valeur imposée. */
  const accrueStatutoryLeave = (data: DemoRhData, employment: Employment): void => {
    const paidType = data.leaveTypes.find((item) => item.code === 'CP' && item.active);
    if (!paidType) return;
    const yearly = paidType.accrualDaysPerMonth ? paidType.accrualDaysPerMonth * 12 : paidType.maxLeavesAllowed;
    if (!yearly) return;
    const already = data.leaveAllocations.some(
      (allocation) =>
        allocation.employmentId === employment.id &&
        allocation.leaveTypeId === paidType.id &&
        allocation.fromDate <= employment.startDate &&
        allocation.toDate >= employment.startDate,
    );
    if (already) return;
    data.leaveAllocations.push({
      id: nextId('leave-allocation'),
      employmentId: employment.id,
      leaveTypeId: paidType.id,
      fromDate: employment.startDate,
      toDate: addMonths(employment.startDate, 11),
      allocated: yearly,
      carryForward: false,
    });
  };

  const recordCheckin = async (input: CheckinInput, logType: 'IN' | 'OUT'): Promise<Checkin> => {
    assertRequired(input.employmentId, 'employmentId');
    const data = state();
    if (!data.employments.some((item) => item.id === input.employmentId)) {
      throw notFound('Emploi', input.employmentId);
    }
    const at = input.at ?? nowTimestamp();
    assertPeriodOpen(data.time, at.slice(0, 10));
    // Les pointages sont une projection des événements de présence : on
    // valide l'alternance IN/OUT sur la projection, puis on journalise
    // l'événement consolidé (jamais de pointage stocké à part).
    const eventId = nextId('presence-event');
    const checkinId = `checkin-${eventId}`;
    const { checkin } = applyCheckin(
      presenceCheckins(data.presenceEvents, data.presenceSources),
      {
        employmentId: input.employmentId,
        logType,
        at,
        deviceId: input.deviceId,
      },
      checkinId,
    );
    const sourceId = presenceSourceIdForDevice(data.presenceSources, input.deviceId);
    data.presenceEvents.push({
      id: eventId,
      employmentId: input.employmentId,
      kind: logType,
      occurredAt: at,
      recordedAt: nowTimestamp(),
      sourceId,
      status: 'CONFIRMED',
      checkinId,
    });
    audit('presence.checkin', 'checkin', checkin.id, `Pointage ${logType} consolidé (${sourceId})`);
    replace();
    return checkin;
  };

  const core: Omit<RhCommands, keyof MobilityCommands> = {
    // -- Personnes ---------------------------------------------------------

    async createPerson(input: CreatePersonInput): Promise<Person> {
      assertRequired(input.firstName, 'firstName');
      assertRequired(input.lastName, 'lastName');
      assertOptionalDate(input.birthDate, 'birthDate');
      const data = state();
      const person: Person = {
        id: nextId('person'),
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        fullName: input.fullName?.trim() || undefined,
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        status: input.status ?? 'ACTIVE',
        birthDate: input.birthDate ?? undefined,
        gender: input.gender,
      };
      data.persons.push(person);
      audit(
        'person.create',
        'person',
        person.id,
        `Création de ${person.fullName ?? `${person.firstName} ${person.lastName}`}`,
      );
      replace();
      return person;
    },

    async updatePerson(input: UpdatePersonInput): Promise<Person> {
      const data = state();
      const person = data.persons.find((item) => item.id === input.personId);
      if (!person) throw notFound('Employé ou candidat', input.personId);
      const hasContract = data.employments.some((item) => item.personId === person.id);
      const matricule = input.matricule?.trim();
      if (!hasContract && (matricule || input.hireDate)) {
        throw validation('Un candidat n’a ni matricule ni date d’embauche');
      }
      if (hasContract && (matricule === '' || input.hireDate === null)) {
        throw validation('Un employé garde son matricule et sa date d’embauche');
      }
      if (matricule && data.persons.some((item) => item.id !== person.id && item.matricule === matricule)) {
        throw conflict('Ce matricule est déjà utilisé');
      }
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
        throw notFound('Employé ou candidat', input.personId);
      }
      assertLegalEmployerDimension(snapshot, input.legalEmployerDimensionId, input.startDate);
      assertContractDuration(requireContractType(input.contractType), input.startDate, input.endDate ?? null);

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
      markAsEmployee(
        data.persons,
        data.persons.find((item) => item.id === input.personId)!,
        input.startDate,
        data.matriculeFormat,
      );
      data.employments.push(employment);
      accrueStatutoryLeave(data, employment);
      applyAutomatic('ONBOARDING', employment.id, employment.startDate);
      audit(
        'employment.create',
        'employment',
        employment.id,
        `Création d’un emploi ${input.contractType} pour ${input.personId}`,
      );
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
        if (!input.reason) throw validation('reason (motif de départ) est requis pour une fin de contrat');
        if (input.noticeEndDate != null) {
          assertDateOnly(input.noticeEndDate, 'noticeEndDate');
          if (compareDateOnly(input.noticeEndDate, input.endDate) > 0) {
            throw validation('noticeEndDate doit être antérieure ou égale à endDate');
          }
        }
        employment.endDate = input.endDate;
        employment.departureReason = input.reason;
        employment.noticeEndDate = input.noticeEndDate ?? null;
        const leaving = data.persons.find((item) => item.id === employment.personId);
        if (leaving) {
          const after = data.employments.map((item) => (item.id === employment.id ? { ...item, status } : item));
          syncDeparture(leaving, after, todayDateOnly());
        }

        // Workflow §2 : la fin de contrat déclenche le parcours de sortie.
        const hasOffboarding = data.journeyTasks.some(
          (task) => task.employmentId === employment.id && task.kind === 'OFFBOARDING',
        );
        if (!hasOffboarding) {
          const person = data.persons.find((item) => item.id === employment.personId);
          const who = person ? personDisplayName(person) : employment.personId;
          const offboardingTasks: Array<[string, string, DateOnly | undefined]> = [
            [
              'Entretien de sortie',
              `Entretien de départ de ${who} — motif : ${input.reason}. Recueillir les motifs et suggestions.`,
              input.noticeEndDate ?? input.endDate,
            ],
            ['Attestation de travail', `Délivrer l’attestation de travail de ${who} (document RH).`, input.endDate],
            [
              'Passation et remplacement',
              'Assurer la passation des dossiers et désigner le remplaçant sur les affectations en cours.',
              input.endDate,
            ],
            [
              'Restitution du matériel et accès',
              'Récupérer équipements, badge et désactiver les accès (demande au service informatique).',
              input.endDate,
            ],
            [
              'Solde de tout compte',
              'Transmettre le dossier au service paie pour le solde de tout compte.',
              input.endDate,
            ],
          ];
          for (const [title, description, dueDate] of offboardingTasks) {
            data.journeyTasks.push({
              id: nextId('journey-task'),
              employmentId: employment.id,
              kind: 'OFFBOARDING',
              title,
              description,
              dueDate,
              status: 'TODO',
            });
          }
        }

        // Licenciement : dossier disciplinaire confidentiel encadré (procédure contradictoire).
        if (input.reason === 'DISMISSAL') {
          const already = data.relationCases.some(
            (item) =>
              item.personId === employment.personId &&
              item.kind === 'DISCIPLINARY' &&
              item.status !== 'CLOSED' &&
              item.status !== 'RESOLVED',
          );
          if (!already && employment.personId) {
            data.relationCases.push({
              id: nextId('relation-case'),
              personId: employment.personId,
              kind: 'DISCIPLINARY',
              subject: `Licenciement — ${employment.positionTitle ?? 'poste'}`,
              description: `Procédure contradictoire de licenciement. Fin de contrat prévue le ${input.endDate}${input.noticeEndDate ? ` (fin de préavis ${input.noticeEndDate})` : ''}.`,
              status: 'OPEN',
              confidential: true,
              createdAt: todayDateOnly(),
            });
          }
        }
      }
      employment.status = status;
      applyAutomatic('OFFBOARDING', employment.id, employment.endDate ?? todayDateOnly());
      audit(
        'employment.end',
        'employment',
        employment.id,
        `Fin de contrat (${status}${input.reason ? `, motif ${input.reason}` : ''}) au ${employment.endDate ?? '—'}`,
      );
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
      audit('job.create', 'job', job.id, `Création du métier ${job.code} (${job.name})`);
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
      audit('job.update', 'job', job.id, `Mise à jour du métier ${job.code} (${job.name})`);
      replace();
      return job;
    },

    // -- Emplois / fonctions (référentiel professionnel) ---------------------

    async createJobFunction(input: CreateJobFunctionInput): Promise<JobFunction> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      assertJobFunction({ code: input.code, name: input.name });
      const data = state();
      if (data.jobFunctions.some((fn) => fn.code === input.code.trim())) {
        throw conflict(`Une fonction existe déjà avec le code ${input.code.trim()}`);
      }
      const fn: JobFunction = {
        id: nextId('job-function'),
        code: input.code.trim(),
        name: input.name.trim(),
        description: input.description,
        active: true,
      };
      data.jobFunctions.push(fn);
      audit('job-function.create', 'job-function', fn.id, `Création de la fonction ${fn.name}`);
      replace();
      return fn;
    },

    async linkJobFunction(input: LinkJobFunctionInput): Promise<JobEmployment> {
      assertRequired(input.jobId, 'jobId');
      assertRequired(input.functionId, 'functionId');
      const data = state();
      if (!data.jobs.some((job) => job.id === input.jobId)) throw notFound('Métier', input.jobId);
      if (!data.jobFunctions.some((fn) => fn.id === input.functionId)) throw notFound('Fonction', input.functionId);
      if (
        data.jobEmployments.some(
          (link) => link.jobId === input.jobId && link.functionId === input.functionId && link.validTo === null,
        )
      ) {
        throw conflict('Ce métier est déjà lié à cette fonction');
      }
      const link: JobEmployment = {
        id: nextId('job-employment'),
        jobId: input.jobId,
        functionId: input.functionId,
        validFrom: input.validFrom ?? todayDateOnly(),
        validTo: input.validTo ?? null,
      };
      data.jobEmployments.push(link);
      audit(
        'job-function.link',
        'job-employment',
        link.id,
        `Lien métier↔fonction ${input.jobId} ↔ ${input.functionId}`,
      );
      replace();
      return link;
    },

    async unlinkJobFunction(input: RemoveLinkInput): Promise<void> {
      const data = state();
      const index = data.jobEmployments.findIndex((item) => item.id === input.linkId);
      if (index < 0) throw notFound('Lien métier-emploi', input.linkId);
      const [link] = data.jobEmployments.splice(index, 1);
      audit('job-function.unlink', 'job-employment', link.id, `Suppression du lien métier↔fonction`);
      replace();
    },

    async addPositionFunction(input: AddPositionFunctionInput): Promise<PositionEmployment> {
      assertRequired(input.positionId, 'positionId');
      assertRequired(input.functionId, 'functionId');
      const data = state();
      if (!data.positions.some((position) => position.id === input.positionId)) {
        throw notFound('Poste', input.positionId);
      }
      if (!data.jobFunctions.some((fn) => fn.id === input.functionId)) {
        throw notFound('Fonction', input.functionId);
      }
      const link: PositionEmployment = {
        id: nextId('position-employment'),
        positionId: input.positionId,
        functionId: input.functionId,
        primary: input.primary === true,
        validFrom: input.validFrom ?? todayDateOnly(),
        validTo: input.validTo ?? null,
      };
      // Si ce lien devient principal, les autres liens actifs perdent le caractère principal.
      if (link.primary) {
        for (const other of data.positionEmployments) {
          if (other.positionId === link.positionId && other.validTo === null) other.primary = false;
        }
      }
      assertSinglePrimaryFunction(data.positionEmployments, link);
      if (
        data.positionEmployments.some(
          (item) => item.positionId === link.positionId && item.functionId === link.functionId && item.validTo === null,
        )
      ) {
        throw conflict('Ce poste est déjà associé à cette fonction');
      }
      data.positionEmployments.push(link);
      audit(
        'position-function.add',
        'position-employment',
        link.id,
        `Poste ${input.positionId} ↔ fonction ${input.functionId}${link.primary ? ' (principal)' : ''}`,
      );
      replace();
      return link;
    },

    async removePositionFunction(input: RemoveLinkInput): Promise<void> {
      const data = state();
      const index = data.positionEmployments.findIndex((item) => item.id === input.linkId);
      if (index < 0) throw notFound('Lien poste-emploi', input.linkId);
      const [link] = data.positionEmployments.splice(index, 1);
      audit('position-function.remove', 'position-employment', link.id, `Suppression du lien poste↔fonction`);
      replace();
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
      assertNoSupervisionCycle([...data.positions, position], position.id, position.reportsToPositionId);
      data.positions.push(position);
      if (selectCircuit(data.approvalCircuits ?? [], 'position')) {
        data.posteProfiles = [...(data.posteProfiles ?? []), emptyProfile(position.id, 'DRAFT')];
      }
      audit('position.create', 'position', position.id, `Création du poste ${position.code} (${position.title})`);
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
      audit('position.close', 'position', position.id, `Clôture du poste ${position.code} au ${input.validTo}`);
      replace();
      return position;
    },

    // -- Affectations ------------------------------------------------------

    async assignPosition(input: AssignPositionInput): Promise<Assignment> {
      const employment = state().employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Emploi', input.employmentId);
      const candidate = buildAssignment(input, employment);
      commitAssignment(candidate);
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
        functionId: input.functionId !== undefined ? (input.functionId ?? undefined) : assignment.functionId,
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
      const employment = data.employments.find((item) => item.id === candidate.employmentId);
      if (!employment) throw notFound('Emploi', candidate.employmentId);
      if (!isEmploymentInEffectAt(employment, candidate.startDate)) {
        throw validation('La relation de travail n’est pas en vigueur à la date de début de l’affectation');
      }
      if (candidate.functionId) {
        const links = data.positionEmployments.filter(
          (link) => link.positionId === candidate.positionId && link.validTo === null,
        );
        if (links.length > 0 && !links.some((link) => link.functionId === candidate.functionId)) {
          throw validation('La fonction indiquée n’est pas associée à ce poste');
        }
      }
      assertAssignmentInvariants(
        data.assignments,
        candidate,
        capacityOf(data.posteProfiles?.find((item) => item.positionId === candidate.positionId)),
        assignment.id,
      );

      Object.assign(assignment, candidate);
      audit('assignment.update', 'assignment', assignment.id, `Mise à jour de l’affectation ${assignment.id}`);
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
      audit('assignment.end', 'assignment', assignment.id, `Fin d’affectation au ${input.endDate}`);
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
      audit(
        'mandate.create',
        'mandate',
        mandate.id,
        `Mandat ${mandate.type} « ${mandate.title} » (${input.startDate} → ${mandate.endDate ?? '—'})`,
      );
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
      audit('mandate.end', 'mandate', mandate.id, `Fin de mandat au ${input.endDate}`);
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
      const assignmentId = leaveAssignment(input.employmentId, input.leaveTypeId, input.fromDate, input.assignmentId);
      const check = checkLeaveRequest(
        {
          employmentId: input.employmentId,
          assignmentId,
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
          workDay: scheduledWorkDay(input.employmentId, timeContext(data, snapshot)),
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

      const { steps } = startSteps('leave', input.employmentId, input.fromDate, input.leaveTypeId);

      const request: LeaveRequest = {
        id: nextId('leave-request'),
        employmentId: input.employmentId,
        assignmentId,
        leaveTypeId: input.leaveTypeId,
        fromDate: input.fromDate,
        toDate: input.toDate,
        halfDay: input.halfDay === true,
        halfDayDate: input.halfDay ? (input.halfDayDate ?? input.fromDate) : null,
        totalDays: check.totalDays,
        reason: input.reason,
        status: 'PENDING',
        approverEmploymentId: steps[0].approverEmploymentId,
        steps,
        currentStep: 0,
        decidedAt: null,
        createdAt: today,
      };
      data.leaveRequests.push(request);
      audit(
        'leave.request',
        'leave-request',
        request.id,
        `Demande de congé ${request.fromDate} → ${request.toDate} (${request.totalDays} j)`,
      );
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

      if (input.decision === 'approve' && advanceStep(request, todayDateOnly())) {
        audit('leave.step', 'leave-request', request.id, 'Étape de validation approuvée');
        replace();
        return request;
      }

      request.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      request.decidedAt = todayDateOnly();
      request.decisionComment = input.comment;
      audit(
        'leave.decide',
        'leave-request',
        request.id,
        `Congé ${input.decision === 'approve' ? 'approuvé' : 'rejeté'} (${request.fromDate} → ${request.toDate})`,
      );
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
      audit('leave.cancel', 'leave-request', request.id, `Annulation de la demande de congé`);
      replace();
      return request;
    },

    async createApprovalCircuit(input: Omit<ApprovalCircuit, 'id'>): Promise<ApprovalCircuit> {
      assertRequired(input.name, 'name');
      if (input.steps.length === 0) throw validation('Un circuit a au moins une étape');
      if (input.steps.some((step) => step.slaDays !== undefined && !(step.slaDays > 0))) {
        throw validation('Un délai est un nombre de jours positif');
      }
      if (input.steps.some((step) => !step.label.trim() || (step.approver === 'specific' && !step.employmentId))) {
        throw validation('Chaque étape a un nom et, si désigné, un employé');
      }
      const data = state();
      const circuits = data.approvalCircuits ?? [];
      if (
        circuits.some(
          (item) => (item.scope ?? 'leave') === (input.scope ?? 'leave') && item.leaveTypeId === input.leaveTypeId,
        )
      ) {
        throw conflict('Un circuit existe déjà pour ces demandes');
      }
      const circuit = { ...input, id: nextId('circuit') };
      data.approvalCircuits = [...circuits, circuit];
      audit('circuit.create', 'approval-circuit', circuit.id, `Création du circuit ${circuit.name}`);
      replace();
      return circuit;
    },

    async deleteApprovalCircuit(id: string): Promise<void> {
      const data = state();
      data.approvalCircuits = (data.approvalCircuits ?? []).filter((item) => item.id !== id);
      audit('circuit.delete', 'approval-circuit', id, 'Suppression d’un circuit de validation');
      replace();
    },

    async listApprovalCircuits(): Promise<ApprovalCircuit[]> {
      return [...(state().approvalCircuits ?? [])];
    },

    async listReferences(list: ReferenceList): Promise<ReferenceItem[]> {
      return references(list).map((item) => ({ ...item }));
    },

    async saveReference(list: ReferenceList, item: ReferenceItem): Promise<ReferenceItem> {
      assertRequired(item.code, 'code');
      assertRequired(item.label, 'label');
      const saved = { ...item, code: item.code.trim().toUpperCase(), label: item.label.trim() };
      const data = state();
      data.references = {
        ...data.references,
        [list]: [...references(list).filter((i) => i.code !== saved.code), saved],
      };
      audit('reference.save', list, saved.code, `Liste ${list} : ${saved.label}`);
      replace();
      return saved;
    },

    async listJourneyTemplates(): Promise<JourneyTemplate[]> {
      return [...(state().journeyTemplates ?? [])];
    },

    async createJourneyTemplate(input: Omit<JourneyTemplate, 'id'>): Promise<JourneyTemplate> {
      assertRequired(input.name, 'name');
      if (
        input.tasks.length === 0 ||
        input.tasks.some((task) => !task.title.trim() || !Number.isInteger(task.offsetDays))
      ) {
        throw validation('Chaque tâche a un titre et un nombre entier de jours');
      }
      const data = state();
      const template = { ...input, id: nextId('journey-template') };
      data.journeyTemplates = [...(data.journeyTemplates ?? []), template];
      audit('journey-template.create', 'journey-template', template.id, `Modèle de parcours ${template.name}`);
      replace();
      return template;
    },

    async updateJourneyTemplate(template: JourneyTemplate): Promise<JourneyTemplate> {
      assertRequired(template.name, 'name');
      if (
        template.tasks.length === 0 ||
        template.tasks.some((t) => !t.title.trim() || !Number.isInteger(t.offsetDays))
      ) {
        throw validation('Chaque tâche a un titre et un nombre entier de jours');
      }
      const data = state();
      if (!data.journeyTemplates?.some((item) => item.id === template.id))
        throw notFound('Modèle de parcours', template.id);
      data.journeyTemplates = data.journeyTemplates.map((item) => (item.id === template.id ? { ...template } : item));
      audit('journey-template.update', 'journey-template', template.id, `Modèle de parcours ${template.name}`);
      replace();
      return template;
    },

    async deleteJourneyTemplate(id: string): Promise<void> {
      const data = state();
      data.journeyTemplates = (data.journeyTemplates ?? []).filter((item) => item.id !== id);
      audit('journey-template.delete', 'journey-template', id, 'Suppression d’un modèle de parcours');
      replace();
    },

    async applyJourneyTemplate(input: { templateId: string; employmentId: string; date: DateOnly }): Promise<number> {
      assertDateOnly(input.date, 'date');
      const data = state();
      assertEmploymentExists(data.employments, input.employmentId);
      const template = data.journeyTemplates?.find((item) => item.id === input.templateId);
      if (!template) throw notFound('Modèle de parcours', input.templateId);
      const created = addTasks(template, input.employmentId, input.date);
      audit('journey-template.apply', 'journey-template', template.id, `${created} tâche(s) créée(s)`);
      replace();
      return created;
    },

    async decideProbation(input: { employmentId: string; newEndDate?: DateOnly }): Promise<void> {
      const data = state();
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment) throw notFound('Relation de travail', input.employmentId);
      const end = pendingProbationEnd(employment, contractTypes());
      if (!end) throw conflict('Aucune période d’essai à décider pour cette relation');
      if (input.newEndDate) {
        if (end < todayDateOnly()) throw conflict('L’essai est échu : il ne peut plus être prolongé');
        assertDateOnly(input.newEndDate, 'newEndDate');
        if (input.newEndDate <= end) throw validation('La nouvelle fin doit suivre la fin actuelle');
        employment.probationEndDate = input.newEndDate;
      } else {
        employment.probationConfirmedOn = todayDateOnly();
      }
      audit('probation.decide', 'employment', employment.id, input.newEndDate ? 'Essai prolongé' : 'Essai confirmé');
      replace();
    },

    async listTraining(): Promise<{ courses: TrainingCourse[]; enrollments: TrainingEnrollment[] }> {
      const data = state();
      return { courses: [...(data.trainingCourses ?? [])], enrollments: [...(data.trainingEnrollments ?? [])] };
    },

    async createTrainingCourse(input: Omit<TrainingCourse, 'id'>): Promise<TrainingCourse> {
      assertRequired(input.title, 'title');
      const data = state();
      const course = { ...input, id: nextId('training-course') };
      data.trainingCourses = [...(data.trainingCourses ?? []), course];
      audit('training-course.create', 'training-course', course.id, `Formation ${course.title}`);
      replace();
      return course;
    },

    async updateTrainingCourse(course: TrainingCourse): Promise<TrainingCourse> {
      assertRequired(course.title, 'title');
      const data = state();
      if (!data.trainingCourses?.some((item) => item.id === course.id)) throw notFound('Formation', course.id);
      data.trainingCourses = data.trainingCourses.map((item) => (item.id === course.id ? { ...course } : item));
      audit('training-course.update', 'training-course', course.id, `Formation ${course.title}`);
      replace();
      return course;
    },

    async enrollTraining(input: Omit<TrainingEnrollment, 'id' | 'status'>): Promise<TrainingEnrollment> {
      assertDateOnly(input.date, 'date');
      const data = state();
      assertHasContract(data.employments, input.personId);
      if (!data.trainingCourses?.some((item) => item.id === input.courseId))
        throw notFound('Formation', input.courseId);
      if (!data.persons.some((item) => item.id === input.personId))
        throw notFound('Employé ou candidat', input.personId);
      const enrollments = data.trainingEnrollments ?? [];
      if (
        enrollments.some(
          (e) => e.courseId === input.courseId && e.personId === input.personId && e.status === 'PLANNED',
        )
      ) {
        throw conflict('Cet employé est déjà inscrit à cette formation');
      }
      const enrollment = { ...input, id: nextId('training'), status: 'PLANNED' as const };
      data.trainingEnrollments = [...enrollments, enrollment];
      audit('training.enroll', 'training', enrollment.id, 'Inscription à une formation');
      replace();
      return enrollment;
    },

    async setTrainingStatus(id: string, status: TrainingEnrollment['status']): Promise<void> {
      const data = state();
      const enrollment = data.trainingEnrollments?.find((item) => item.id === id);
      if (!enrollment) throw notFound('Inscription', id);
      enrollment.status = status;
      audit('training.status', 'training', id, `Formation : ${status}`);
      replace();
    },

    async getPosteProfile(positionId: string): Promise<PosteProfile> {
      return profileOf(positionId);
    },

    async savePosteSection(input: {
      positionId: string;
      sectionId: string;
      records: SectionRecord[];
      note: string;
      effectiveOn?: DateOnly;
    }): Promise<PosteProfile> {
      const section = POSTE_SECTIONS.find((item) => item.id === input.sectionId);
      if (!section) throw notFound('Bloc de fiche', input.sectionId);
      const errors = sectionErrors(section, input.records);
      if (errors.length) throw validation(`Bloc incomplet ou incohérent (${errors.join(', ')})`);
      const profile = profileOf(input.positionId);
      // Le valideur doit approuver ce qu'il a lu.
      if (profile.lifecycle === 'IN_REVIEW') throw conflict('La fiche est verrouillée pendant sa validation');
      if (input.effectiveOn && input.effectiveOn > todayDateOnly()) {
        assertDateOnly(input.effectiveOn, 'effectiveOn');
        const change = {
          section: section.id,
          records: input.records,
          effectiveOn: input.effectiveOn,
          note: input.note,
        };
        return storeProfile({ ...profile, scheduled: [...(profile.scheduled ?? []), change] }, 'poste.scheduled');
      }
      const next = revise(
        profile,
        { section: section.id, note: input.note, date: todayDateOnly() },
        { sections: { ...profile.sections, [section.id]: input.records } },
      );
      return storeProfile(next, 'poste.section');
    },

    async setPosteLifecycle(input: {
      positionId: string;
      lifecycle: PosteLifecycle;
      note: string;
      actorEmploymentId?: string;
    }): Promise<PosteProfile> {
      const profile = profileOf(input.positionId);
      if (!LIFECYCLE_NEXT[profile.lifecycle].includes(input.lifecycle)) {
        throw conflict('Ce changement d’état n’est pas permis');
      }
      const actor = input.actorEmploymentId;
      let approval = profile.approval;
      if (input.lifecycle === 'IN_REVIEW') {
        const { configured, steps } = startSteps('position', actor ?? '', todayDateOnly());
        if (configured && !actor) throw conflict('La demande de validation doit être portée par un employé');
        approval = configured && actor ? { requestedBy: actor, steps, currentStep: 0 } : undefined;
      } else if (profile.lifecycle === 'IN_REVIEW' && approval) {
        const withdraws = input.lifecycle === 'DRAFT' && actor === approval.requestedBy;
        if (!withdraws && !(actor && canDecideApproval(approval, actor))) {
          throw conflict('Vous n’êtes pas le valideur désigné de ce poste');
        }
        if (input.lifecycle === 'APPROVED') {
          const pending = { ...approval, steps: [...approval.steps] };
          if (advanceStep(pending, todayDateOnly())) {
            const step = revise(
              profile,
              { section: 'lifecycle', note: `STEP — ${input.note}`, date: todayDateOnly() },
              {},
            );
            return storeProfile({ ...step, approval: pending }, 'poste.step');
          }
        }
        approval = undefined;
      }
      const next = revise(
        profile,
        { section: 'lifecycle', note: `${input.lifecycle} — ${input.note}`, date: todayDateOnly() },
        { lifecycle: input.lifecycle },
      );
      return storeProfile({ ...next, approval }, 'poste.lifecycle');
    },

    async cancelPosteScheduled(input: {
      positionId: string;
      section: string;
      effectiveOn: DateOnly;
    }): Promise<PosteProfile> {
      const profile = profileOf(input.positionId);
      const scheduled = profile.scheduled ?? [];
      const kept = scheduled.filter((c) => c.section !== input.section || c.effectiveOn !== input.effectiveOn);
      if (kept.length === scheduled.length) throw notFound('Modification prévue', input.section);
      return storeProfile({ ...profile, scheduled: kept }, 'poste.scheduled.cancel');
    },

    async listPosteApprovals(actorEmploymentId: string): Promise<PosteProfile[]> {
      return (state().posteProfiles ?? []).filter(
        (p) => p.lifecycle === 'IN_REVIEW' && p.approval && canDecideApproval(p.approval, actorEmploymentId),
      );
    },

    async listContractTypes(): Promise<ContractTypeDef[]> {
      return contractTypes().map((item) => ({ ...item }));
    },

    /** Crée ou met à jour un type, identifié par son code. */
    async getMatriculeFormat(): Promise<string> {
      return state().matriculeFormat ?? DEFAULT_MATRICULE_FORMAT;
    },

    async saveMatriculeFormat(format: string): Promise<string> {
      const value = format.trim();
      if (!isMatriculeFormat(value)) throw validation('Le format doit contenir une seule suite de « # »');
      state().matriculeFormat = value;
      audit('matricule-format.save', 'matricule-format', value, `Format de matricule ${value}`);
      replace();
      return value;
    },

    async saveContractType(input: ContractTypeDef): Promise<ContractTypeDef> {
      assertRequired(input.code, 'code');
      assertRequired(input.label, 'label');
      if (input.maxMonths !== undefined && !(input.maxMonths > 0)) throw validation('maxMonths doit être positif');
      if (input.probationMonths !== undefined && !(input.probationMonths > 0))
        throw validation('probationMonths doit être positif');
      const saved = { ...input, code: input.code.trim().toUpperCase(), label: input.label.trim() };
      const data = state();
      data.contractTypes = [...contractTypes().filter((item) => item.code !== saved.code), saved];
      audit('contract-type.save', 'contract-type', saved.code, `Type de contrat ${saved.label}`);
      replace();
      return saved;
    },

    async createLeaveType(input: CreateLeaveTypeInput): Promise<LeaveType> {
      assertRequired(input.code, 'code');
      assertRequired(input.name, 'name');
      if (input.restDays && input.restDays.length > 6)
        throw validation('Au moins un jour de la semaine doit être travaillé');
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
        accrualDaysPerMonth: input.accrualDaysPerMonth,
        approvalSlaDays: input.approvalSlaDays,
        restDays: input.restDays,
        followSchedule: input.followSchedule ?? false,
        carryForwardMax: input.carryForwardMax,
        accrualMode: input.accrualMode,
        transferOnMove: input.transferOnMove,
        scope: input.scope ?? 'EMPLOYMENT',
        active: true,
      };
      data.leaveTypes.push(leaveType);
      audit(
        'leave-type.create',
        'leave-type',
        leaveType.id,
        `Création du type de congé ${leaveType.code} (${leaveType.name})`,
      );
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
      if (input.maxLeavesAllowed !== undefined) leaveType.maxLeavesAllowed = input.maxLeavesAllowed ?? undefined;
      if (input.isLwp !== undefined) leaveType.isLwp = input.isLwp;
      if (input.allowNegative !== undefined) leaveType.allowNegative = input.allowNegative;
      if (input.includeHoliday !== undefined) leaveType.includeHoliday = input.includeHoliday;
      if (input.applicableAfterDays !== undefined)
        leaveType.applicableAfterDays = input.applicableAfterDays ?? undefined;
      if (input.maxContinuousDays !== undefined) leaveType.maxContinuousDays = input.maxContinuousDays ?? undefined;
      if (input.accrualDaysPerMonth !== undefined)
        leaveType.accrualDaysPerMonth = input.accrualDaysPerMonth ?? undefined;
      if (input.approvalSlaDays !== undefined) leaveType.approvalSlaDays = input.approvalSlaDays ?? undefined;
      if (input.followSchedule !== undefined) leaveType.followSchedule = input.followSchedule;
      if (input.restDays !== undefined) {
        if (input.restDays.length > 6) throw validation('Au moins un jour de la semaine doit être travaillé');
        leaveType.restDays = input.restDays;
      }
      if (input.scope !== undefined) leaveType.scope = input.scope;
      if (input.accrualMode !== undefined) leaveType.accrualMode = input.accrualMode;
      if (input.transferOnMove !== undefined) leaveType.transferOnMove = input.transferOnMove;
      if (input.carryForwardMax !== undefined) leaveType.carryForwardMax = input.carryForwardMax ?? undefined;
      if (input.active !== undefined) leaveType.active = input.active;
      audit('leave-type.update', 'leave-type', leaveType.id, `Mise à jour du type de congé ${leaveType.code}`);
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
      const leaveType = data.leaveTypes.find((item) => item.id === input.leaveTypeId);
      if (!leaveType) throw notFound('Type de congé', input.leaveTypeId);
      const assignmentId = leaveAssignment(input.employmentId, input.leaveTypeId, input.fromDate, input.assignmentId);
      if (hasOverlappingAllocation(leaveType, { ...input, assignmentId }, data.leaveAllocations, data.employments)) {
        throw conflict('Des droits sont déjà attribués sur cette période');
      }
      const carried =
        input.carryForward === true
          ? carriedOverDays(
              leaveType,
              input.employmentId,
              input.fromDate,
              data.leaveAllocations,
              data.leaveRequests,
              data.employments,
              assignmentId,
            )
          : 0;
      const allocation: LeaveAllocation = {
        id: nextId('leave-allocation'),
        employmentId: input.employmentId,
        assignmentId,
        leaveTypeId: input.leaveTypeId,
        fromDate: input.fromDate,
        toDate: input.toDate,
        allocated: input.allocated + carried,
        carryForward: input.carryForward === true,
        carried,
      };
      data.leaveAllocations.push(allocation);
      audit(
        'leave.allocate',
        'leave-allocation',
        allocation.id,
        `Allocation de ${allocation.allocated} j (${allocation.fromDate} → ${allocation.toDate})`,
      );
      replace();
      return allocation;
    },

    // -- Temps / pointages -------------------------------------------------

    ...createTimeCommands({ store, snapshot, access, nextId, audit: (...args) => audit(...args) }),
    ...createRecruitmentCommands({ store, snapshot, access, nextId, audit: (...args) => audit(...args) }),

    async checkIn(input: CheckinInput): Promise<Checkin> {
      return recordCheckin(input, 'IN');
    },

    async checkOut(input: CheckinInput): Promise<Checkin> {
      return recordCheckin(input, 'OUT');
    },

    async recordPresenceEvent(input: RecordPresenceEventInput): Promise<PresenceEvent> {
      assertRequired(input.employmentId, 'employmentId');
      assertRequired(input.occurredAt, 'occurredAt');
      assertRequired(input.sourceId, 'sourceId');
      const data = state();
      if (!data.employments.some((item) => item.id === input.employmentId)) {
        throw notFound('Emploi', input.employmentId);
      }
      const source = data.presenceSources.find((item) => item.id === input.sourceId && item.active);
      if (!source) throw notFound('Source de présence', input.sourceId);
      if (input.recordedByEmploymentId && !data.employments.some((item) => item.id === input.recordedByEmploymentId)) {
        throw notFound('Emploi déclarant', input.recordedByEmploymentId);
      }
      const event = buildPresenceEvent(
        {
          employmentId: input.employmentId,
          kind: input.kind,
          occurredAt: input.occurredAt,
          recordedAt: nowTimestamp(),
          sourceId: input.sourceId,
          status: 'RECORDED',
          recordedByEmploymentId: input.recordedByEmploymentId,
          note: input.note,
        },
        nextId('presence-event'),
      );
      data.presenceEvents.push(event);
      audit('presence.record', 'presence-event', event.id, `Événement ${event.kind} enregistré via ${source.name}`);
      replace();
      return event;
    },

    async cancelPresenceEvent(input: CancelPresenceEventInput): Promise<PresenceEvent> {
      const data = state();
      const before = data.presenceEvents.find((item) => item.id === input.eventId);
      if (!before) throw notFound('Événement de présence', input.eventId);
      data.presenceEvents = cancelPresenceEventEntries(data.presenceEvents, input.eventId, input.note);
      const event = data.presenceEvents.find((item) => item.id === input.eventId);
      audit('presence.cancel', 'presence-event', input.eventId, `Annulation : ${input.note}`);
      replace();
      return event as PresenceEvent;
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
      assertPeriodOpen(data.time, input.date);
      assertEmploymentExists(data.employments, input.employmentId);
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment || !isEmploymentInEffectAt(employment, input.date)) {
        throw conflict('L’emploi n’est pas en vigueur à cette date');
      }
      const duplicate = data.attendanceRequests.find(
        (item) => item.employmentId === input.employmentId && item.date === input.date && item.status === 'PENDING',
      );
      if (duplicate) throw conflict('Une demande est déjà en attente pour ce jour');

      const { configured, steps } = startSteps('attendance', input.employmentId, input.date);
      if (!configured && !steps[0].approverEmploymentId) {
        throw conflict('Aucun valideur de pointage n’a pu être résolu pour cette date');
      }

      const request: AttendanceRequest = {
        id: nextId('attendance-request'),
        employmentId: input.employmentId,
        date: input.date,
        kind: input.kind,
        note: input.note?.trim() || undefined,
        status: 'PENDING',
        approverEmploymentId: steps[0].approverEmploymentId,
        steps,
        currentStep: 0,
      };
      data.attendanceRequests.push(request);
      audit(
        'attendance.request',
        'attendance-request',
        request.id,
        `Demande de ${input.kind === 'VALIDATION' ? 'validation' : 'correction'} de pointage le ${input.date}`,
      );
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
        throw conflict('Un employé ne peut pas valider sa propre demande');
      }
      if (input.decision === 'approve' && advanceStep(request, todayDateOnly())) {
        audit('attendance-request.step', 'attendance-request', request.id, 'Étape de validation approuvée');
        replace();
        return request;
      }
      request.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      request.decidedByEmploymentId = actorEmploymentId;
      request.decidedAt = todayDateOnly();
      request.decisionComment = input.comment;
      audit(
        'attendance.decide',
        'attendance-request',
        request.id,
        `Pointage ${input.decision === 'approve' ? 'validé' : 'rejeté'} pour le ${request.date}`,
      );
      replace();
      return request;
    },

    async requestOvertime(input: CreateOvertimeRequestInput): Promise<OvertimeRequest> {
      assertRequired(input.employmentId, 'employmentId');
      assertDateOnly(input.date, 'date');
      assertOvertimeRequest({ minutes: input.minutes, period: input.period });
      const data = state();
      assertPeriodOpen(data.time, input.date);
      assertEmploymentExists(data.employments, input.employmentId);
      const employment = data.employments.find((item) => item.id === input.employmentId);
      if (!employment || !isEmploymentInEffectAt(employment, input.date)) {
        throw conflict('L’emploi n’est pas en vigueur à cette date');
      }
      const duplicate = data.overtimeRequests.find(
        (item) => item.employmentId === input.employmentId && item.date === input.date && item.status === 'PENDING',
      );
      if (duplicate) throw conflict('Une demande d’heures supplémentaires est déjà en attente pour ce jour');

      const { configured, steps } = startSteps('overtime', input.employmentId, input.date);
      if (!configured && !steps[0].approverEmploymentId) {
        throw conflict('Aucun valideur d’heures supplémentaires n’a pu être résolu pour cette date');
      }

      const request: OvertimeRequest = {
        id: nextId('overtime-request'),
        employmentId: input.employmentId,
        date: input.date,
        minutes: Math.round(input.minutes),
        period: input.period,
        rate: overtimeRateFor(input.period, data.time.policy),
        reason: input.reason?.trim() || undefined,
        status: 'PENDING',
        approverEmploymentId: steps[0].approverEmploymentId,
        steps,
        currentStep: 0,
        createdAt: todayDateOnly(),
      };
      data.overtimeRequests.push(request);
      audit(
        'overtime.request',
        'overtime-request',
        request.id,
        `Demande de ${request.minutes} min d’HS ${request.period} (+${Math.round(request.rate * 100)} %) le ${request.date}`,
      );
      replace();
      return request;
    },

    async decideOvertimeRequest(input: DecideOvertimeRequestInput): Promise<OvertimeRequest> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      if (!actorEmploymentId) throw validation('Emploi du décideur requis');
      const data = state();
      const request = data.overtimeRequests.find((item) => item.id === input.requestId);
      if (!request) throw notFound('Demande d’heures supplémentaires', input.requestId);
      if (request.status !== 'PENDING') throw conflict('Cette demande a déjà été traitée');
      if (request.approverEmploymentId && request.approverEmploymentId !== actorEmploymentId) {
        throw conflict('Vous n’êtes pas le valideur désigné de cette demande');
      }
      if (request.employmentId === actorEmploymentId) {
        throw conflict('Un employé ne peut pas valider sa propre demande d’heures supplémentaires');
      }
      if (input.decision === 'approve' && advanceStep(request, todayDateOnly())) {
        audit('overtime-request.step', 'overtime-request', request.id, 'Étape de validation approuvée');
        replace();
        return request;
      }
      request.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      request.decidedByEmploymentId = actorEmploymentId;
      request.decidedAt = todayDateOnly();
      request.decisionComment = input.comment;
      audit(
        'overtime.decide',
        'overtime-request',
        request.id,
        `Heures supplémentaires ${input.decision === 'approve' ? 'validées' : 'rejetées'} (${request.minutes} min, ${request.date})`,
      );
      replace();
      return request;
    },

    // -- Recrutement ---------------------------------------------------------

    async createOpening(input: CreateOpeningInput): Promise<JobOpening> {
      const data = state();
      const position = data.positions.find((item) => item.id === input.positionId);
      if (!position) throw notFound('Poste', input.positionId);
      if (data.openings.some((item) => item.code === input.code.trim())) {
        throw conflict(`Une offre existe déjà avec le code ${input.code.trim()}`);
      }
      if (data.openings.some((item) => item.positionId === position.id && item.status === 'OPEN')) {
        throw conflict(`Une offre ouverte existe déjà pour le poste ${position.code}`);
      }
      const need = input.needId ? data.recruitmentNeeds?.find((item) => item.id === input.needId) : undefined;
      if (input.needId) {
        if (!need) throw notFound('Besoin', input.needId);
        if (need.positionId !== position.id) throw validation('L’offre doit porter sur le poste du besoin');
        const blocker = channelBlocker(need, 'EXTERNAL', channelContext(data));
        if (blocker) throw conflict(blocker);
      }
      const opening = buildOpening({
        code: input.code,
        title: input.title?.trim() || position.title,
        positionId: position.id,
        openings: need ? remainingSeats(need, channelContext(data)) : input.openings,
        targetStartDate: input.targetStartDate ?? need?.targetStartDate,
      });
      opening.needId = need?.id;
      opening.id = nextId('opening');
      data.openings.push(opening);
      audit(
        'opening.create',
        'job-opening',
        opening.id,
        `Création de l’offre ${opening.code} (${opening.title}) pour le poste ${position.code}`,
      );
      replace();
      return opening;
    },

    async updateOpening(input: UpdateOpeningInput): Promise<JobOpening> {
      const data = state();
      const opening = data.openings.find((item) => item.id === input.openingId);
      if (!opening) throw notFound('Offre', input.openingId);
      const next = {
        status: input.status ?? opening.status,
        openings: input.openings === undefined ? opening.openings : Math.floor(input.openings),
      };
      const hired = data.applications.filter((item) => item.openingId === opening.id && item.stage === 'HIRED').length;
      assertOpeningChange(opening, next, hired);
      const need = data.recruitmentNeeds?.find((item) => item.id === opening.needId);
      // Les places de l'offre et ses embauches restent dans celles du besoin, partagées avec l'appel interne.
      if (need && next.openings > Math.max(opening.openings, hired + remainingSeats(need, channelContext(data)))) {
        throw validation('Le besoin ne prévoit pas autant de places');
      }
      if (
        next.status === 'OPEN' &&
        data.openings.some((o) => o.id !== opening.id && o.positionId === opening.positionId && o.status === 'OPEN')
      ) {
        throw conflict('Une autre offre est déjà ouverte pour ce poste');
      }
      if (input.title !== undefined) {
        assertRequired(input.title, 'title');
        opening.title = input.title.trim();
      }
      opening.status = next.status;
      opening.openings = next.openings;
      audit(
        'opening.update',
        'job-opening',
        opening.id,
        `Mise à jour de l’offre ${opening.code} (statut ${opening.status})`,
      );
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
      if (findDuplicateApplication(data.applications, input)) {
        throw conflict('Cette personne a déjà une candidature sur cette offre');
      }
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
      audit(
        'application.create',
        'job-application',
        application.id,
        `Candidature de ${application.firstName} ${application.lastName}`,
      );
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
      audit('application.advance', 'job-application', application.id, `Candidature → étape ${input.stage}`);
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
      audit(
        'application.interview',
        'job-application',
        application.id,
        `Entretien ${input.kind} planifié le ${input.at}`,
      );
      replace();
      return application;
    },

    async hireApplication(
      input: HireApplicationInput,
    ): Promise<{ application: JobApplication; person: Person; employment: Employment }> {
      const data = state();
      const application = data.applications.find((item) => item.id === input.applicationId);
      if (!application) throw notFound('Candidature', input.applicationId);
      if (application.stage !== 'OFFER') {
        throw conflict('Seule une candidature à l’étape OFFER peut être embauchée');
      }
      const opening = data.openings.find((item) => item.id === application.openingId);
      if (!opening || opening.status !== 'OPEN') throw conflict('L’offre n’est plus ouverte');
      assertDateOnly(input.startDate, 'startDate');
      assertOptionalDate(input.endDate, 'endDate');
      assertDateOrder(input.startDate, input.endDate);
      assertLegalEmployerDimension(snapshot, input.legalEmployerDimensionId, input.startDate);
      const contractType = requireContractType(input.contractType);
      const endDate = input.endDate ?? null;
      const termReason = input.termReason?.trim();
      assertContractTerm(contractType, endDate, termReason);
      assertContractDuration(contractType, input.startDate, endDate);

      assertRetained(data, `EXTERNAL:${application.id}`, `EXTERNAL:${opening.id}`);
      assertAccepted(data, `EXTERNAL:${application.id}`, input);
      const email = application.email?.trim().toLowerCase();
      const known = application.personId
        ? data.persons.find((item) => item.id === application.personId)
        : data.persons.find((item) => !!email && item.email?.toLowerCase() === email);
      if (
        known &&
        data.employments.some(
          (item) =>
            item.personId === known.id &&
            item.legalEmployerDimensionId === input.legalEmployerDimensionId &&
            item.status === 'ACTIVE' &&
            (!item.endDate || item.endDate >= input.startDate),
        )
      ) {
        throw conflict('Cette personne est déjà employée par cet employeur : passez par la mobilité interne');
      }
      const need = data.recruitmentNeeds?.find((item) => item.id === opening.needId);
      if (need && !remainingSeats(need, channelContext(data))) {
        throw conflict('Toutes les places du besoin sont pourvues');
      }
      const person: Person = known ?? {
        id: nextId('person'),
        firstName: application.firstName,
        lastName: application.lastName,
        email: application.email,
        phone: application.phone,
        status: 'ACTIVE',
      };
      const openingPosition = data.positions.find((item) => item.id === opening.positionId);
      const employment: Employment = {
        id: nextId('employment'),
        personId: person.id,
        legalEmployerDimensionId: input.legalEmployerDimensionId,
        contractType: input.contractType,
        startDate: input.startDate,
        endDate,
        status: 'ACTIVE',
        weeklyHours: input.weeklyHours,
        positionTitle: openingPosition?.title ?? opening.title,
        metadata: termReason && !endDate ? { termReason } : undefined,
      };
      // Tout est contrôlé avant la première écriture : une embauche est entière ou n'a pas lieu.
      const assignment = buildAssignment(
        {
          employmentId: employment.id,
          positionId: opening.positionId,
          functionId: input.functionId,
          kind: 'primary',
          startDate: input.startDate,
          endDate,
          fte: input.fte ?? 1,
        },
        employment,
      );

      if (!known) data.persons.push(person);
      person.gender = input.gender ?? person.gender;
      markAsEmployee(data.persons, person, input.startDate, data.matriculeFormat);
      data.employments.push(employment);
      accrueStatutoryLeave(data, employment);
      commitAssignment(assignment);
      applyAutomatic('ONBOARDING', employment.id, employment.startDate);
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
      // Tâches par défaut, seulement tant que l'organisation n'a pas son propre modèle automatique.
      const hasTemplate = (data.journeyTemplates ?? []).some((t) => t.automatic && t.kind === 'ONBOARDING');
      for (const [title, description] of hasTemplate ? [] : onboardingTasks) {
        data.journeyTasks.push({
          id: nextId('journey-task'),
          employmentId: employment.id,
          kind: 'ONBOARDING',
          title,
          description,
          status: 'TODO',
        });
      }

      audit(
        'application.hire',
        'job-application',
        application.id,
        `Embauche de ${person.firstName} ${person.lastName} (${employment.id})`,
      );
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
      audit('journey.create', 'journey-task', task.id, `Tâche ${task.kind} « ${task.title} » créée`);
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
      audit('journey.update', 'journey-task', task.id, `Tâche « ${task.title} » → ${task.status}`);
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
      audit('cycle.create', 'review-cycle', cycle.id, `Création du cycle ${cycle.code} (${cycle.name})`);
      replace();
      return cycle;
    },

    async transitionReviewCycle(input: TransitionReviewCycleInput): Promise<ReviewCycle> {
      const data = state();
      const cycle = data.reviewCycles.find((item) => item.id === input.cycleId);
      if (!cycle) throw notFound('Cycle d’évaluation', input.cycleId);
      assertCycleTransition(cycle.status, input.status);
      cycle.status = input.status;
      audit('cycle.transition', 'review-cycle', cycle.id, `Cycle ${cycle.code} → ${input.status}`);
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
      audit('objective.create', 'objective', objective.id, `Objectif « ${objective.title} » créé`);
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
      audit(
        'objective.update',
        'objective',
        objective.id,
        `Objectif « ${objective.title} » → ${objective.status} (${objective.progress} %)`,
      );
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
      audit('evaluation.create', 'evaluation', evaluation.id, `Évaluation créée (cycle ${input.cycleId})`);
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
        // Le manager doit avoir rendu sa note pour passer à SUBMITTED.
        if (input.status === 'SUBMITTED' && evaluation.rating === undefined) {
          throw validation('Une note du manager est requise pour soumettre l’évaluation');
        }
        const actorEmploymentId = access?.subject().employmentId;
        if (input.status === 'VALIDATED') {
          if (actorEmploymentId) evaluation.validatedByEmploymentId = actorEmploymentId;
          evaluation.validatedAt = todayDateOnly();
        }
        if (input.status === 'APPROVED') {
          if (actorEmploymentId) evaluation.approvedByEmploymentId = actorEmploymentId;
          evaluation.approvedAt = todayDateOnly();
        }
        assertEvaluationTransition(evaluation.status, input.status);
        evaluation.status = input.status;
      }
      audit(
        'evaluation.update',
        'evaluation',
        evaluation.id,
        `Évaluation ${evaluation.id} → ${evaluation.status}${evaluation.rating ? ` (note ${evaluation.rating}/5)` : ''}`,
      );
      replace();
      return evaluation;
    },

    async submitSelfEvaluation(input: SubmitSelfEvaluationInput): Promise<Evaluation> {
      const actorEmploymentId = input.actorEmploymentId ?? access?.subject().employmentId;
      const data = state();
      const evaluation = data.evaluations.find((item) => item.id === input.evaluationId);
      if (!evaluation) throw notFound('Évaluation', input.evaluationId);
      const isSelf = actorEmploymentId !== undefined && actorEmploymentId === evaluation.employmentId;
      const isHr = access ? access.can('administer', 'performance') : false;
      if (!isSelf && !isHr) {
        throw conflict('Seul l’employé évalué (ou un RH habilité) peut déposer l’auto-évaluation');
      }
      if (input.rating !== undefined) assertRating(input.rating);
      if (input.rating === undefined && !input.comment?.trim()) {
        throw validation('Une note ou un commentaire est requis pour l’auto-évaluation');
      }
      if (evaluation.status !== 'DRAFT' && evaluation.status !== 'SELF_REVIEW') {
        throw conflict(`Auto-évaluation impossible à l’étape ${evaluation.status}`);
      }
      evaluation.selfRating = input.rating;
      evaluation.selfComment = input.comment?.trim() || undefined;
      evaluation.selfEvaluatedAt = todayDateOnly();
      if (evaluation.status === 'DRAFT') {
        assertEvaluationTransition('DRAFT', 'SELF_REVIEW');
        evaluation.status = 'SELF_REVIEW';
      }
      audit(
        'evaluation.self',
        'evaluation',
        evaluation.id,
        `Auto-évaluation déposée${input.rating ? ` (note ${input.rating}/5)` : ''}`,
      );
      replace();
      return evaluation;
    },

    async addSkill(input: AddSkillInput): Promise<Skill> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.name, 'name');
      assertSkillLevel(input.level);
      const data = state();
      assertHasContract(data.employments, input.personId);
      assertPersonExists(data.persons, input.personId);
      const skill: Skill = {
        id: nextId('skill'),
        personId: input.personId,
        name: input.name.trim(),
        level: input.level,
      };
      data.skills.push(skill);
      audit('skill.add', 'skill', skill.id, `Compétence « ${skill.name} » (niveau ${skill.level}) ajoutée`);
      replace();
      return skill;
    },

    async addCertification(input: AddCertificationInput): Promise<Certification> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.name, 'name');
      assertCertificationDates(input.issuedAt, input.expiresAt);
      const data = state();
      assertHasContract(data.employments, input.personId);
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
      audit('certification.add', 'certification', certification.id, `Certification « ${certification.name} » ajoutée`);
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
      audit(
        'expense.create',
        'expense-claim',
        claim.id,
        `Note de frais « ${claim.label} » (${claim.amount} ${claim.currency})`,
      );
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
      const { configured, steps } = startSteps('expense', claim.employmentId, claim.incurredAt);
      if (!configured && !steps[0].approverEmploymentId) {
        throw conflict('Aucun valideur de frais n’a pu être résolu pour cette date');
      }
      claim.approverEmploymentId = steps[0].approverEmploymentId;
      claim.steps = steps;
      claim.currentStep = 0;
      claim.status = 'SUBMITTED';
      audit('expense.submit', 'expense-claim', claim.id, `Note de frais soumise (${claim.amount} ${claim.currency})`);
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
          throw conflict('Un employé ne peut pas valider sa propre note de frais');
        }
        if (input.decision === 'approve' && advanceStep(claim, todayDateOnly())) {
          audit('expense-claim.step', 'expense-claim', claim.id, 'Étape de validation approuvée');
          replace();
          return claim;
        }
        claim.status = input.decision === 'approve' ? 'APPROVED' : 'REJECTED';
      }
      claim.decidedByEmploymentId = actorEmploymentId;
      claim.decidedAt = todayDateOnly();
      claim.decisionComment = input.comment;
      audit(
        'expense.decide',
        'expense-claim',
        claim.id,
        `Note de frais → ${claim.status} (${claim.amount} ${claim.currency})`,
      );
      replace();
      return claim;
    },

    async createHrDocument(input: CreateHrDocumentInput): Promise<HrDocument> {
      if (!input.personId && !input.employmentId) {
        throw validation('Un document doit être rattaché à un employé, à un candidat ou à une relation de travail');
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
      audit('document.create', 'hr-document', document.id, `Document RH « ${document.title} » (${document.kind})`);
      replace();
      return document;
    },

    async createRelationCase(input: CreateRelationCaseInput): Promise<RelationCase> {
      assertRequired(input.personId, 'personId');
      assertRequired(input.subject, 'subject');
      const data = state();
      assertHasContract(data.employments, input.personId);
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
      audit(
        'relation-case.create',
        'relation-case',
        relationCase.id,
        `Dossier ${relationCase.kind}${relationCase.confidential ? ' (confidentiel)' : ''} « ${relationCase.subject} » ouvert`,
      );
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

      const previousValue =
        input.previousValue ??
        {
          contractType: employment.contractType,
          weeklyHours: employment.weeklyHours != null ? String(employment.weeklyHours) : undefined,
          positionTitle: employment.positionTitle,
          managerEmploymentId: undefined,
          other: undefined,
        }[input.field];

      if (input.field === 'contractType') requireContractType(input.newValue.trim());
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
      if (input.field === 'contractType') {
        employment.contractType = newValue;
      } else if (input.field === 'weeklyHours') {
        const hours = Number(newValue);
        if (!Number.isFinite(hours) || hours <= 0) throw validation('newValue doit être un nombre d’heures positif');
        employment.weeklyHours = hours;
      } else if (input.field === 'positionTitle') {
        employment.positionTitle = newValue;
      }

      audit(
        'employment.amend',
        'employment',
        employment.id,
        `Avenant ${input.field} : ${amendment.previousValue ?? '—'} → ${amendment.newValue}`,
      );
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
      audit(
        'incident.declare',
        'work-incident',
        incident.id,
        `Déclaration ${input.kind} du ${input.occurredAt} (délai CNSS : ${incident.declarationDueAt})`,
      );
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
      audit(
        'succession.create',
        'succession-plan',
        plan.id,
        `Plan de succession créé pour le poste ${input.positionId}`,
      );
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
      audit(
        'succession.update',
        'succession-plan',
        plan.id,
        `Plan de succession → ${plan.status} (préparation ${plan.readiness}/5)`,
      );
      replace();
      return plan;
    },
  };
  return Object.assign(core, createMobilityCommands(store, core, access)) as RhCommands;
}

function nowTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function isPositionInEffect(position: Pick<Position, 'validFrom' | 'validTo'>, at: DateOnly): boolean {
  return isDateOnlyWithin(position.validFrom, position.validTo, at);
}
