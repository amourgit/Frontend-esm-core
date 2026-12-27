import {
  attendanceRangesAt,
  isUnclosedDay,
  type AttendanceRange,
  type AttendanceRecord,
  type AttendanceStatus,
  type OvertimeRequest,
  type ShiftType,
} from '../domain/attendance';
import type { DateOnly } from '../domain/dates';
import type { RhLookups } from './lookups';

// -----------------------------------------------------------------------------
// Read model « bilan jour » — lignes d'assiduité prêtes à afficher.
//
// Croise une fois : enregistrement d'assiduité → horaire → emploi → personne
// (nom, photo, initiales) → plage non clôturée → heures sup approuvées.
// Tri métier : statut (présents d'abord, absents ensuite) puis nom.
//
// Couche « read model » : pure et sans effet de bord — remplaçable par des
// vues serveur quand le backend renverra des données déjà consolidées.
// -----------------------------------------------------------------------------

/** Ordre d'affichage des statuts (les présents en tête, les non planifiés en queue). */
export const ATTENDANCE_STATUS_ORDER: Record<AttendanceStatus, number> = {
  PRESENT: 0,
  HALF_DAY: 1,
  DEPARTED: 2,
  ABSENT: 3,
  ON_LEAVE: 4,
  HOLIDAY: 5,
  NOT_SCHEDULED: 6,
};

export interface AttendanceDayRow {
  record: AttendanceRecord;
  name: string;
  initials: string;
  photoUrl?: string;
  positionTitle?: string;
  shift?: ShiftType;
  /** Plages typées PRESENCE/ABSENCE de la journée. */
  ranges: AttendanceRange[];
  /** Journée non clôturée (pointage resté ouvert). */
  unclosed: boolean;
  /** Heures supplémentaires approuvées du jour pour cet emploi (minutes). */
  overtimeMinutes: number;
}

export interface AttendanceDaySummary {
  counts: Record<AttendanceStatus, number>;
  workedMinutes: number;
  unclosedDays: number;
  overtimeMinutes: number;
}

export interface AttendanceDayInput {
  attendances: AttendanceRecord[];
  overtimeRequests?: OvertimeRequest[];
  shiftTypes: ShiftType[];
  lookups: RhLookups;
  /** Jour affiché (`YYYY-MM-DD`). */
  date: DateOnly;
  /** Minute courante et jour courant — pour la détection de journée non clôturée. */
  nowMinutes: number;
  today: DateOnly;
  /** Surcharge du nom d'affichage (ex. libellé i18n de la page). */
  nameOf?: (employmentId: string) => string;
}

export interface AttendanceDay {
  rows: AttendanceDayRow[];
  summary: AttendanceDaySummary;
}

function toAttendanceRow(
  record: AttendanceRecord,
  shiftById: ReadonlyMap<string, ShiftType>,
  lookups: RhLookups,
  date: DateOnly,
  nowMinutes: number,
  today: DateOnly,
  nameOf?: (employmentId: string) => string,
): AttendanceDayRow {
  const shift = record.shiftTypeId ? shiftById.get(record.shiftTypeId) : undefined;
  const name = nameOf?.(record.employmentId) ?? lookups.employmentName(record.employmentId);
  return {
    record,
    name,
    initials: lookups.initialsOf(name),
    photoUrl: lookups.photoUrlOf(record.employmentId),
    positionTitle: lookups.positionTitleOf(record.employmentId),
    shift,
    ranges: attendanceRangesAt(record, shift),
    unclosed: isUnclosedDay(record, shift, date, nowMinutes, today),
    overtimeMinutes: 0,
  };
}

function sortAttendanceRows(rows: AttendanceDayRow[]): AttendanceDayRow[] {
  return rows.sort((a, b) => {
    const byStatus = ATTENDANCE_STATUS_ORDER[a.record.status] - ATTENDANCE_STATUS_ORDER[b.record.status];
    return byStatus !== 0 ? byStatus : a.name.localeCompare(b.name);
  });
}

export function buildAttendanceDay(input: AttendanceDayInput): AttendanceDay {
  const { attendances, overtimeRequests = [], shiftTypes, lookups, date, nowMinutes, today, nameOf } = input;
  const shiftById = new Map(shiftTypes.map((shift) => [shift.id, shift]));

  const overtimeByEmployment = new Map<string, number>();
  for (const request of overtimeRequests) {
    if (request.date !== date || request.status !== 'APPROVED') continue;
    overtimeByEmployment.set(
      request.employmentId,
      (overtimeByEmployment.get(request.employmentId) ?? 0) + request.minutes,
    );
  }

  const rows = sortAttendanceRows(
    attendances.map((record) => {
      const row = toAttendanceRow(record, shiftById, lookups, date, nowMinutes, today, nameOf);
      row.overtimeMinutes = overtimeByEmployment.get(record.employmentId) ?? 0;
      return row;
    }),
  );

  const counts: Record<AttendanceStatus, number> = {
    PRESENT: 0,
    HALF_DAY: 0,
    DEPARTED: 0,
    ABSENT: 0,
    ON_LEAVE: 0,
    HOLIDAY: 0,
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

// -----------------------------------------------------------------------------
// Read model « mois d'assiduité » — une ligne consolidée par jour affiché.
// Alimente les vues calendaires (page Temps) : présents, retards, sorties
// anticipées et alertes de journée non clôturée, prêts à rendre.
// -----------------------------------------------------------------------------

/** Statuts considérés comme « personne présente » dans le croisement par jour. */
export const ATTENDANCE_PRESENT_STATUSES: ReadonlySet<AttendanceStatus> = new Set<AttendanceStatus>([
  'PRESENT',
  'HALF_DAY',
]);

export interface AttendanceMonthDay {
  date: DateOnly;
  /** Toutes les lignes du jour, triées statut puis nom. */
  rows: AttendanceDayRow[];
  /** Lignes présentes (PRESENT/HALF_DAY), triées par heure d'entrée décroissante. */
  present: AttendanceDayRow[];
  lates: number;
  earlyLeaves: number;
  /** Au moins une présence avec journée non clôturée. */
  openAlert: boolean;
}

export interface AttendanceMonthInput {
  attendances: AttendanceRecord[];
  shiftTypes: ShiftType[];
  lookups: RhLookups;
  /** Jours à produire (ex. `datesInMonth(month)` — l'ordre est conservé). */
  dates: DateOnly[];
  nowMinutes: number;
  today: DateOnly;
  nameOf?: (employmentId: string) => string;
}

export function buildAttendanceMonth(input: AttendanceMonthInput): AttendanceMonthDay[] {
  const { attendances, shiftTypes, lookups, dates, nowMinutes, today, nameOf } = input;
  const shiftById = new Map(shiftTypes.map((shift) => [shift.id, shift]));

  const byDate = new Map<DateOnly, AttendanceRecord[]>();
  for (const record of attendances) {
    const list = byDate.get(record.date) ?? [];
    list.push(record);
    byDate.set(record.date, list);
  }

  return dates.map((date) => {
    const rows = sortAttendanceRows(
      (byDate.get(date) ?? []).map((record) =>
        toAttendanceRow(record, shiftById, lookups, date, nowMinutes, today, nameOf),
      ),
    );
    const present = rows
      .filter((row) => ATTENDANCE_PRESENT_STATUSES.has(row.record.status))
      .sort((a, b) => (b.record.inTime ?? '').localeCompare(a.record.inTime ?? ''));
    return {
      date,
      rows,
      present,
      lates: rows.filter((row) => row.record.lateEntry).length,
      earlyLeaves: rows.filter((row) => row.record.earlyExit).length,
      openAlert: present.some((row) => row.unclosed),
    };
  });
}
