export type DateOnly = string;

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateOnly(value: unknown): value is DateOnly {
  if (typeof value !== 'string' || !DATE_ONLY_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Compare deux dates `AAAA-MM-JJ` sans heure ni fuseau. */
export function compareDateOnly(a: DateOnly, b: DateOnly): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function minDateOnly(a: DateOnly, b: DateOnly): DateOnly {
  return compareDateOnly(a, b) <= 0 ? a : b;
}

export function maxDateOnly(a: DateOnly, b: DateOnly): DateOnly {
  return compareDateOnly(a, b) >= 0 ? a : b;
}

/** `start <= date <= end` ; `end = null` signifie « sans fin ». */
export function isDateOnlyWithin(
  start: DateOnly,
  end: DateOnly | null,
  date: DateOnly,
): boolean {
  if (!isDateOnlyWithinStartEndValid(start, end)) return false;
  if (compareDateOnly(date, start) < 0) return false;
  if (end !== null && compareDateOnly(date, end) > 0) return false;
  return true;
}

function isDateOnlyWithinStartEndValid(start: DateOnly, end: DateOnly | null): boolean {
  if (!isDateOnly(start)) return false;
  if (end !== null && !isDateOnly(end)) return false;
  if (end !== null && compareDateOnly(start, end) > 0) return false;
  return true;
}

/** Deux intervalles `[start, end]` se chevauchent-ils ? `end = null` = infini. */
export function rangesOverlap(
  aStart: DateOnly,
  aEnd: DateOnly | null,
  bStart: DateOnly,
  bEnd: DateOnly | null,
): boolean {
  if (!isDateOnlyWithinStartEndValid(aStart, aEnd)) return false;
  if (!isDateOnlyWithinStartEndValid(bStart, bEnd)) return false;
  const aBeforeB = aEnd !== null && compareDateOnly(aEnd, bStart) < 0;
  const bBeforeA = bEnd !== null && compareDateOnly(bEnd, aStart) < 0;
  return !aBeforeB && !bBeforeA;
}

export function addMonths(date: DateOnly, months: number): DateOnly {
  if (!isDateOnly(date)) throw new Error(`Date invalide : ${date}`);
  const [year, month, day] = date.split('-').map(Number);
  const targetMonthIndex = month - 1 + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return new Date(Date.UTC(targetYear, targetMonth, clampedDay)).toISOString().slice(0, 10);
}

export function todayDateOnly(now: Date = new Date()): DateOnly {
  return now.toISOString().slice(0, 10);
}

export function addDays(date: DateOnly, days: number): DateOnly {
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${result.getUTCFullYear()}-${pad(result.getUTCMonth() + 1)}-${pad(result.getUTCDate())}`;
}

/** Jour de la semaine : 0 = dimanche … 6 = samedi (calendrier UTC, stable). */
export function weekdayOf(date: DateOnly): number {
  if (!isDateOnly(date)) throw new Error(`Date invalide : ${date}`);
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** Samedi ou dimanche. */
export function isWeekendDate(date: DateOnly): boolean {
  const day = weekdayOf(date);
  return day === 0 || day === 6;
}

/** L'heure murale `HH:MM` tombe-t-elle dans la plage nocturne [start, end) ? */
export function isNightWallTime(value: string, nightStartHour: number, nightEndHour: number): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const hour = Number(match[1]);
  if (nightStartHour > nightEndHour) {
    // Plage à cheval sur minuit (ex. 21h–6h).
    return hour >= nightStartHour || hour < nightEndHour;
  }
  return hour >= nightStartHour && hour < nightEndHour;
}
