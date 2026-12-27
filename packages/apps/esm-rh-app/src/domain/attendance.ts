import type { RequestStep } from './workflow';
import { isWeekendDate, type DateOnly } from './dates';
import { conflict, validation } from './errors';
import type { TimePolicy } from './temps/model';
import type { PlannedDay } from './temps/resolve';

// -----------------------------------------------------------------------------
// Temps — pointages, présence et demandes (planification : ./temps)
// -----------------------------------------------------------------------------

/** Heure murale `HH:MM` (24 h). */
export type WallTime = string;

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
  | 'REST'
  | 'NOT_SCHEDULED';

export interface AttendanceRecord {
  employmentId: string;
  date: DateOnly;
  status: AttendanceStatus;
  /** Journée attendue qui a servi au calcul (provenance comprise). */
  planned?: PlannedDay;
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

/** Durée au-delà de laquelle une entrée sans sortie n'est plus appariée. */
const MAX_OPEN_MINUTES = 20 * 60;

const absoluteMinutes = (at: string) => Date.parse(`${at}:00Z`) / 60_000;

export interface PunchPair {
  in: Checkin;
  out?: Checkin;
}

/** Apparie les entrées et sorties d'un emploi, y compris à cheval sur minuit. */
export function pairPunches(checkins: Checkin[], employmentId: string): PunchPair[] {
  const pairs: PunchPair[] = [];
  const own = checkins.filter((c) => c.employmentId === employmentId).sort((a, b) => a.at.localeCompare(b.at));
  for (const punch of own) {
    if (punch.logType === 'IN') {
      pairs.push({ in: punch });
    } else {
      const open = pairs[pairs.length - 1];
      if (open && !open.out && absoluteMinutes(punch.at) - absoluteMinutes(open.in.at) <= MAX_OPEN_MINUTES) {
        open.out = punch;
      }
    }
  }
  return pairs;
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
  const last = pairPunches(checkins, input.employmentId).pop();
  const hasOpen = Boolean(
    last && !last.out && absoluteMinutes(input.at) - absoluteMinutes(last.in.at) <= MAX_OPEN_MINUTES && input.at >= last.in.at,
  );
  if (input.logType === 'IN' && hasOpen) throw conflict('Une entrée est déjà ouverte');
  if (input.logType === 'OUT' && !hasOpen) throw conflict('Aucune entrée ouverte à clôturer');

  const checkin: Checkin = {
    id,
    employmentId: input.employmentId,
    logType: input.logType,
    at: input.at,
    deviceId: input.deviceId,
  };
  return { checkin, paired: input.logType === 'OUT' };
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
//   Les taux viennent de la politique de temps (convention applicable) et sont
//   figés sur la demande à sa création.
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
  /** Taux de majoration figé à la création. */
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

export function overtimeRateFor(period: OvertimePeriod, policy: TimePolicy): number {
  return policy.overtimeRates[period];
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
