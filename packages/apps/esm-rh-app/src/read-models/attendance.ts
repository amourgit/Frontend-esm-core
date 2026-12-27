import {
  pairPunches,
  type AttendanceRecord,
  type AttendanceStatus,
  type Checkin,
  type OvertimeRequest,
} from '../domain/attendance';
import { addDays, type DateOnly } from '../domain/dates';
import type { PlannedDay } from '../domain/temps/resolve';
import type { RhLookups } from './lookups';

// -----------------------------------------------------------------------------
// Read model « bilan jour » — lignes d'assiduité prêtes à afficher.
//
// Croise une fois : enregistrement d'assiduité → journée planifiée (moteur
// `domain/temps`) → pointages (projection des événements de présence) →
// plages présence/absence → emploi → personne → heures sup approuvées.
//
// Couche « read model » : pure et sans effet de bord — remplaçable par des
// vues serveur quand le backend renverra des données déjà consolidées.
// -----------------------------------------------------------------------------

/** Ordre d'affichage des statuts (les présents en tête, les non planifiés en queue). */
export const ATTENDANCE_STATUS_ORDER: Record<AttendanceStatus, number> = {
  PRESENT: 0,
  HALF_DAY: 1,
  ABSENT: 2,
  ON_LEAVE: 3,
  HOLIDAY: 4,
  REST: 5,
  NOT_SCHEDULED: 6,
};

/** Plage affichable sur la règle du jour (minutes depuis 00:00, peut dépasser 1440). */
export interface AttendanceDayRange {
  kind: 'PRESENCE' | 'ABSENCE';
  /** `HH:MM` pour affichage. */
  startTime: string;
  endTime?: string;
  startMin: number;
  endMin?: number;
  punchIndex?: number;
}

/** Pointage apparié IN→OUT de la journée. */
export interface AttendancePunchView {
  inTime: string;
  outTime?: string;
  /** Minutes depuis 00:00 du jour (peut dépasser 1440 pour les postes de nuit). */
  inMin: number;
  outMin?: number;
}

export interface AttendanceWorkSegment {
  start: number;
  end: number;
}

export interface AttendanceDayRow {
  record: AttendanceRecord;
  name: string;
  initials: string;
  photoUrl?: string;
  positionTitle?: string;
  /** Journée planifiée résolue par le moteur de temps (absente si non planifié). */
  planned?: PlannedDay;
  /** Segments « travail » de la journée planifiée, en minutes. */
  workSegments: AttendanceWorkSegment[];
  /** Pointages IN/OUT appariés du jour. */
  punches: AttendancePunchView[];
  /** Plages typées PRESENCE/ABSENCE de la journée, triées par début. */
  ranges: AttendanceDayRange[];
  /** Journée non clôturée (pointage resté ouvert alors que le créneau est dépassé). */
  unclosed: boolean;
  /** Fin théorique du jour en minutes brutes (dernière borne « travail », sinon 23:59). */
  dayEndMin: number;
  /** Heures supplémentaires approuvées du jour pour cet emploi (minutes). */
  overtimeMinutes: number;
}

export interface AttendanceDaySummary {
  counts: Record<AttendanceStatus, number>;
  workedMinutes: number;
  unclosedDays: number;
  overtimeMinutes: number;
}

export interface AttendanceRowContext {
  /** Pointages projetés depuis les événements de présence (`checkins.list`). */
  checkins: Checkin[];
  /** Codes de nature considérés comme « travail » (`time.get().natures`). */
  workNatures: ReadonlySet<string>;
  lookups: RhLookups;
  date: DateOnly;
  nowMinutes: number;
  today: DateOnly;
  overtimeMinutes?: number;
  nameOf?: (employmentId: string) => string;
}

export interface AttendanceDayInput {
  attendances: AttendanceRecord[];
  checkins: Checkin[];
  workNatures: ReadonlySet<string>;
  overtimeRequests?: OvertimeRequest[];
  lookups: RhLookups;
  date: DateOnly;
  nowMinutes: number;
  today: DateOnly;
  nameOf?: (employmentId: string) => string;
}

export interface AttendanceDay {
  rows: AttendanceDayRow[];
  summary: AttendanceDaySummary;
}

const DAY_MINUTES = 24 * 60;

/** Minutes depuis 00:00 du `date` pour un horodatage `YYYY-MM-DDTHH:MM`. */
export function dayMinutesOf(date: DateOnly, at: string): number {
  const atDate = at.slice(0, 10);
  const offset = atDate === date ? 0 : atDate === addDays(date, 1) ? DAY_MINUTES : atDate < date ? -DAY_MINUTES : 0;
  return offset + Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16));
}

/** `HH:MM` à partir de minutes (gère les valeurs > 1440 par bouclage modulo). */
export function hhmmOf(minutes: number): string {
  const m = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

function mergeIntervals(intervals: Array<{ start: number; end: number }>): Array<{ start: number; end: number }> {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const interval of sorted) {
    const last = merged[merged.length - 1];
    if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end);
    else merged.push({ ...interval });
  }
  return merged;
}

function subtractIntervals(
  window: { start: number; end: number },
  covered: Array<{ start: number; end: number }>,
): Array<{ start: number; end: number }> {
  const gaps: Array<{ start: number; end: number }> = [];
  let cursor = window.start;
  for (const interval of covered) {
    if (interval.end <= cursor) continue;
    if (interval.start > cursor) gaps.push({ start: cursor, end: Math.min(interval.start, window.end) });
    cursor = Math.max(cursor, interval.end);
    if (cursor >= window.end) break;
  }
  if (cursor < window.end) gaps.push({ start: cursor, end: window.end });
  return gaps.filter((gap) => gap.end > gap.start);
}

/**
 * Journée non clôturée : un pointage est resté ouvert alors que le créneau
 * prévu est dépassé (jour passé, ou aujourd'hui après la fin planifiée).
 */
function isUnclosedDay(
  punches: AttendancePunchView[],
  dayEndMin: number,
  date: DateOnly,
  nowMinutes: number,
  today: DateOnly,
): boolean {
  const hasOpenPunch = punches.some((punch) => punch.outTime === undefined);
  if (!hasOpenPunch) return false;
  if (date < today) return true;
  if (date > today) return false;
  return nowMinutes >= dayEndMin;
}

/**
 * Construit la ligne consolidée d'un enregistrement d'assiduité : pointages
 * appariés, plages présence/absence sur la journée planifiée, alerte de
 * journée non clôturée.
 */
export function buildAttendanceRow(record: AttendanceRecord, ctx: AttendanceRowContext): AttendanceDayRow {
  const { checkins, workNatures, lookups, date, nowMinutes, today, nameOf } = ctx;
  const planned = record.planned;

  // Segments « travail » de la journée planifiée (minutes depuis 00:00).
  const workSegments: AttendanceWorkSegment[] = (planned?.segments ?? [])
    .filter((segment) => workNatures.has(segment.nature))
    .map((segment) => ({ start: segment.start, end: segment.end }));
  const workWindows = mergeIntervals(workSegments);
  const dayEndMin = workWindows.length ? workWindows[workWindows.length - 1].end : 23 * 60;

  // Pointages appariés du jour (entrée datée du jour ; la sortie peut passer
  // minuit → minutes > 1440).
  const punches: AttendancePunchView[] = pairPunches(checkins, record.employmentId)
    .filter((pair) => pair.in.at.slice(0, 10) === date)
    .map((pair) => ({
      inTime: pair.in.at,
      outTime: pair.out?.at,
      inMin: dayMinutesOf(date, pair.in.at),
      outMin: pair.out ? dayMinutesOf(date, pair.out.at) : undefined,
    }));

  // Fin de couverture d'un pointage ouvert : maintenant si aujourd'hui,
  // sinon la fin planifiée du jour.
  const openCoverageEnd = (punch: AttendancePunchView) =>
    punch.outMin ?? (date === today ? nowMinutes : Math.max(punch.inMin, dayEndMin));

  // Plages de présence.
  const ranges: AttendanceDayRange[] = punches.map((punch, index) => ({
    kind: 'PRESENCE',
    startTime: punch.inTime.slice(11),
    endTime: punch.outTime?.slice(11),
    startMin: punch.inMin,
    endMin: punch.outMin ?? (date === today ? nowMinutes : dayEndMin),
    punchIndex: index,
  }));

  // Plages d'absence : portions des fenêtres « travail » non couvertes par
  // les pointages ; sans horaire, interruptions entre deux pointages.
  const presenceIntervals = punches.map((punch) => ({
    start: punch.inMin,
    end: openCoverageEnd(punch),
  }));
  if (workWindows.length) {
    for (const window of workWindows) {
      for (const gap of subtractIntervals(window, presenceIntervals)) {
        ranges.push({
          kind: 'ABSENCE',
          startTime: hhmmOf(gap.start),
          endTime: hhmmOf(gap.end),
          startMin: gap.start,
          endMin: gap.end,
        });
      }
    }
  } else {
    for (let index = 0; index < punches.length - 1; index += 1) {
      const out = punches[index].outMin;
      const nextIn = punches[index + 1].inMin;
      if (out === undefined || nextIn <= out) continue;
      ranges.push({
        kind: 'ABSENCE',
        startTime: hhmmOf(out),
        endTime: hhmmOf(nextIn),
        startMin: out,
        endMin: nextIn,
      });
    }
  }
  ranges.sort((a, b) => a.startMin - b.startMin);

  const name = nameOf?.(record.employmentId) ?? lookups.employmentName(record.employmentId);
  return {
    record,
    name,
    initials: lookups.initialsOf(name),
    photoUrl: lookups.photoUrlOf(record.employmentId),
    positionTitle: lookups.positionTitleOf(record.employmentId),
    planned,
    workSegments,
    punches,
    ranges,
    unclosed: isUnclosedDay(punches, dayEndMin, date, nowMinutes, today),
    dayEndMin,
    overtimeMinutes: ctx.overtimeMinutes ?? 0,
  };
}

function sortAttendanceRows(rows: AttendanceDayRow[]): AttendanceDayRow[] {
  return rows.sort((a, b) => {
    const byStatus = ATTENDANCE_STATUS_ORDER[a.record.status] - ATTENDANCE_STATUS_ORDER[b.record.status];
    return byStatus !== 0 ? byStatus : a.name.localeCompare(b.name);
  });
}

export function buildAttendanceDay(input: AttendanceDayInput): AttendanceDay {
  const { attendances, checkins, workNatures, overtimeRequests = [], lookups, date, nowMinutes, today, nameOf } = input;

  const overtimeByEmployment = new Map<string, number>();
  for (const request of overtimeRequests) {
    if (request.date !== date || request.status !== 'APPROVED') continue;
    overtimeByEmployment.set(
      request.employmentId,
      (overtimeByEmployment.get(request.employmentId) ?? 0) + request.minutes,
    );
  }

  const rows = sortAttendanceRows(
    attendances.map((record) =>
      buildAttendanceRow(record, {
        checkins,
        workNatures,
        lookups,
        date,
        nowMinutes,
        today,
        overtimeMinutes: overtimeByEmployment.get(record.employmentId) ?? 0,
        nameOf,
      }),
    ),
  );

  const counts: Record<AttendanceStatus, number> = {
    PRESENT: 0,
    HALF_DAY: 0,
    ABSENT: 0,
    ON_LEAVE: 0,
    HOLIDAY: 0,
    REST: 0,
    NOT_SCHEDULED: 0,
  };
  let workedMinutes = 0;
  let unclosedDays = 0;
  for (const row of rows) {
    counts[row.record.status] += 1;
    workedMinutes += row.record.workedMinutes ?? 0;
    if (row.unclosed) unclosedDays += 1;
  }

  return {
    rows,
    summary: {
      counts,
      workedMinutes,
      unclosedDays,
      overtimeMinutes: [...overtimeByEmployment.values()].reduce((sum, value) => sum + value, 0),
    },
  };
}
