// Résolution d'un planning : motif + calendrier + exceptions → journée attendue. Fonctions pures.
import { addDays, weekdayOf, type DateOnly } from '../dates';
import { dimensionAncestorsAt, type DimensionSnapshot } from '../dimensions';
import { isAssignmentInEffectAt, isEmploymentInEffectAt, type Assignment, type Employment, type Position } from '../hr';
import type { Holiday } from '../leave';
import { versionAt, type ScheduleAssignment, type Segment, type TimeData, type Tolerance, type DayMode } from './model';

export interface ResolveContext {
  time: TimeData;
  employments: Employment[];
  assignments: Assignment[];
  positions: Position[];
  holidays: Holiday[];
  snapshot: DimensionSnapshot;
}

export interface Provenance {
  layer: string;
  scheduleId: string;
  patternId: string;
  patternVersion: number;
  position?: number;
  templateId?: string;
  templateVersion?: number;
}

export interface PlannedDay {
  employmentId: string;
  date: DateOnly;
  /** `false` : aucun horaire ne s'applique. */
  scheduled: boolean;
  mode?: DayMode;
  segments: Segment[];
  workMinutes: number;
  tolerance: Tolerance;
  earliestStart?: number;
  latestStart?: number;
  requiredMinutes?: number;
  holiday?: Holiday;
  provenance: Provenance[];
  exceptionIds: string[];
  /** Affectations à égalité : la configuration doit être corrigée, rien n'est choisi en silence. */
  conflicts: string[];
}

export function daysBetween(from: DateOnly, to: DateOnly): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function dateRange(from: DateOnly, to: DateOnly): DateOnly[] {
  const length = Math.max(0, daysBetween(from, to) + 1);
  return Array.from({ length }, (_, index) => addDays(from, index));
}

/** Position dans un cycle de `length` jours. */
export function cyclePosition(anchor: DateOnly, offset: number, length: number, date: DateOnly): number {
  return (((daysBetween(anchor, date) + offset) % length) + length) % length;
}

/** Dimension d'exercice de l'emploi et ses parentes, de la plus proche à la racine. */
export function dimensionChain(ctx: ResolveContext, employment: Employment, date: DateOnly): string[] {
  const current = ctx.assignments.filter((a) => a.employmentId === employment.id && isAssignmentInEffectAt(a, date));
  const main = current.find((a) => a.kind === 'primary') ?? current[0];
  const dimensionId =
    main?.dimensionId ??
    ctx.positions.find((p) => p.id === main?.positionId)?.dimensionId ??
    employment.legalEmployerDimensionId;
  return [dimensionId, ...dimensionAncestorsAt(ctx.snapshot, dimensionId, date).map((d) => d.id).reverse()];
}

/** Précision d'une cible pour cet emploi ; `null` si elle ne le vise pas. */
function specificity(schedule: ScheduleAssignment, ctx: ResolveContext, employment: Employment, chain: string[], date: DateOnly) {
  const { type, id } = schedule.target;
  if (type === 'ALL') return 1000;
  if (type === 'DIMENSION') {
    const depth = chain.indexOf(id ?? '');
    return depth < 0 ? null : 2000 - depth;
  }
  if (type === 'EMPLOYMENT') return id === employment.id ? 3000 : null;
  if (type === 'ASSIGNMENT') {
    const found = ctx.assignments.find((a) => a.id === id);
    return found && found.employmentId === employment.id && isAssignmentInEffectAt(found, date) ? 4000 : null;
  }
  return id === employment.personId ? 5000 : null;
}

export function scheduleInEffect(schedule: ScheduleAssignment, date: DateOnly): boolean {
  if (schedule.status === 'CANCELLED') return false;
  return schedule.startDate <= date && (schedule.endDate === null || schedule.endDate >= date);
}

export function workMinutesOf(segments: Segment[], ctx: Pick<ResolveContext, 'time'>): number {
  const work = new Set(ctx.time.natures.filter((n) => n.work).map((n) => n.code));
  return segments.filter((s) => work.has(s.nature)).reduce((sum, s) => sum + s.end - s.start, 0);
}

export function holidayFor(ctx: ResolveContext, chain: string[], date: DateOnly): Holiday | undefined {
  return ctx.holidays.find((h) => h.date === date && (!h.dimensionId || chain.includes(h.dimensionId)));
}

export function resolveDay(
  employmentId: string,
  date: DateOnly,
  ctx: ResolveContext,
  options: { ignoreHolidays?: boolean } = {},
): PlannedDay {
  const day: PlannedDay = {
    employmentId,
    date,
    scheduled: false,
    segments: [],
    workMinutes: 0,
    tolerance: { lateMinutes: 0, earlyMinutes: 0 },
    provenance: [],
    exceptionIds: [],
    conflicts: [],
  };
  const employment = ctx.employments.find((e) => e.id === employmentId);
  if (!employment || !isEmploymentInEffectAt(employment, date)) return day;
  const chain = dimensionChain(ctx, employment, date);
  day.holiday = holidayFor(ctx, chain, date);

  const byLayer = new Map<string, { schedule: ScheduleAssignment; rank: number }[]>();
  for (const schedule of ctx.time.schedules) {
    if (!scheduleInEffect(schedule, date)) continue;
    const rank = specificity(schedule, ctx, employment, chain, date);
    if (rank === null) continue;
    byLayer.set(schedule.layer, [...(byLayer.get(schedule.layer) ?? []), { schedule, rank }]);
  }

  for (const [layer, candidates] of [...byLayer].sort(([a], [b]) => a.localeCompare(b))) {
    candidates.sort((a, b) => b.rank - a.rank || b.schedule.priority - a.schedule.priority);
    const [best, second] = candidates;
    if (second && second.rank === best.rank && second.schedule.priority === best.schedule.priority) {
      day.conflicts.push(`${best.schedule.id} / ${second.schedule.id}`);
      continue;
    }
    const pattern = ctx.time.patterns.find((p) => p.id === best.schedule.patternId);
    const version = versionAt(pattern, date);
    if (!pattern || !version) continue;
    day.scheduled = true;
    const provenance: Provenance = { layer, scheduleId: best.schedule.id, patternId: pattern.id, patternVersion: version.version };
    day.provenance.push(provenance);
    if (version.kind !== 'CYCLE' || version.positions.length === 0) continue;
    provenance.position = cyclePosition(best.schedule.anchor, best.schedule.offset, version.positions.length, date);
    if (day.holiday && version.holidays === 'OFF' && !options.ignoreHolidays) continue;
    const templateId = version.positions[provenance.position];
    const template = ctx.time.templates.find((t) => t.id === templateId);
    const definition = versionAt(template, date);
    if (!definition) continue;
    provenance.templateId = template!.id;
    provenance.templateVersion = definition.version;
    day.mode = definition.mode;
    day.tolerance = definition.tolerance;
    day.earliestStart = definition.earliestStart;
    day.latestStart = definition.latestStart;
    day.requiredMinutes = definition.requiredMinutes;
    day.segments.push(...definition.segments);
  }

  for (const exception of ctx.time.exceptions) {
    if (exception.employmentId !== employmentId || exception.date !== date || exception.status !== 'APPROVED') continue;
    day.scheduled = true;
    day.exceptionIds.push(exception.id);
    if (exception.operation === 'REPLACE') {
      day.segments = [];
      day.mode = 'FIXED';
      day.requiredMinutes = undefined;
    }
    day.segments.push(...exception.segments);
  }

  day.segments.sort((a, b) => a.start - b.start);
  day.workMinutes =
    day.mode === 'FLEXIBLE' || day.mode === 'DURATION' ? (day.requiredMinutes ?? 0) : workMinutesOf(day.segments, ctx);
  return day;
}

export function resolveRange(employmentId: string, from: DateOnly, to: DateOnly, ctx: ResolveContext): PlannedDay[] {
  return dateRange(from, to).map((date) => resolveDay(employmentId, date, ctx));
}

/** Jour travaillé d'après l'horaire (fériés ignorés) ; `undefined` sans horaire à cycle. Sert au décompte des congés. */
export function scheduledWorkDay(employmentId: string, ctx: ResolveContext) {
  return (date: DateOnly): boolean | undefined => {
    const day = resolveDay(employmentId, date, ctx, { ignoreHolidays: true });
    const cycle = day.provenance.some((p) => p.position !== undefined);
    if (!cycle && day.exceptionIds.length === 0) return undefined;
    return day.workMinutes > 0 || day.mode === 'UNIT';
  };
}

export function isSunday(date: DateOnly): boolean {
  return weekdayOf(date) === 0;
}
