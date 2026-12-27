import type { AttendanceStatus, ShiftType } from '../../domain/attendance';
import type { DateOnly } from '../../domain/dates';

// Fenêtre d'affichage de la timeline : journée complète 00:00 → 23:59.
export const WINDOW_START_MIN = 0;
export const WINDOW_END_MIN = 24 * 60;
export const WINDOW_SPAN = WINDOW_END_MIN - WINDOW_START_MIN;
export const TICK_STEP_MIN = 30;

export const PRESENT_STATUSES: ReadonlySet<AttendanceStatus> = new Set<AttendanceStatus>(['PRESENT', 'HALF_DAY']);

export function todayDateOnly(): DateOnly {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function shiftDateOnly(date: DateOnly, days: number): DateOnly {
  const [year, month, day] = date.split('-').map(Number);
  const value = new Date(year, month - 1, day);
  value.setDate(value.getDate() + days);
  const pad = (value2: number) => String(value2).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

export function wallMinutesOf(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${String(minutes).padStart(2, '0')}`;
}

/** Position/largeur en % dans la fenêtre 00:00–23:59. */
export function pctOf(minutes: number): number {
  return Math.min(100, Math.max(0, ((minutes - WINDOW_START_MIN) / WINDOW_SPAN) * 100));
}

/** Segments [left%, width%] d'un horaire, gérés aussi pour les shifts de nuit (fin ≤ début). */
export function shiftBandSegments(shift: ShiftType): { left: number; width: number }[] {
  let start = wallMinutesOf(shift.startTime);
  let end = wallMinutesOf(shift.endTime);
  if (end <= start) end += WINDOW_SPAN;
  const segments: { left: number; width: number }[] = [];
  if (start < WINDOW_END_MIN && end > WINDOW_START_MIN) {
    const left = Math.max(start, WINDOW_START_MIN);
    const right = Math.min(end, WINDOW_END_MIN);
    segments.push({ left: pctOf(left), width: Math.max(0.3, pctOf(right) - pctOf(left)) });
  }
  if (end > WINDOW_END_MIN) {
    segments.push({ left: 0, width: pctOf(end - WINDOW_SPAN) });
  }
  return segments;
}

/**
 * Fin d'une plage de présence encore ouverte, pour l'affichage :
 * maintenant si c'est aujourd'hui, sinon la fin du créneau assigné
 * (bornée à 23:59 pour les horaires de nuit).
 */
export function openRangeEndMin(shift: ShiftType | undefined, isToday: boolean, nowMinutes: number): number {
  if (isToday) return nowMinutes;
  if (!shift) return WINDOW_END_MIN;
  let end = wallMinutesOf(shift.endTime);
  if (end <= wallMinutesOf(shift.startTime)) end += WINDOW_SPAN;
  return Math.min(end, WINDOW_END_MIN);
}

/** Graduations de la règle : un tick toutes les 30 min, un label par heure. */
export function rulerTicks(): { minute: number; label?: string }[] {
  const ticks: { minute: number; label?: string }[] = [];
  for (let minute = 0; minute < WINDOW_END_MIN; minute += TICK_STEP_MIN) {
    ticks.push({
      minute,
      label: minute % 60 === 0 ? `${String(Math.floor(minute / 60)).padStart(2, '0')}:00` : undefined,
    });
  }
  return ticks;
}
