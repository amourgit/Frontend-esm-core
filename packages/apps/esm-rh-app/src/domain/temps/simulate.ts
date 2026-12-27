// Simulation : infractions d'une configuration sur une population et une période.
import { addDays, type DateOnly } from '../dates';
import { evaluateRules, type Violation } from './rules';
import { dimensionChain, resolveRange, type ResolveContext } from './resolve';
import { isEmploymentInEffectAt } from '../hr';

export interface Simulation {
  violations: Violation[];
  conflicts: { employmentId: string; date: DateOnly; schedules: string }[];
}

export function simulate(ctx: ResolveContext, employmentIds: string[], from: DateOnly, to: DateOnly): Simulation {
  const work = new Set(ctx.time.natures.filter((n) => n.work).map((n) => n.code));
  const result: Simulation = { violations: [], conflicts: [] };
  for (const id of employmentIds) {
    const employment = ctx.employments.find((e) => e.id === id);
    if (!employment) continue;
    const days = resolveRange(id, from, to, ctx).filter((d) => isEmploymentInEffectAt(employment, d.date));
    if (!days.length) continue;
    const conflicted = days.find((d) => d.conflicts.length);
    if (conflicted) result.conflicts.push({ employmentId: id, date: conflicted.date, schedules: conflicted.conflicts[0] });
    result.violations.push(
      ...evaluateRules({
        days,
        employment,
        chain: dimensionChain(ctx, employment, days[0].date),
        rules: ctx.time.rules,
        waivers: ctx.time.waivers,
        policy: ctx.time.policy,
        isWork: (segment) => work.has(segment.nature),
      }),
    );
  }
  return result;
}

/** Infractions apparues ou aggravées entre deux configurations. */
export function newViolations(before: Simulation, after: Simulation): Violation[] {
  return after.violations.filter((v) => {
    const old = before.violations.find((o) => o.ruleId === v.ruleId && o.employmentId === v.employmentId);
    return !old || old.date !== v.date || old.actual !== v.actual;
  });
}

export const SIMULATION_DAYS = 56;
export const simulationEnd = (from: DateOnly) => addDays(from, SIMULATION_DAYS - 1);
