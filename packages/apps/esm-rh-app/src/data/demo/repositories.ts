import {
  assertValidDimensionSnapshot,
  canAssignDimensionAt,
  dimensionAncestorsAt,
  dimensionById,
  dimensionChildrenAt,
  dimensionPathAt,
  dimensionTreeAt,
  isDimensionInEffectAt,
  parseDimensionSnapshot,
  templateById,
  type DimensionSnapshot,
  type DimensionTemplate,
  type OrganizationDimension,
} from '../../domain/dimensions';
import {
  isAssignmentInEffectAt,
  isEmploymentInEffectAt,
  isMandateInEffectAt,
  occupancyAt,
  personDisplayName,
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
} from '../../domain/hr';
import { isDateOnlyWithin, todayDateOnly, type DateOnly } from '../../domain/dates';
import type { Holiday, LeaveAllocation, LeaveRequest, LeaveRequestStatus, LeaveType } from '../../domain/leave';
import {
  computeAttendanceAt,
  datesInMonthRange,
  isShiftAssignmentInEffectAt,
  type AttendanceRecord,
  type Checkin,
  type ShiftAssignment,
  type ShiftType,
} from '../../domain/attendance';
import {
  comparePresenceEvents,
  presenceCheckins,
  type PresenceEvent,
  type PresenceEventKind,
  type PresenceEventStatus,
  type PresenceSource,
  type PresenceSourceKind,
} from '../../domain/presence';
import type {
  ApplicationStage,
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
import type { AuditEvent } from '../../domain/policies';
import { notFound } from '../../domain/errors';
import type {
  AssignmentRepository,
  AttendanceRepository,
  CheckinRepository,
  DimensionQuery,
  DimensionRepository,
  EmploymentRepository,
  HolidayRepository,
  JobEmploymentRepository,
  JobFunctionRepository,
  JobRepository,
  LeaveAllocationRepository,
  LeaveRequestRepository,
  LeaveTypeRepository,
  MandateRepository,
  PageQuery,
  Paged,
  PersonRepository,
  PositionEmploymentRepository,
  PositionListItem,
  PositionQuery,
  PositionRepository,
  PresenceEventRepository,
  PresenceSourceRepository,
  RhRepositories,
  ShiftAssignmentRepository,
  ShiftTypeRepository,
  AttendanceRequestRepository,
  OvertimeRequestRepository,
  CertificationRepository,
  ExpenseClaimRepository,
  HrDocumentRepository,
  RelationCaseRepository,
  AuditEventRepository,
  EmploymentAmendmentRepository,
  WorkIncidentRepository,
  SuccessionPlanRepository,
  EvaluationRepository,
  ObjectiveRepository,
  ReviewCycleRepository,
  SkillRepository,
  JobApplicationRepository,
  JobOpeningRepository,
  JourneyTaskRepository,
  AccessPolicy,
} from '../ports';
import rawSnapshot from './dimensions.snapshot.json';
import type { DemoRhStore } from './store';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

function sleep(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

function paginate<T>(items: T[], query: PageQuery = {}): Paged<T> {
  const page = Math.max(1, query.page ?? DEFAULT_PAGE);
  const pageSize = Math.max(1, query.pageSize ?? DEFAULT_PAGE_SIZE);
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page,
    pageSize,
    total: items.length,
  };
}

function matchesSearch(values: Array<string | undefined>, search?: string): boolean {
  if (!search?.trim()) return true;
  const needle = search.trim().toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
}

function loadSnapshot(): DimensionSnapshot {
  const snapshot = parseDimensionSnapshot(rawSnapshot);
  assertValidDimensionSnapshot(snapshot);
  return snapshot;
}

export function createDemoRepositories(store: DemoRhStore, latencyMs = 0, access?: AccessPolicy): RhRepositories {
  const snapshot = loadSnapshot();
  const delay = () => sleep(latencyMs);
  const state = () => store.getState();
  // Les dossiers relations confidentiels ne sont visibles que par les rôles
  // habilités à les administrer (gestion RH) — jamais par manager, auditeur,
  // recruteur ou salarié.
  const canSeeConfidential = (): boolean => {
    if (!access) return true;
    const role = access.role();
    return role === 'hr-manager' || role === 'hr-responsible';
  };

  const dimensions: DimensionRepository = {
    async snapshot() {
      await delay();
      return snapshot;
    },
    async templates(query = {}) {
      await delay();
      const items = snapshot.templates.filter((template) =>
        matchesSearch([template.code, template.name], query.search),
      );
      return paginate(items, query);
    },
    async dimensions(query: DimensionQuery = {}) {
      await delay();
      const at = query.at ?? query.assignableAt;
      const templateCode = query.templateCode;
      const template = templateCode ? snapshot.templates.find((item) => item.code === templateCode) : undefined;
      const items = snapshot.dimensions.filter((dimension) => {
        if (template && dimension.templateId !== template.id) return false;
        if (query.templateId && dimension.templateId !== query.templateId) return false;
        if (query.status && dimension.status !== query.status) return false;
        if (query.legalEmployer !== undefined && dimension.isLegalEmployer !== query.legalEmployer) return false;
        if (at && !isDimensionInEffectAt(dimension, at)) return false;
        if (query.assignableAt) {
          const check = canAssignDimensionAt(snapshot, dimension.id, query.assignableAt);
          if (!check.allowed) return false;
        }
        return matchesSearch([dimension.code, dimension.name], query.search);
      });
      return paginate(items, query);
    },
    async getDimension(id: string) {
      await delay();
      const dimension = dimensionById(snapshot, id);
      if (!dimension) throw notFound('Dimension', id);
      return dimension;
    },
    async ancestors(id: string, at?: DateOnly) {
      await delay();
      if (!dimensionById(snapshot, id)) throw notFound('Dimension', id);
      return dimensionAncestorsAt(snapshot, id, at ?? todayDateOnly());
    },
    async children(id: string, at?: DateOnly) {
      await delay();
      if (!dimensionById(snapshot, id)) throw notFound('Dimension', id);
      return dimensionChildrenAt(snapshot, id, at ?? todayDateOnly());
    },
    async path(id: string, at?: DateOnly) {
      await delay();
      if (!dimensionById(snapshot, id)) throw notFound('Dimension', id);
      return dimensionPathAt(snapshot, id, at ?? todayDateOnly());
    },
    async tree(at?: DateOnly) {
      await delay();
      return dimensionTreeAt(snapshot, at ?? todayDateOnly());
    },
    async canAssignAt(id: string, at?: DateOnly) {
      await delay();
      const check = canAssignDimensionAt(snapshot, id, at ?? todayDateOnly());
      return { allowed: check.allowed, reason: check.allowed ? undefined : check.reason };
    },
  };

  const persons: PersonRepository = {
    async list(query = {}) {
      await delay();
      const items = state().persons.filter((person) => {
        if (query.status && person.status !== query.status) return false;
        return matchesSearch(
          [personDisplayName(person), person.matricule, person.email, person.firstName, person.lastName],
          query.search,
        );
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const person = state().persons.find((item) => item.id === id);
      if (!person) throw notFound('Personne', id);
      return person;
    },
  };

  const employments: EmploymentRepository = {
    async list(query = {}) {
      await delay();
      const current = state();
      const personById = new Map(current.persons.map((person) => [person.id, person]));
      const items = current.employments.filter((employment) => {
        if (query.personId && employment.personId !== query.personId) return false;
        if (query.status && employment.status !== query.status) return false;
        if (query.at && !isEmploymentInEffectAt(employment, query.at)) return false;
        if (query.search) {
          const person = personById.get(employment.personId);
          const haystack = [
            person ? personDisplayName(person) : undefined,
            person?.matricule,
            employment.positionTitle,
            employment.contractType,
          ];
          const needle = query.search.trim().toLowerCase();
          if (!haystack.some((value) => value?.toLowerCase().includes(needle))) return false;
        }
        return true;
      });
      return paginate(items, query);
    },
    async listByPerson(personId: string, at?: DateOnly) {
      await delay();
      const items = state().employments.filter((employment) => employment.personId === personId);
      return at ? items.filter((employment) => isEmploymentInEffectAt(employment, at)) : items;
    },
    async get(id: string) {
      await delay();
      const employment = state().employments.find((item) => item.id === id);
      if (!employment) throw notFound('Emploi', id);
      return employment;
    },
  };

  const jobs: JobRepository = {
    async list(query = {}) {
      await delay();
      const items = state().jobs.filter((job) => {
        if (query.active !== undefined && job.active !== query.active) return false;
        return matchesSearch([job.code, job.name, job.family], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const job = state().jobs.find((item) => item.id === id);
      if (!job) throw notFound('Métier', id);
      return job;
    },
  };

  const jobFunctions: JobFunctionRepository = {
    async list(query = {}) {
      await delay();
      const items = state().jobFunctions.filter((fn) => {
        if (query.active !== undefined && fn.active !== query.active) return false;
        return matchesSearch([fn.code, fn.name, fn.description], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const fn = state().jobFunctions.find((item) => item.id === id);
      if (!fn) throw notFound('Fonction', id);
      return fn;
    },
  };

  const jobEmployments: JobEmploymentRepository = {
    async listByJob(jobId: string) {
      await delay();
      return state().jobEmployments.filter((item) => item.jobId === jobId);
    },
    async listByFunction(functionId: string) {
      await delay();
      return state().jobEmployments.filter((item) => item.functionId === functionId);
    },
  };

  const positionEmployments: PositionEmploymentRepository = {
    async list(query = {}) {
      await delay();
      return paginate(state().positionEmployments, query);
    },
    async listByPosition(positionId: string) {
      await delay();
      return state().positionEmployments.filter((item) => item.positionId === positionId);
    },
    async listByFunction(functionId: string) {
      await delay();
      return state().positionEmployments.filter((item) => item.functionId === functionId);
    },
  };

  const positions: PositionRepository = {
    async list(query: PositionQuery = {}) {
      await delay();
      const at = query.at ?? todayDateOnly();
      const current = state();
      const items = current.positions
        .filter((position) => {
          if (query.dimensionId && position.dimensionId !== query.dimensionId) return false;
          if (query.jobId && position.jobId !== query.jobId) return false;
          if (!matchesSearch([position.code, position.title], query.search)) return false;
          const inEffect = isEmploymentLikeInEffect(position.validFrom, position.validTo, at);
          if (!inEffect) return false;
          const occupancy = occupancyAt(current.assignments, current.employments, current.persons, position.id, at);
          if (query.vacantOnly && !occupancy.vacant) return false;
          return true;
        })
        .map((position) => ({
          ...position,
          occupancy: occupancyAt(current.assignments, current.employments, current.persons, position.id, at),
        }));
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const position = state().positions.find((item) => item.id === id);
      if (!position) throw notFound('Poste', id);
      return position;
    },
    async occupancy(id: string, at?: DateOnly) {
      await delay();
      const current = state();
      if (!current.positions.some((position) => position.id === id)) throw notFound('Poste', id);
      return occupancyAt(current.assignments, current.employments, current.persons, id, at ?? todayDateOnly());
    },
  };

  const assignments: AssignmentRepository = {
    async list(query = {}) {
      await delay();
      const items = state().assignments.filter((assignment) => {
        if (query.employmentId && assignment.employmentId !== query.employmentId) return false;
        if (query.positionId && assignment.positionId !== query.positionId) return false;
        if (query.at && !isAssignmentInEffectAt(assignment, query.at)) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string, at?: DateOnly) {
      await delay();
      const items = state().assignments.filter((assignment) => assignment.employmentId === employmentId);
      return at ? items.filter((assignment) => isAssignmentInEffectAt(assignment, at)) : items;
    },
    async listByPosition(positionId: string, at?: DateOnly) {
      await delay();
      const items = state().assignments.filter((assignment) => assignment.positionId === positionId);
      return at ? items.filter((assignment) => isAssignmentInEffectAt(assignment, at)) : items;
    },
    async get(id: string) {
      await delay();
      const assignment = state().assignments.find((item) => item.id === id);
      if (!assignment) throw notFound('Affectation', id);
      return assignment;
    },
  };

  const mandates: MandateRepository = {
    async list(query = {}) {
      await delay();
      const items = state().mandates.filter((mandate) => {
        if (query.employmentId && mandate.employmentId !== query.employmentId) return false;
        if (query.dimensionId && mandate.dimensionId !== query.dimensionId) return false;
        if (query.at && !isMandateInEffectAt(mandate, query.at)) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string, at?: DateOnly) {
      await delay();
      const items = state().mandates.filter((mandate) => mandate.employmentId === employmentId);
      return at ? items.filter((mandate) => isMandateInEffectAt(mandate, at)) : items;
    },
    async listByDimension(dimensionId: string, at?: DateOnly) {
      await delay();
      const items = state().mandates.filter((mandate) => mandate.dimensionId === dimensionId);
      return at ? items.filter((mandate) => isMandateInEffectAt(mandate, at)) : items;
    },
    async get(id: string) {
      await delay();
      const mandate = state().mandates.find((item) => item.id === id);
      if (!mandate) throw notFound('Mandat', id);
      return mandate;
    },
  };

  const leaveTypes: LeaveTypeRepository = {
    async list(query = {}) {
      await delay();
      const items = state().leaveTypes.filter((leaveType) => {
        if (query.active !== undefined && leaveType.active !== query.active) return false;
        return matchesSearch([leaveType.code, leaveType.name], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const leaveType = state().leaveTypes.find((item) => item.id === id);
      if (!leaveType) throw notFound('Type de congé', id);
      return leaveType;
    },
  };

  const leaveAllocations: LeaveAllocationRepository = {
    async list(query = {}) {
      await delay();
      const at = query.at;
      const items = state().leaveAllocations.filter((allocation) => {
        if (query.employmentId && allocation.employmentId !== query.employmentId) return false;
        if (query.leaveTypeId && allocation.leaveTypeId !== query.leaveTypeId) return false;
        if (at && !isDateOnlyWithin(allocation.fromDate, allocation.toDate, at)) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string, at?: DateOnly) {
      await delay();
      const items = state().leaveAllocations.filter((allocation) => allocation.employmentId === employmentId);
      return at ? items.filter((allocation) => isDateOnlyWithin(allocation.fromDate, allocation.toDate, at)) : items;
    },
  };

  const leaveRequests: LeaveRequestRepository = {
    async list(query = {}) {
      await delay();
      const current = state();
      const employmentById = new Map(current.employments.map((employment) => [employment.id, employment]));
      const personById = new Map(current.persons.map((person) => [person.id, person]));
      const items = current.leaveRequests.filter((request) => {
        if (query.employmentId && request.employmentId !== query.employmentId) return false;
        if (query.leaveTypeId && request.leaveTypeId !== query.leaveTypeId) return false;
        if (query.status && request.status !== query.status) return false;
        if (query.approverEmploymentId && request.approverEmploymentId !== query.approverEmploymentId) return false;
        if (query.search) {
          const employment = employmentById.get(request.employmentId);
          const person = employment ? personById.get(employment.personId) : undefined;
          const haystack = [person ? personDisplayName(person) : undefined, employment?.positionTitle, request.reason];
          const needle = query.search.trim().toLowerCase();
          if (!haystack.some((value) => value?.toLowerCase().includes(needle))) return false;
        }
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().leaveRequests.filter((request) => request.employmentId === employmentId);
    },
    async listPendingForApprover(approverEmploymentId: string) {
      await delay();
      return state().leaveRequests.filter(
        (request) => request.status === 'PENDING' && request.approverEmploymentId === approverEmploymentId,
      );
    },
    async get(id: string) {
      await delay();
      const request = state().leaveRequests.find((item) => item.id === id);
      if (!request) throw notFound('Demande de congé', id);
      return request;
    },
  };

  const holidays: HolidayRepository = {
    async list(query = {}) {
      await delay();
      const items = state().holidays.filter((holiday) => {
        if (query.from && holiday.date < query.from) return false;
        if (query.to && holiday.date > query.to) return false;
        return matchesSearch([holiday.name], query.search);
      });
      return paginate(items, query);
    },
    async listBetween(fromDate: DateOnly, toDate: DateOnly) {
      await delay();
      return state().holidays.filter((holiday) => holiday.date >= fromDate && holiday.date <= toDate);
    },
  };

  const shiftTypes: ShiftTypeRepository = {
    async list(query = {}) {
      await delay();
      const items = state().shiftTypes.filter((shiftType) => {
        if (query.active !== undefined && shiftType.active !== query.active) return false;
        return matchesSearch([shiftType.code, shiftType.name], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const shiftType = state().shiftTypes.find((item) => item.id === id);
      if (!shiftType) throw notFound('Créneau horaire', id);
      return shiftType;
    },
  };

  const shiftAssignments: ShiftAssignmentRepository = {
    async list(query = {}) {
      await delay();
      const items = state().shiftAssignments.filter((assignment) => {
        if (query.employmentId && assignment.employmentId !== query.employmentId) return false;
        if (query.shiftTypeId && assignment.shiftTypeId !== query.shiftTypeId) return false;
        if (query.at && !isShiftAssignmentInEffectAt(assignment, query.at)) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string, at?: DateOnly) {
      await delay();
      const items = state().shiftAssignments.filter((assignment) => assignment.employmentId === employmentId);
      return at ? items.filter((assignment) => isShiftAssignmentInEffectAt(assignment, at)) : items;
    },
    async get(id: string) {
      await delay();
      const assignment = state().shiftAssignments.find((item) => item.id === id);
      if (!assignment) throw notFound('Affectation d’horaire', id);
      return assignment;
    },
  };

  const checkins: CheckinRepository = {
    async list(query = {}) {
      await delay();
      // Les pointages sont une projection des événements de présence
      // consolidés — jamais stockés à part.
      const items = presenceCheckins(state().presenceEvents, state().presenceSources).filter((checkin) => {
        if (query.employmentId && checkin.employmentId !== query.employmentId) return false;
        if (query.from && checkin.at < query.from) return false;
        if (query.to && checkin.at > query.to) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return presenceCheckins(state().presenceEvents, state().presenceSources).filter(
        (checkin) => checkin.employmentId === employmentId,
      );
    },
  };

  const presenceSources: PresenceSourceRepository = {
    async list(query = {}) {
      await delay();
      const items = state().presenceSources.filter((source) => {
        if (query.kind && source.kind !== query.kind) return false;
        if (query.active !== undefined && source.active !== query.active) return false;
        return matchesSearch([source.name, source.code, source.location ?? ''], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const source = state().presenceSources.find((item) => item.id === id);
      if (!source) throw notFound('Source de présence', id);
      return source;
    },
  };

  const presenceEvents: PresenceEventRepository = {
    async list(query = {}) {
      await delay();
      const items = state()
        .presenceEvents.filter((event) => {
          if (query.employmentId && event.employmentId !== query.employmentId) return false;
          if (query.sourceId && event.sourceId !== query.sourceId) return false;
          if (query.kind && event.kind !== (query.kind as PresenceEventKind)) return false;
          if (query.status && event.status !== (query.status as PresenceEventStatus)) return false;
          if (query.recordedByEmploymentId && event.recordedByEmploymentId !== query.recordedByEmploymentId) {
            return false;
          }
          if (query.from && event.occurredAt < query.from) return false;
          if (query.to && event.occurredAt > query.to) return false;
          return true;
        })
        .sort(comparePresenceEvents);
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string, from?: string, to?: string) {
      await delay();
      return state()
        .presenceEvents.filter(
          (event) =>
            event.employmentId === employmentId &&
            (!from || event.occurredAt >= from) &&
            (!to || event.occurredAt <= to),
        )
        .sort(comparePresenceEvents);
    },
    async get(id: string) {
      await delay();
      const event = state().presenceEvents.find((item) => item.id === id);
      if (!event) throw notFound('Événement de présence', id);
      return event;
    },
  };

  const attendances: AttendanceRepository = {
    async list(query) {
      await delay();
      const current = state();
      const dates = datesInMonthRange(query.from, query.to);
      const employmentIds = query.employmentId
        ? [query.employmentId]
        : current.employments.map((employment) => employment.id);
      const ctx = {
        shiftTypes: current.shiftTypes,
        shiftAssignments: current.shiftAssignments,
        checkins: presenceCheckins(current.presenceEvents, current.presenceSources),
        leaveRequests: current.leaveRequests,
        holidays: current.holidays,
        employments: current.employments,
      };
      const records: AttendanceRecord[] = [];
      for (const employmentId of employmentIds) {
        for (const date of dates) {
          const record = computeAttendanceAt(employmentId, date, ctx);
          if (record) records.push(record);
        }
      }
      return records;
    },
    async get(employmentId: string, date: DateOnly) {
      await delay();
      const current = state();
      return computeAttendanceAt(employmentId, date, {
        shiftTypes: current.shiftTypes,
        shiftAssignments: current.shiftAssignments,
        checkins: presenceCheckins(current.presenceEvents, current.presenceSources),
        leaveRequests: current.leaveRequests,
        holidays: current.holidays,
        employments: current.employments,
      });
    },
  };

  const attendanceRequests: AttendanceRequestRepository = {
    async list(query = {}) {
      await delay();
      const items = state().attendanceRequests.filter((request) => {
        if (query.employmentId && request.employmentId !== query.employmentId) return false;
        if (query.status && request.status !== query.status) return false;
        return matchesSearch([request.note ?? '', request.date], query.search);
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().attendanceRequests.filter((request) => request.employmentId === employmentId);
    },
    async get(id: string) {
      await delay();
      const request = state().attendanceRequests.find((item) => item.id === id);
      if (!request) throw notFound('Demande de pointage', id);
      return request;
    },
  };

  const overtimeRequests: OvertimeRequestRepository = {
    async list(query = {}) {
      await delay();
      const items = state().overtimeRequests.filter((request) => {
        if (query.employmentId && request.employmentId !== query.employmentId) return false;
        if (query.status && request.status !== query.status) return false;
        return matchesSearch([request.reason ?? '', request.date], query.search);
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().overtimeRequests.filter((request) => request.employmentId === employmentId);
    },
    async get(id: string) {
      await delay();
      const request = state().overtimeRequests.find((item) => item.id === id);
      if (!request) throw notFound('Demande d’heures supplémentaires', id);
      return request;
    },
  };

  const openings: JobOpeningRepository = {
    async list(query = {}) {
      await delay();
      const items = state().openings.filter((opening) => {
        if (query.status && opening.status !== query.status) return false;
        if (query.positionId && opening.positionId !== query.positionId) return false;
        if (query.dimensionId) {
          const position = state().positions.find((item) => item.id === opening.positionId);
          if (position?.dimensionId !== query.dimensionId) return false;
        }
        return matchesSearch([opening.code, opening.title], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const opening = state().openings.find((item) => item.id === id);
      if (!opening) throw notFound('Offre', id);
      return opening;
    },
  };

  const applications: JobApplicationRepository = {
    async list(query = {}) {
      await delay();
      const items = state().applications.filter((application) => {
        if (query.openingId && application.openingId !== query.openingId) return false;
        if (query.stage && application.stage !== query.stage) return false;
        if (!matchesSearch([application.firstName, application.lastName, application.email], query.search))
          return false;
        return true;
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const application = state().applications.find((item) => item.id === id);
      if (!application) throw notFound('Candidature', id);
      return application;
    },
  };

  const journeyTasks: JourneyTaskRepository = {
    async list(query = {}) {
      await delay();
      const items = state().journeyTasks.filter((task) => {
        if (query.employmentId && task.employmentId !== query.employmentId) return false;
        if (query.kind && task.kind !== query.kind) return false;
        if (query.status && task.status !== query.status) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().journeyTasks.filter((task) => task.employmentId === employmentId);
    },
    async get(id: string) {
      await delay();
      const task = state().journeyTasks.find((item) => item.id === id);
      if (!task) throw notFound('Tâche de parcours', id);
      return task;
    },
  };

  const expenseClaims: ExpenseClaimRepository = {
    async list(query = {}) {
      await delay();
      const items = state().expenseClaims.filter((claim) => {
        if (query.employmentId && claim.employmentId !== query.employmentId) return false;
        if (query.status && claim.status !== query.status) return false;
        return matchesSearch([claim.label, claim.kind], query.search);
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().expenseClaims.filter((item) => item.employmentId === employmentId);
    },
    async get(id: string) {
      await delay();
      const claim = state().expenseClaims.find((item) => item.id === id);
      if (!claim) throw notFound('Note de frais', id);
      return claim;
    },
  };

  const hrDocuments: HrDocumentRepository = {
    async list(query = {}) {
      await delay();
      const items = state().hrDocuments.filter((document) => {
        if (query.personId && document.personId !== query.personId) return false;
        if (query.employmentId && document.employmentId !== query.employmentId) return false;
        if (query.kind && document.kind !== query.kind) return false;
        return matchesSearch([document.title, document.reference], query.search);
      });
      return paginate(items, query);
    },
    async listByPerson(personId: string) {
      await delay();
      return state().hrDocuments.filter((item) => item.personId === personId);
    },
    async get(id: string) {
      await delay();
      const document = state().hrDocuments.find((item) => item.id === id);
      if (!document) throw notFound('Document', id);
      return document;
    },
  };

  const relationCases: RelationCaseRepository = {
    async list(query = {}) {
      await delay();
      const items = state().relationCases.filter((relationCase) => {
        if (relationCase.confidential && !canSeeConfidential()) return false;
        if (query.personId && relationCase.personId !== query.personId) return false;
        if (query.kind && relationCase.kind !== query.kind) return false;
        if (query.status && relationCase.status !== query.status) return false;
        if (query.confidential !== undefined && relationCase.confidential !== query.confidential) return false;
        return matchesSearch([relationCase.subject, relationCase.description], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const relationCase = state().relationCases.find((item) => item.id === id);
      if (!relationCase) throw notFound('Dossier relation', id);
      if (relationCase.confidential && !canSeeConfidential()) throw notFound('Dossier relation', id);
      return relationCase;
    },
  };

  const auditEvents: AuditEventRepository = {
    async list(query = {}) {
      await delay();
      const items = state().auditEvents.filter((event) => {
        if (query.entityType && event.entityType !== query.entityType) return false;
        if (query.entityId && event.entityId !== query.entityId) return false;
        if (query.actorEmploymentId && event.actorEmploymentId !== query.actorEmploymentId) return false;
        return matchesSearch([event.action, event.summary], query.search);
      });
      return paginate(items, query);
    },
    async listByEntity(entityType: string, entityId: string) {
      await delay();
      return state().auditEvents.filter((item) => item.entityType === entityType && item.entityId === entityId);
    },
  };

  const employmentAmendments: EmploymentAmendmentRepository = {
    async list(query = {}) {
      await delay();
      const items = state().employmentAmendments.filter((amendment) => {
        if (query.employmentId && amendment.employmentId !== query.employmentId) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByEmployment(employmentId: string) {
      await delay();
      return state().employmentAmendments.filter((item) => item.employmentId === employmentId);
    },
  };

  const workIncidents: WorkIncidentRepository = {
    async list(query = {}) {
      await delay();
      const items = state().workIncidents.filter((incident) => {
        if (query.employmentId && incident.employmentId !== query.employmentId) return false;
        if (query.kind && incident.kind !== query.kind) return false;
        if (query.status && incident.status !== query.status) return false;
        return matchesSearch([incident.description], query.search);
      });
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const incident = state().workIncidents.find((item) => item.id === id);
      if (!incident) throw notFound('Incident du travail', id);
      return incident;
    },
  };

  const successionPlans: SuccessionPlanRepository = {
    async list(query = {}) {
      await delay();
      const items = state().successionPlans.filter((plan) => {
        if (query.positionId && plan.positionId !== query.positionId) return false;
        if (query.status && plan.status !== query.status) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByPosition(positionId: string) {
      await delay();
      return state().successionPlans.filter((item) => item.positionId === positionId);
    },
    async get(id: string) {
      await delay();
      const plan = state().successionPlans.find((item) => item.id === id);
      if (!plan) throw notFound('Plan de succession', id);
      return plan;
    },
  };

  const reviewCycles: ReviewCycleRepository = {
    async list(query = {}) {
      await delay();
      const items = state().reviewCycles.filter((cycle) => !query.status || cycle.status === query.status);
      return paginate(items, query);
    },
    async get(id: string) {
      await delay();
      const cycle = state().reviewCycles.find((item) => item.id === id);
      if (!cycle) throw notFound('Cycle d’évaluation', id);
      return cycle;
    },
  };

  const objectives: ObjectiveRepository = {
    async list(query = {}) {
      await delay();
      const items = state().objectives.filter((objective) => {
        if (query.cycleId && objective.cycleId !== query.cycleId) return false;
        if (query.employmentId && objective.employmentId !== query.employmentId) return false;
        if (query.status && objective.status !== query.status) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByCycle(cycleId: string) {
      await delay();
      return state().objectives.filter((item) => item.cycleId === cycleId);
    },
    async get(id: string) {
      await delay();
      const objective = state().objectives.find((item) => item.id === id);
      if (!objective) throw notFound('Objectif', id);
      return objective;
    },
  };

  const evaluations: EvaluationRepository = {
    async list(query = {}) {
      await delay();
      const items = state().evaluations.filter((evaluation) => {
        if (query.cycleId && evaluation.cycleId !== query.cycleId) return false;
        if (query.employmentId && evaluation.employmentId !== query.employmentId) return false;
        if (query.status && evaluation.status !== query.status) return false;
        return true;
      });
      return paginate(items, query);
    },
    async listByCycle(cycleId: string) {
      await delay();
      return state().evaluations.filter((item) => item.cycleId === cycleId);
    },
    async get(id: string) {
      await delay();
      const evaluation = state().evaluations.find((item) => item.id === id);
      if (!evaluation) throw notFound('Évaluation', id);
      return evaluation;
    },
  };

  const skills: SkillRepository = {
    async list(query = {}) {
      await delay();
      const items = state().skills.filter((skill) => !query.personId || skill.personId === query.personId);
      return paginate(items, query);
    },
    async listByPerson(personId: string) {
      await delay();
      return state().skills.filter((item) => item.personId === personId);
    },
    async get(id: string) {
      await delay();
      const skill = state().skills.find((item) => item.id === id);
      if (!skill) throw notFound('Compétence', id);
      return skill;
    },
  };

  const certifications: CertificationRepository = {
    async list(query = {}) {
      await delay();
      const items = state().certifications.filter(
        (certification) => !query.personId || certification.personId === query.personId,
      );
      return paginate(items, query);
    },
    async listByPerson(personId: string) {
      await delay();
      return state().certifications.filter((item) => item.personId === personId);
    },
    async get(id: string) {
      await delay();
      const certification = state().certifications.find((item) => item.id === id);
      if (!certification) throw notFound('Certification', id);
      return certification;
    },
  };

  return {
    dimensions,
    persons,
    employments,
    jobs,
    jobFunctions,
    jobEmployments,
    positionEmployments,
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
    presenceSources,
    presenceEvents,
    attendances,
    openings,
    applications,
    journeyTasks,
    attendanceRequests,
    overtimeRequests,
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

function isEmploymentLikeInEffect(start: string, end: string | null, at: DateOnly): boolean {
  return isDateOnlyWithin(start, end, at);
}
