import type { RequestStep } from './workflow';
import { compareDateOnly, isDateOnly, isWeekendDate, type DateOnly } from './dates';
import { isDateOnlyWithin } from './dates';
import { GABON_LABOR_RULES } from './policies';
import type { Employment } from './hr';
import { isEmploymentInEffectAt } from './hr';
import { conflict, validation } from './errors';
import type { Holiday, LeaveRequest } from './leave';

// -----------------------------------------------------------------------------
// Temps — types d'horaire, affectations d'horaire, pointages, présence
// -----------------------------------------------------------------------------

/** Heure murale `HH:MM` (24 h). */
export type WallTime = string;

export interface ShiftType {
  id: string;
  code: string;
  name: string;
  /** Début et fin au format HH:MM ; `endTime` peut être ≤ `startTime` (nuit). */
  startTime: WallTime;
  endTime: WallTime;
  /** Tolérance d'entrée en minutes. */
  lateGraceMinutes: number;
  /** Tolérance de sortie en minutes. */
  earlyGraceMinutes: number;
  active: boolean;
}

export interface ShiftAssignment {
  id: string;
  employmentId: string;
  shiftTypeId: string;
  startDate: DateOnly;
  endDate: DateOnly | null;
  status: 'ACTIVE' | 'ENDED' | 'CANCELLED';
}

export type CheckinLogType = 'IN' | 'OUT';

/** Pointage : `at` est un horodatage ISO local `YYYY-MM-DDTHH:MM`. */
export interface Checkin {
  id: string;
  employmentId: string;
  logType: CheckinLogType;
  at: string;
  deviceId?: string;
}

export type AttendanceStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'HALF_DAY'
  | 'ON_LEAVE'
  | 'HOLIDAY'
  | 'NOT_SCHEDULED';

export interface AttendanceRecord {
  employmentId: string;
  date: DateOnly;
  status: AttendanceStatus;
  shiftTypeId?: string;
  inTime?: string;
  outTime?: string;
  workedMinutes?: number;
  lateEntry: boolean;
  earlyExit: boolean;
}

// -- Helpers horaires ---------------------------------------------------------

export function isWallTime(value: unknown): value is WallTime {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isCheckinTimestamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function wallTimeToMinutes(time: WallTime): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Durée nominale du poste en minutes (gère le travail de nuit). */
export function shiftDurationMinutes(shift: Pick<ShiftType, 'startTime' | 'endTime'>): number {
  let duration = wallTimeToMinutes(shift.endTime) - wallTimeToMinutes(shift.startTime);
  if (duration <= 0) duration += 24 * 60;
  return duration;
}

function timestampToMinutes(at: string): number {
  const time = at.slice(11, 16);
  return wallTimeToMinutes(time);
}

// -- Pointages -----------------------------------------------------------------

export interface CheckinResult {
  checkin: Checkin;
  /** `true` si le pointage a fermé la journée (IN puis OUT appariés). */
  paired: boolean;
}

/**
 * Enregistre un pointage IN/OUT pour un emploi. Un OUT n'est accepté que s'il
 * existe un IN non apparié ; un IN est refusé si une journée est déjà ouverte.
 */
export function applyCheckin(
  checkins: Checkin[],
  input: { employmentId: string; logType: CheckinLogType; at: string; deviceId?: string },
  id: string,
): CheckinResult {
  if (!isCheckinTimestamp(input.at)) {
    throw validation('at doit être un horodatage AAAA-MM-JJTHH:MM');
  }
  const date = input.at.slice(0, 10);
  const dayCheckins = checkins
    .filter((item) => item.employmentId === input.employmentId && item.at.slice(0, 10) === date)
    .sort((a, b) => a.at.localeCompare(b.at));

  const openIn = dayCheckins.filter((item) => item.logType === 'IN');
  const openOut = dayCheckins.filter((item) => item.logType === 'OUT');
  const paired = Math.min(openIn.length, openOut.length);
  const hasOpen = openIn.length > paired;

  if (input.logType === 'IN' && hasOpen) {
    throw conflict('Une entrée est déjà ouverte pour cette journée');
  }
  if (input.logType === 'OUT' && !hasOpen) {
    throw conflict('Aucune entrée ouverte à clôturer pour cette journée');
  }

  const checkin: Checkin = {
    id,
    employmentId: input.employmentId,
    logType: input.logType,
    at: input.at,
    deviceId: input.deviceId,
  };
  return { checkin, paired: input.logType === 'OUT' };
}

// -- Affectation d'horaire ------------------------------------------------------

export function isShiftAssignmentInEffectAt(assignment: ShiftAssignment, at: DateOnly): boolean {
  if (assignment.status === 'CANCELLED') return false;
  if (assignment.status === 'ENDED' && assignment.endDate === null) return false;
  return isDateOnlyWithin(assignment.startDate, assignment.endDate, at);
}

export function shiftAssignmentAt(
  assignments: ShiftAssignment[],
  employmentId: string,
  at: DateOnly,
): ShiftAssignment | undefined {
  return assignments
    .filter(
      (assignment) =>
        assignment.employmentId === employmentId && isShiftAssignmentInEffectAt(assignment, at),
    )
    .sort((a, b) => compareDateOnly(b.startDate, a.startDate))[0];
}

// -- Présence calculée -----------------------------------------------------------

export interface AttendanceComputationContext {
  shiftTypes: ShiftType[];
  shiftAssignments: ShiftAssignment[];
  checkins: Checkin[];
  leaveRequests: LeaveRequest[];
  holidays: Holiday[];
  employments: Employment[];
}

function dayCheckins(checkins: Checkin[], employmentId: string, date: DateOnly): Checkin[] {
  return checkins
    .filter((item) => item.employmentId === employmentId && item.at.slice(0, 10) === date)
    .sort((a, b) => a.at.localeCompare(b.at));
}

/**
 * Calcule la présence d'un emploi à une date :
 * congé approuvé → ON_LEAVE ; férié → HOLIDAY ; pas d'horaire → NOT_SCHEDULED ;
 * sinon pointages appariés → PRESENT (+ late/early vs tolérances), IN sans OUT
 * → PRESENT partiel, rien → ABSENT.
 */
export function computeAttendanceAt(
  employmentId: string,
  date: DateOnly,
  ctx: AttendanceComputationContext,
): AttendanceRecord | null {
  const employment = ctx.employments.find((item) => item.id === employmentId);
  if (!employment || !isEmploymentInEffectAt(employment, date)) return null;

  const onLeave = ctx.leaveRequests.some(
    (request) =>
      request.employmentId === employmentId &&
      request.status === 'APPROVED' &&
      isDateOnlyWithin(request.fromDate, request.toDate, date),
  );
  if (onLeave) {
    return { employmentId, date, status: 'ON_LEAVE', lateEntry: false, earlyExit: false };
  }
  if (ctx.holidays.some((holiday) => holiday.date === date)) {
    return { employmentId, date, status: 'HOLIDAY', lateEntry: false, earlyExit: false };
  }

  const shiftAssignment = shiftAssignmentAt(ctx.shiftAssignments, employmentId, date);
  const shift = shiftAssignment
    ? ctx.shiftTypes.find((item) => item.id === shiftAssignment.shiftTypeId && item.active)
    : undefined;
  if (!shift) {
    return { employmentId, date, status: 'NOT_SCHEDULED', lateEntry: false, earlyExit: false };
  }

  const day = dayCheckins(ctx.checkins, employmentId, date);
  const ins = day.filter((item) => item.logType === 'IN');
  const outs = day.filter((item) => item.logType === 'OUT');
  const pairs = Math.min(ins.length, outs.length);

  if (pairs === 0 && ins.length === 0) {
    return { employmentId, date, status: 'ABSENT', shiftTypeId: shift.id, lateEntry: false, earlyExit: false };
  }

  const firstIn = ins[0];
  const lastOut = outs[outs.length - 1];
  const inTime = firstIn?.at;
  const outTime = lastOut?.at;
  const workedMinutes =
    inTime && outTime
      ? Math.max(0, (() => {
          const inMin = timestampToMinutes(inTime);
          const outMin = timestampToMinutes(outTime);
          return outMin >= inMin ? outMin - inMin : outMin + 24 * 60 - inMin;
        })())
      : undefined;

  const nominal = shiftDurationMinutes(shift);
  const lateEntry =
    firstIn !== undefined &&
    timestampToMinutes(firstIn.at) - wallTimeToMinutes(shift.startTime) > shift.lateGraceMinutes;
  const earlyExit =
    lastOut !== undefined &&
    wallTimeToMinutes(shift.endTime) - timestampToMinutes(lastOut.at) > shift.earlyGraceMinutes;

  const halfThreshold = nominal / 2;
  const status: AttendanceStatus =
    workedMinutes !== undefined && workedMinutes < halfThreshold - 30 ? 'HALF_DAY' : 'PRESENT';

  return {
    employmentId,
    date,
    status,
    shiftTypeId: shift.id,
    inTime,
    outTime,
    workedMinutes,
    lateEntry,
    earlyExit,
  };
}

/** Liste les dates de `from` à `to` inclus (plafond 62 jours). */
export function datesInMonthRange(from: DateOnly, to: DateOnly): DateOnly[] {
  const dates: DateOnly[] = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor <= end && dates.length < 62) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

/** Liste les dates d'un mois (`YYYY-MM`) pour un emploi. */
export function datesInMonth(month: string): DateOnly[] {
  const [year, monthIndex] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  return Array.from({ length: count }, (_, index) =>
    `${year}-${String(monthIndex).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
  );
}

// -----------------------------------------------------------------------------
// Demandes de pointage — validation ou correction d'une journée
// -----------------------------------------------------------------------------

export type AttendanceRequestKind = 'VALIDATION' | 'CORRECTION';
export type AttendanceRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface AttendanceRequest {
  id: string;
  employmentId: string;
  date: DateOnly;
  kind: AttendanceRequestKind;
  /** Motif (obligatoire pour une correction). */
  note?: string;
  status: AttendanceRequestStatus;
  /** Valideur résolu à la demande (même règle que les congés). */
  approverEmploymentId?: string | null;
  steps?: RequestStep[];
  currentStep?: number;
  approverVia?: 'supervision' | 'supervision-climb' | 'mandate' | 'none';
  approverChain?: string[];
  decidedByEmploymentId?: string;
  decidedAt?: DateOnly | null;
  decisionComment?: string;
}

// -----------------------------------------------------------------------------
// Heures supplémentaires — demande, majoration et circuit de validation
//   Majorations gabonaises (GABON_LABOR_RULES) : +25 % jour, +50 % nuit
//   (21h–6h) et week-end. Le taux est figé sur la demande à sa création.
// -----------------------------------------------------------------------------

export type OvertimePeriod = 'DAY' | 'NIGHT' | 'WEEKEND';
export type OvertimeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface OvertimeRequest {
  id: string;
  employmentId: string;
  date: DateOnly;
  /** Durée demandée en minutes. */
  minutes: number;
  period: OvertimePeriod;
  /** Taux de majoration figé à la création (0.25 ou 0.5). */
  rate: number;
  reason?: string;
  status: OvertimeRequestStatus;
  /** Valideur résolu à la demande (même règle que les congés/pointages). */
  approverEmploymentId?: string | null;
  steps?: RequestStep[];
  currentStep?: number;
  approverVia?: 'supervision' | 'supervision-climb' | 'mandate' | 'none';
  approverChain?: string[];
  decidedByEmploymentId?: string;
  decidedAt?: DateOnly | null;
  decisionComment?: string;
  createdAt: DateOnly;
}

/** Majoration applicable selon la période : jour +25 %, nuit/week-end +50 %. */
export function overtimeRateFor(period: OvertimePeriod): number {
  return period === 'DAY' ? GABON_LABOR_RULES.overtimeDayRate : GABON_LABOR_RULES.overtimeNightWeekendRate;
}

/** Suggère la période de majoration la plus favorable à la date (week-end prioritaire). */
export function suggestOvertimePeriod(date: DateOnly): OvertimePeriod {
  return isWeekendDate(date) ? 'WEEKEND' : 'DAY';
}

export function assertOvertimeRequest(input: { minutes: number; period: OvertimePeriod }): void {
  if (!Number.isFinite(input.minutes) || input.minutes <= 0) {
    throw validation('minutes doit être un entier positif');
  }
  if (input.minutes > 24 * 60) throw validation('minutes ne peut excéder 24 h');
  if (input.period !== 'DAY' && input.period !== 'NIGHT' && input.period !== 'WEEKEND') {
    throw validation('period doit être DAY, NIGHT ou WEEKEND');
  }
}
