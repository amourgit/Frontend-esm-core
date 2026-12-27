// Du réalisé aux quantités qualifiées : pointages + journée attendue → présence. Fonctions pures.
import { addDays, type DateOnly } from '../dates';
import { isDateOnlyWithin } from '../dates';
import { isEmploymentInEffectAt } from '../hr';
import type { LeaveRequest } from '../leave';
import type { AttendanceRecord, Checkin } from '../attendance';
import { pairPunches } from '../attendance';
import { nightMinutes } from './rules';
import { isSunday, resolveDay, type PlannedDay, type ResolveContext } from './resolve';

export interface AttendanceContext extends ResolveContext {
  checkins: Checkin[];
  leaveRequests: LeaveRequest[];
}

export interface QualifiedMinutes {
  planned: number;
  worked: number;
  night: number;
  sunday: number;
  holiday: number;
  beyondPlan: number;
}

/** Minutes depuis 00:00 du jour de référence. */
function minuteOf(date: DateOnly, at: string): number {
  const offset = at.slice(0, 10) === date ? 0 : at.slice(0, 10) === addDays(date, 1) ? 1440 : 0;
  return offset + Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16));
}

export function computeAttendanceAt(employmentId: string, date: DateOnly, ctx: AttendanceContext): AttendanceRecord | null {
  const employment = ctx.employments.find((item) => item.id === employmentId);
  if (!employment || !isEmploymentInEffectAt(employment, date)) return null;
  const base = { employmentId, date, lateEntry: false, earlyExit: false };

  const onLeave = ctx.leaveRequests.some(
    (request) =>
      request.employmentId === employmentId &&
      request.status === 'APPROVED' &&
      isDateOnlyWithin(request.fromDate, request.toDate, date),
  );
  if (onLeave) return { ...base, status: 'ON_LEAVE' };

  const planned = resolveDay(employmentId, date, ctx);
  const pairs = pairPunches(ctx.checkins, employmentId).filter((pair) => pair.in.at.slice(0, 10) === date);
  if (!pairs.length) {
    if (planned.holiday && planned.workMinutes === 0) return { ...base, status: 'HOLIDAY' };
    if (!planned.scheduled) return { ...base, status: 'NOT_SCHEDULED' };
    if (planned.workMinutes === 0) return { ...base, status: 'REST', planned };
    return { ...base, status: 'ABSENT', planned };
  }

  const first = pairs[0].in;
  const last = pairs[pairs.length - 1].out;
  const work = new Set(ctx.time.natures.filter((n) => n.work).map((n) => n.code));
  const breaks = planned.segments.filter((s) => !work.has(s.nature));
  const intervals = pairs
    .filter((pair) => pair.out)
    .map((pair) => ({ start: minuteOf(date, pair.in.at), end: minuteOf(date, pair.out!.at) }));
  const worked = intervals.length
    ? intervals.reduce((sum, { start, end }) => {
        const paused = breaks.reduce((n, b) => n + Math.max(0, Math.min(end, b.end) - Math.max(start, b.start)), 0);
        return sum + Math.max(0, end - start - paused);
      }, 0)
    : undefined;

  const workSegments = planned.segments.filter((s) => work.has(s.nature));
  const expectedStart = planned.mode === 'FLEXIBLE' ? planned.latestStart : workSegments[0]?.start;
  const expectedEnd = planned.mode === 'FIXED' ? workSegments[workSegments.length - 1]?.end : undefined;
  const lateEntry = expectedStart !== undefined && minuteOf(date, first.at) - expectedStart > planned.tolerance.lateMinutes;
  const earlyExit = last
    ? expectedEnd !== undefined
      ? expectedEnd - minuteOf(date, last.at) > planned.tolerance.earlyMinutes
      : planned.mode === 'FLEXIBLE' && planned.workMinutes - (worked ?? 0) > planned.tolerance.earlyMinutes
    : false;

  return {
    ...base,
    status: worked !== undefined && planned.workMinutes > 0 && worked < planned.workMinutes / 2 - 30 ? 'HALF_DAY' : 'PRESENT',
    inTime: first.at,
    outTime: last?.at,
    workedMinutes: worked,
    lateEntry,
    earlyExit,
    planned,
  };
}

/** Étiquettes cumulables d'une journée réalisée. */
export function qualify(record: AttendanceRecord, planned: PlannedDay, ctx: AttendanceContext): QualifiedMinutes {
  const worked = record.workedMinutes ?? 0;
  const night =
    record.inTime && record.outTime
      ? Math.min(worked, nightMinutes(minuteOf(record.date, record.inTime), minuteOf(record.date, record.outTime), ctx.time.policy))
      : 0;
  return {
    planned: planned.workMinutes,
    worked,
    night,
    sunday: isSunday(record.date) ? worked : 0,
    holiday: planned.holiday ? worked : 0,
    beyondPlan: Math.max(0, worked - planned.workMinutes),
  };
}
