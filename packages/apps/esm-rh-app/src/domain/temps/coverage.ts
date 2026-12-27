// Couverture : assez de personnes prévues sur un intervalle. Fonctions pures.
import { addDays, weekdayOf, type DateOnly } from '../dates';
import { isDateOnlyWithin } from '../dates';
import type { LeaveRequest } from '../leave';
import type { CoverageRequirement } from './model';
import { dimensionChain, resolveDay, type ResolveContext } from './resolve';

export interface Staffing {
  requirement: CoverageRequirement;
  date: DateOnly;
  present: string[];
  missing: number;
}

export function staffingAt(date: DateOnly, ctx: ResolveContext & { leaveRequests: LeaveRequest[] }): Staffing[] {
  const requirements = ctx.time.coverage.filter(
    (r) => r.active && (!r.weekdays.length || r.weekdays.includes(weekdayOf(date))),
  );
  if (!requirements.length) return [];
  // Une pause prise sur place ne découvre pas le poste.
  const onSite = new Set(ctx.time.natures.filter((n) => n.presence !== 'FREE').map((n) => n.code));
  const away = (id: string) =>
    ctx.leaveRequests.some(
      (r) => r.employmentId === id && r.status === 'APPROVED' && isDateOnlyWithin(r.fromDate, r.toDate, date),
    );
  // La veille compte : un poste de nuit couvre le début du jour.
  const planned = ctx.employments
    .filter((e) => !away(e.id))
    .map((employment) => ({
      employment,
      intervals: [-1, 0].flatMap((shift) =>
        resolveDay(employment.id, addDays(date, shift), ctx)
          .segments.filter((s) => onSite.has(s.nature))
          .map((s) => ({ start: s.start + shift * 1440, end: s.end + shift * 1440 })),
      ),
    }));
  return requirements.map((requirement) => {
    const present = planned
      .filter(({ employment, intervals }) => {
        if (!intervals.length || !dimensionChain(ctx, employment, date).includes(requirement.dimensionId)) return false;
        let cursor = requirement.start;
        for (const { start, end } of intervals.sort((a, b) => a.start - b.start)) {
          if (start <= cursor) cursor = Math.max(cursor, end);
        }
        return cursor >= requirement.end;
      })
      .map(({ employment }) => employment.id);
    return { requirement, date, present, missing: Math.max(0, requirement.minimum - present.length) };
  });
}
