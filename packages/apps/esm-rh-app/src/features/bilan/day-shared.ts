import type { DateOnly } from '../../domain/dates';
import type { AttendanceWorkSegment } from '../../read-models';

// Fenêtre d'affichage de la timeline : journée complète 00:00 → 23:59.
export const WINDOW_START_MIN = 0;
export const WINDOW_END_MIN = 24 * 60;
export const WINDOW_SPAN = WINDOW_END_MIN - WINDOW_START_MIN;
export const TICK_STEP_MIN = 30;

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

/**
 * Segments [left%, width%] des fenêtres « travail » planifiées, ramenés dans
 * la fenêtre 00:00–23:59. Les minutes après minuit (> 1440) sont projetées au
 * début de la règle, comme pour les postes de nuit.
 */
export function plannedBandSegments(segments: AttendanceWorkSegment[]): { left: number; width: number }[] {
  const bands: { left: number; width: number }[] = [];
  for (const segment of segments) {
    const parts: Array<{ start: number; end: number }> = [];
    const clippedStart = Math.max(segment.start, WINDOW_START_MIN);
    const clippedEnd = Math.min(segment.end, WINDOW_END_MIN);
    if (clippedEnd > clippedStart) parts.push({ start: clippedStart, end: clippedEnd });
    if (segment.end > WINDOW_END_MIN) {
      const tailEnd = Math.min(segment.end - WINDOW_SPAN, WINDOW_END_MIN);
      if (tailEnd > 0) parts.push({ start: 0, end: tailEnd });
    }
    for (const part of parts) {
      bands.push({ left: pctOf(part.start), width: Math.max(0.3, pctOf(part.end) - pctOf(part.start)) });
    }
  }
  return bands;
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
