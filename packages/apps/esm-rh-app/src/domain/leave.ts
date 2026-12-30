import type { RequestStep } from './workflow';
import { compareDateOnly, isDateOnly, isDateOnlyWithin, type DateOnly } from './dates';
import {
  isAssignmentInEffectAt,
  isEmploymentInEffectAt,
  isMandateInEffectAt,
  occupancyAt,
  type Assignment,
  type Employment,
  type Mandate,
  type Person,
  type Position,
} from './hr';
import { dimensionAncestorsAt, type DimensionSnapshot, type OrganizationDimension } from './dimensions';
import { conflict, validation } from './errors';

// -----------------------------------------------------------------------------
// Congés — types et règles métier pures
// -----------------------------------------------------------------------------

export type LeaveRequestStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface LeaveType {
  id: string;
  code: string;
  name: string;
  /** Quota annuel indicatif (jours). */
  maxLeavesAllowed?: number;
  isLwp: boolean;
  allowNegative: boolean;
  includeHoliday: boolean;
  /** Délai minimal entre la demande et le début (jours calendaires). */
  applicableAfterDays?: number;
  maxContinuousDays?: number;
  /** Acquisition mensuelle de droits (jours ouvrables/mois) — ex. 2 j pour le CP gabonais. */
  accrualDaysPerMonth?: number;
  /** SLA de décision du valideur (jours calendaires) — au-delà, la demande est « en retard ». */
  approvalSlaDays?: number;
  /** Jours de repos (0 = dimanche … 6 = samedi) ; samedi et dimanche par défaut. */
  restDays?: number[];
  /** Le décompte suit les jours travaillés de l'horaire de la personne. */
  followSchedule?: boolean;
  /** `MONTHLY` : les droits s’acquièrent mois par mois au rythme `accrualDaysPerMonth`. */
  accrualMode?: AccrualMode;
  /** Portée par affectation : le solde suit la nouvelle affectation principale. */
  transferOnMove?: boolean;
  /** Jours non pris reportables sur la période suivante ; aucun report si absent. */
  carryForwardMax?: number;
  /** `PERSON` : un solde partagé entre tous les contrats de la personne. */
  scope?: LeaveScope;
  active: boolean;
}

export interface SeatTransfer {
  assignmentId: string;
  on: DateOnly;
}

/** Affectation qui porte l’élément à la date `at`. */
export function seatAt(item: { assignmentId?: string; transfers?: SeatTransfer[] }, at: DateOnly): string | undefined {
  const moved = (item.transfers ?? []).filter((t) => t.on <= at).sort((a, b) => b.on.localeCompare(a.on))[0];
  return moved?.assignmentId ?? item.assignmentId;
}

export type AccrualMode = 'UPFRONT' | 'MONTHLY';

export type LeaveScope = 'EMPLOYMENT' | 'PERSON' | 'ASSIGNMENT';

export interface Holiday {
  /** Calendrier propre à une Dimension ; absent = tout le monde. */
  dimensionId?: string;
  /** Chômé mais à récupérer. */
  recoverable?: boolean;
  /** Date à confirmer (observation lunaire). */
  provisional?: boolean;
  id: string;
  date: DateOnly;
  name: string;
}

export interface LeaveAllocation {
  id: string;
  employmentId: string;
  /** Renseignée quand le type de congé suit l’affectation. */
  assignmentId?: string;
  /** Mutations ayant déplacé ce droit ou ce congé, avec leur date. */
  transfers?: SeatTransfer[];
  leaveTypeId: string;
  fromDate: DateOnly;
  toDate: DateOnly;
  allocated: number;
  carryForward?: boolean;
  /** Part issue du report, disponible dès le début de la période. */
  carried?: number;
}

export interface LeaveRequest {
  id: string;
  employmentId: string;
  /** Renseignée quand le type de congé suit l’affectation. */
  assignmentId?: string;
  /** Mutations ayant déplacé ce droit ou ce congé, avec leur date. */
  transfers?: SeatTransfer[];
  leaveTypeId: string;
  fromDate: DateOnly;
  toDate: DateOnly;
  halfDay: boolean;
  halfDayDate?: DateOnly | null;
  totalDays: number;
  reason?: string;
  status: LeaveRequestStatus;
  approverEmploymentId?: string | null;
  /** Étapes figées à la création, selon le circuit alors en vigueur. */
  steps?: RequestStep[];
  currentStep?: number;
  decidedAt?: DateOnly | null;
  decisionComment?: string;
  createdAt: DateOnly;
}

export interface LeaveBalance {
  employmentId: string;
  /** Renseignée quand le type de congé suit l’affectation. */
  assignmentId?: string;
  leaveTypeId: string;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
}

// -- Jours ouvrés ------------------------------------------------------------

const DEFAULT_REST_DAYS = [0, 6];

/**
 * Nombre de jours de congé entre deux dates : hors week-ends ; les jours
 * fériés sont exclus sauf si `includeHoliday`. `halfDay` retire 0,5 jour.
 */
export function countLeaveDays(
  fromDate: DateOnly,
  toDate: DateOnly,
  holidays: Holiday[],
  options: {
    includeHoliday?: boolean;
    halfDay?: boolean;
    restDays?: number[];
    /** Jour travaillé selon l'horaire ; `undefined` = sans horaire, on retient les jours de repos. */
    workDay?: (date: DateOnly) => boolean | undefined;
  } = {},
): number {
  if (!isDateOnly(fromDate) || !isDateOnly(toDate)) return 0;
  if (compareDateOnly(fromDate, toDate) > 0) return 0;
  const holidayDates = new Set(holidays.map((holiday) => holiday.date));
  let days = 0;
  const cursor = new Date(`${fromDate}T00:00:00Z`);
  const end = new Date(`${toDate}T00:00:00Z`);
  while (cursor <= end) {
    const date = cursor.toISOString().slice(0, 10);
    const worked = options.workDay?.(date) ?? !(options.restDays ?? DEFAULT_REST_DAYS).includes(cursor.getUTCDay());
    const counted = worked && (options.includeHoliday || !holidayDates.has(date));
    if (counted) days += 1;
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return options.halfDay ? days - 0.5 : days;
}

// -- Soldes -------------------------------------------------------------------

function allocationActiveOn(allocation: LeaveAllocation, at: DateOnly): boolean {
  return isDateOnlyWithin(allocation.fromDate, allocation.toDate, at);
}

function requestDaysOverlap(request: LeaveRequest, fromDate: DateOnly, toDate: DateOnly): boolean {
  return compareDateOnly(request.fromDate, toDate) <= 0 && compareDateOnly(request.toDate, fromDate) >= 0;
}

/**
 * Soldes par emploi et type de congé à une date : alloué - consommé (approuvés)
 * - en attente. Une allocation couvre une période ; on prend la plus récente
 * couvrant `at`, sinon la dernière connue.
 */
export function leaveBalancesAt(
  allocations: LeaveAllocation[],
  requests: LeaveRequest[],
  employments: Employment[],
  at: DateOnly,
  leaveTypes: LeaveType[] = [],
): LeaveBalance[] {
  const result = new Map<string, LeaveBalance>();
  const employmentIds = new Set(employments.map((employment) => employment.id));

  for (const employmentId of employmentIds) {
    const shared = siblingEmployments(employments, employmentId);
    const typeIds = new Set(
      [...allocations, ...requests].filter((item) => shared.has(item.employmentId)).map((item) => item.leaveTypeId),
    );
    for (const leaveTypeId of typeIds) {
      const scope = leaveTypes.find((type) => type.id === leaveTypeId)?.scope;
      // Un solde par affectation quand le type la suit, un seul sinon.
      const assignmentIds =
        scope === 'ASSIGNMENT'
          ? new Set(
              [...allocations, ...requests]
                .filter((item) => item.employmentId === employmentId && item.leaveTypeId === leaveTypeId)
                .map((item) => seatAt(item, at)),
            )
          : new Set([undefined]);
      for (const assignmentId of assignmentIds) {
      const concerns = (item: { employmentId: string; assignmentId?: string; transfers?: SeatTransfer[] }) =>
        scope === 'PERSON'
          ? shared.has(item.employmentId)
          : item.employmentId === employmentId && (scope !== 'ASSIGNMENT' || seatAt(item, at) === assignmentId);
      const empAllocations = allocations.filter(concerns);
      let empRequests = requests.filter(concerns);
      if (![...empAllocations, ...empRequests].some((item) => item.leaveTypeId === leaveTypeId)) continue;
      const covering = empAllocations
        .filter((allocation) => allocation.leaveTypeId === leaveTypeId && allocationActiveOn(allocation, at))
        .sort((a, b) => compareDateOnly(b.fromDate, a.fromDate));
      const latest = covering[0] ?? empAllocations.filter((a) => a.leaveTypeId === leaveTypeId).sort((a, b) => compareDateOnly(b.toDate, a.toDate))[0];
      const type = leaveTypes.find((item) => item.id === leaveTypeId);
      const allocated = latest ? acquiredDays(type, latest, at) : 0;
      // Un droit ne porte que les congés de sa propre période.
      if (latest) empRequests = empRequests.filter((r) => isDateOnlyWithin(latest.fromDate, latest.toDate, r.fromDate));

      const used = empRequests
        .filter((request) => request.leaveTypeId === leaveTypeId && request.status === 'APPROVED')
        .reduce((sum, request) => sum + request.totalDays, 0);
      const pending = empRequests
        .filter((request) => request.leaveTypeId === leaveTypeId && request.status === 'PENDING')
        .reduce((sum, request) => sum + request.totalDays, 0);

      result.set(`${employmentId}:${leaveTypeId}:${assignmentId ?? ''}`, {
        employmentId,
        assignmentId,
        leaveTypeId,
        allocated,
        used,
        pending,
        remaining: allocated - used - pending,
      });
      }
    }
  }
  return [...result.values()];
}

/** Tous les contrats de la même personne, celui demandé compris. */
function siblingEmployments(employments: Employment[], employmentId: string): Set<string> {
  const personId = employments.find((item) => item.id === employmentId)?.personId;
  return new Set([employmentId, ...employments.filter((item) => item.personId === personId).map((item) => item.id)]);
}

/**
 * Jours à reporter sur une période commençant à `fromDate` : reste de la période
 * précédente, plafonné par la politique du type.
 */
export function carriedOverDays(
  leaveType: LeaveType,
  employmentId: string,
  fromDate: DateOnly,
  allocations: LeaveAllocation[],
  requests: LeaveRequest[],
  employments: Employment[],
  assignmentId?: string,
): number {
  const sameSeat = (item: { assignmentId?: string; transfers?: SeatTransfer[] }) =>
    leaveType.scope !== 'ASSIGNMENT' || seatAt(item, fromDate) === assignmentId;
  if (!leaveType.carryForwardMax) return 0;
  const owners = leaveType.scope === 'PERSON' ? siblingEmployments(employments, employmentId) : new Set([employmentId]);
  const previous = allocations
    .filter((a) => a.leaveTypeId === leaveType.id && owners.has(a.employmentId) && sameSeat(a) && compareDateOnly(a.toDate, fromDate) < 0)
    .sort((a, b) => compareDateOnly(b.toDate, a.toDate))[0];
  if (!previous) return 0;
  const taken = requests
    .filter(
      (r) =>
        r.leaveTypeId === leaveType.id &&
        owners.has(r.employmentId) &&
        sameSeat(r) &&
        (r.status === 'APPROVED' || r.status === 'PENDING') &&
        isDateOnlyWithin(previous.fromDate, previous.toDate, r.fromDate),
    )
    .reduce((sum, r) => sum + r.totalDays, 0);
  return Math.min(leaveType.carryForwardMax, Math.max(0, previous.allocated - taken));
}

/** Une période ne s’attribue qu’une fois par porteur du solde et par type. */
export function hasOverlappingAllocation(
  leaveType: LeaveType,
  period: { employmentId: string; assignmentId?: string; fromDate: DateOnly; toDate: DateOnly },
  allocations: LeaveAllocation[],
  employments: Employment[],
): boolean {
  const owners =
    leaveType.scope === 'PERSON' ? siblingEmployments(employments, period.employmentId) : new Set([period.employmentId]);
  return allocations.some(
    (a) =>
      a.leaveTypeId === leaveType.id &&
      owners.has(a.employmentId) &&
      (leaveType.scope !== 'ASSIGNMENT' || seatAt(a, period.fromDate) === period.assignmentId) &&
      compareDateOnly(a.fromDate, period.toDate) <= 0 &&
      compareDateOnly(period.fromDate, a.toDate) <= 0,
  );
}

/**
 * Droits disponibles au soir de `at`. En acquisition mensuelle, `allocated` est
 * le plafond de la période et un mois n’est crédité qu’une fois terminé.
 */
export function acquiredDays(leaveType: LeaveType | undefined, allocation: LeaveAllocation, at: DateOnly): number {
  const rate = leaveType?.accrualDaysPerMonth;
  if (leaveType?.accrualMode !== 'MONTHLY' || !rate) return allocation.allocated;
  const from = new Date(`${allocation.fromDate}T00:00:00Z`);
  const next = new Date(`${at}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const months =
    (next.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    next.getUTCMonth() -
    from.getUTCMonth() -
    (next.getUTCDate() < from.getUTCDate() ? 1 : 0);
  const carried = allocation.carried ?? 0;
  return carried + Math.min(allocation.allocated - carried, rate * Math.max(0, months));
}

// -- Validation des demandes --------------------------------------------------

export interface LeaveRequestCheck {
  allowed: boolean;
  reason?: 'NOT_FOUND' | 'NOT_EFFECTIVE' | 'INACTIVE_TYPE' | 'TOO_SOON' | 'TOO_LONG' | 'INSUFFICIENT_BALANCE' | 'OVERLAP';
  totalDays?: number;
}

/**
 * Vérifie une demande de congé : dates, type actif, délai, durée max, solde,
 * chevauchement avec une autre demande de même emploi.
 */
export function checkLeaveRequest(
  input: { employmentId: string; assignmentId?: string; leaveTypeId: string; fromDate: DateOnly; toDate: DateOnly; halfDay?: boolean; halfDayDate?: DateOnly | null },
  ctx: {
    employments: Employment[];
    leaveTypes: LeaveType[];
    allocations: LeaveAllocation[];
    requests: LeaveRequest[];
    holidays: Holiday[];
    today: DateOnly;
    workDay?: (date: DateOnly) => boolean | undefined;
  },
): LeaveRequestCheck {
  if (!isDateOnly(input.fromDate) || !isDateOnly(input.toDate)) {
    return { allowed: false, reason: 'NOT_FOUND' };
  }
  if (compareDateOnly(input.fromDate, input.toDate) > 0) {
    throw validation('toDate doit être postérieure ou égale à fromDate');
  }
  const employment = ctx.employments.find((item) => item.id === input.employmentId);
  if (!employment) return { allowed: false, reason: 'NOT_FOUND' };
  if (!isEmploymentInEffectAt(employment, input.fromDate)) return { allowed: false, reason: 'NOT_EFFECTIVE' };

  const leaveType = ctx.leaveTypes.find((item) => item.id === input.leaveTypeId);
  if (!leaveType || !leaveType.active) return { allowed: false, reason: 'INACTIVE_TYPE' };

  if (leaveType.applicableAfterDays && compareDateOnly(input.fromDate, addDays(ctx.today, leaveType.applicableAfterDays)) < 0) {
    return { allowed: false, reason: 'TOO_SOON' };
  }

  const totalDays = countLeaveDays(input.fromDate, input.toDate, ctx.holidays, {
    includeHoliday: leaveType.includeHoliday,
    halfDay: input.halfDay === true,
    restDays: leaveType.restDays,
    workDay: leaveType.followSchedule ? ctx.workDay : undefined,
  });
  if (totalDays <= 0) return { allowed: false, reason: 'NOT_FOUND' };
  if (leaveType.maxContinuousDays && totalDays > leaveType.maxContinuousDays) {
    return { allowed: false, reason: 'TOO_LONG', totalDays };
  }

  const balance = leaveBalancesAt(ctx.allocations, ctx.requests, ctx.employments, input.fromDate, ctx.leaveTypes)
    .find(
      (item) =>
        item.employmentId === input.employmentId &&
        item.leaveTypeId === input.leaveTypeId &&
        (leaveType.scope !== 'ASSIGNMENT' || item.assignmentId === input.assignmentId),
    );
  const remaining = balance?.remaining ?? 0;
  const wouldBeNegative = remaining - totalDays < -1e-9;
  if (wouldBeNegative && !leaveType.allowNegative) {
    return { allowed: false, reason: 'INSUFFICIENT_BALANCE', totalDays };
  }

  const overlap = ctx.requests.some(
    (request) =>
      (leaveType.scope === 'PERSON'
        ? siblingEmployments(ctx.employments, input.employmentId).has(request.employmentId)
        : request.employmentId === input.employmentId) &&
      (request.status === 'PENDING' || request.status === 'APPROVED' || request.status === 'DRAFT') &&
      requestDaysOverlap(request, input.fromDate, input.toDate),
  );
  if (overlap) return { allowed: false, reason: 'OVERLAP', totalDays };

  return { allowed: true, totalDays };
}

function addDays(date: DateOnly, days: number): DateOnly {
  const cursor = new Date(`${date}T00:00:00Z`);
  cursor.setUTCDate(cursor.getUTCDate() + days);
  return cursor.toISOString().slice(0, 10);
}

// -- Résolution du valideur (instructions §8) ---------------------------------

export interface ApproverContext {
  assignments: Assignment[];
  positions: Position[];
  employments: Employment[];
  persons: Person[];
  mandates: Mandate[];
  snapshot: DimensionSnapshot;
  at: DateOnly;
}

export interface ApproverResolution {
  /** Emploi du valideur retenu, `null` si aucun valideur trouvé. */
  approverEmploymentId: string | null;
  /** Comment le valideur a été trouvé — traçabilité. */
  via: 'supervision' | 'supervision-climb' | 'mandate' | 'none';
  /** Chaîne de supervision parcourue (codes poste). */
  chain: string[];
}

/**
 * Valideur par défaut d'une demande de congé :
 * 1. occupant du poste supérieur de l'affectation principale de l'emploi ;
 * 2. si ce poste est vacant, on remonte la chaîne de supervision ;
 * 3. sinon, on cherche un mandat `responsible` dans la Dimension du poste et
 *    ses ancêtres ;
 * 4. aucun valideur : blocage explicite (`approverEmploymentId: null`).
 */
export function resolveLeaveApprover(
  employmentId: string,
  ctx: ApproverContext,
): ApproverResolution {
  const empty: ApproverResolution = { approverEmploymentId: null, via: 'none', chain: [] };
  const employment = ctx.employments.find((item) => item.id === employmentId);
  if (!employment) return empty;

  // 1. Affectation principale de l'emploi à la date.
  const primary = ctx.assignments.find(
    (assignment) =>
      assignment.employmentId === employmentId &&
      assignment.kind === 'primary' &&
      isAssignmentInEffectAt(assignment, ctx.at),
  );
  if (!primary) {
    // Sans affectation principale : repli sur le mandat responsible de
    // l'employeur légal de l'emploi.
    return resolveByMandate(employment.legalEmployerDimensionId, employmentId, ctx, empty.chain);
  }

  const position = ctx.positions.find((item) => item.id === primary.positionId);
  if (!position) return empty;

  // 2. Chaîne de supervision : premier poste occupé au `at`.
  const chain: string[] = [];
  const seen = new Set<string>([position.id]);
  let currentReportsTo = position.reportsToPositionId ?? null;
  let climbed = false;
  while (currentReportsTo && !seen.has(currentReportsTo) && chain.length < 30) {
    seen.add(currentReportsTo);
    const supervisor = ctx.positions.find((item) => item.id === currentReportsTo);
    if (!supervisor) break;
    chain.push(supervisor.code);
    const occupancy = occupancyAt(ctx.assignments, ctx.employments, ctx.persons, supervisor.id, ctx.at);
    const holder = (occupancy.primaryOccupants[0] ?? occupancy.occupants[0]);
    if (holder && holder.employment.id !== employmentId) {
      return {
        approverEmploymentId: holder.employment.id,
        via: climbed ? 'supervision-climb' : 'supervision',
        chain,
      };
    }
    climbed = true;
    currentReportsTo = supervisor.reportsToPositionId ?? null;
  }

  // 3. Mandat `responsible` dans la Dimension du poste et ses ancêtres.
  return resolveByMandate(position.dimensionId, employmentId, ctx, chain);
}

function resolveByMandate(
  dimensionId: string,
  requesterEmploymentId: string,
  ctx: ApproverContext,
  chain: string[],
): ApproverResolution {
  const ancestors = dimensionAncestorsAt(ctx.snapshot, dimensionId, ctx.at);
  const scopeIds = new Set([dimensionId, ...ancestors.map((item) => item.id)]);
  const mandate = ctx.mandates
    .filter(
      (item) =>
        item.type === 'responsible' &&
        item.employmentId !== requesterEmploymentId &&
        scopeIds.has(item.dimensionId) &&
        isMandateInEffectAt(item, ctx.at) &&
        ctx.employments.some((employment) => employment.id === item.employmentId && isEmploymentInEffectAt(employment, ctx.at)),
    )
    .sort((a, b) => compareDateOnly(a.startDate, b.startDate))[0];
  if (mandate) {
    return { approverEmploymentId: mandate.employmentId, via: 'mandate', chain };
  }
  return { approverEmploymentId: null, via: 'none', chain };
}

// -- Commandes métier ---------------------------------------------------------

export function assertCanDecide(request: LeaveRequest, actorEmploymentId: string): void {
  if (request.status !== 'PENDING') {
    throw conflict('Cette demande a déjà été traitée');
  }
  if (request.approverEmploymentId && request.approverEmploymentId !== actorEmploymentId) {
    throw conflict('Vous n’êtes pas le valideur désigné de cette demande');
  }
  if (request.employmentId === actorEmploymentId) {
    throw conflict('Un employé ne peut pas valider sa propre demande');
  }
}
