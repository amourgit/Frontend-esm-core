// Règles de temps : données configurables, évaluées sur les journées attendues. Fonctions pures.
import { addDays, type DateOnly } from '../dates';
import type { Employment } from '../hr';
import type { RuleMeasure, RuleWaiver, TimePolicy, WorkRule, Segment } from './model';
import type { PlannedDay } from './resolve';
import { daysBetween } from './resolve';

/** `min` : un seuil plus haut protège ; `max` : un seuil plus bas protège. */
export const MEASURE_DIRECTION: Record<RuleMeasure, 'min' | 'max'> = {
  DAILY_WORK_HOURS: 'max',
  AVERAGE_WEEKLY_HOURS: 'max',
  REST_BETWEEN_DAYS_HOURS: 'min',
  NIGHT_CONSECUTIVE_HOURS: 'max',
  CONSECUTIVE_WORK_DAYS: 'max',
  WEEKLY_REST_HOURS: 'min',
};

export interface Violation {
  ruleId: string;
  ruleName: string;
  employmentId: string;
  date: DateOnly;
  measure: RuleMeasure;
  actual: number;
  threshold: number;
  severity: WorkRule['severity'];
  waived: boolean;
}

function concerns(rule: WorkRule, employment: Employment, chain: string[]): boolean {
  const { contractTypes, dimensionId } = rule.population ?? {};
  if (contractTypes?.length && !contractTypes.includes(employment.contractType)) return false;
  return !dimensionId || chain.includes(dimensionId);
}

/**
 * Une règle par mesure et par sévérité : la plus protectrice. Un accord ne remplace une règle
 * légale que si celle-ci l'autorise.
 */
export function effectiveRules(rules: WorkRule[], employment: Employment, chain: string[], date: DateOnly): WorkRule[] {
  const applicable = rules.filter((r) => r.active && r.validFrom <= date && concerns(r, employment, chain));
  const agreed = new Set(applicable.filter((r) => r.source === 'AGREEMENT').map((r) => r.measure));
  const groups = new Map<string, WorkRule[]>();
  for (const rule of applicable) {
    if (agreed.has(rule.measure) && rule.source === 'LAW' && rule.overridableByAgreement) continue;
    // Un seuil d'alerte et un plafond bloquant sur la même mesure coexistent.
    const key = `${rule.measure}|${rule.severity}`;
    groups.set(key, [...(groups.get(key) ?? []), rule]);
  }
  return [...groups.values()].map((candidates) => {
    const sign = MEASURE_DIRECTION[candidates[0].measure] === 'min' ? -1 : 1;
    return [...candidates].sort((a, b) => sign * (a.threshold - b.threshold))[0];
  });
}

interface Block {
  start: number;
  end: number;
  date: DateOnly;
}

/** Blocs de travail en minutes absolues ; les coupures d'une heure au plus ne les séparent pas. */
function workBlocks(days: PlannedDay[], isWork: (s: Segment) => boolean): Block[] {
  if (!days.length) return [];
  const origin = days[0].date;
  const blocks = days
    .flatMap((day) =>
      day.segments.filter(isWork).map((s) => {
        const base = daysBetween(origin, day.date) * 1440;
        return { start: base + s.start, end: base + s.end, date: day.date };
      }),
    )
    .sort((a, b) => a.start - b.start);
  return blocks.reduce<Block[]>((merged, block) => {
    const last = merged[merged.length - 1];
    if (last && block.start - last.end <= 60) last.end = Math.max(last.end, block.end);
    else merged.push({ ...block });
    return merged;
  }, []);
}

function nightMinutes(start: number, end: number, policy: TimePolicy): number {
  let total = 0;
  for (let day = Math.floor(start / 1440) - 1; day <= Math.floor(end / 1440); day += 1) {
    const from = day * 1440 + policy.nightStart;
    const to = day * 1440 + policy.nightEnd + (policy.nightEnd <= policy.nightStart ? 1440 : 0);
    total += Math.max(0, Math.min(end, to) - Math.max(start, from));
  }
  return total;
}

export { nightMinutes };

export interface EvaluationInput {
  /** Journées consécutives d'un emploi. */
  days: PlannedDay[];
  rules: WorkRule[];
  waivers: RuleWaiver[];
  employment: Employment;
  chain: string[];
  policy: TimePolicy;
  isWork: (segment: Segment) => boolean;
}

/** Première infraction de chaque règle sur la période. */
export function evaluateRules(input: EvaluationInput): Violation[] {
  const { days, employment, policy, isWork } = input;
  if (!days.length) return [];
  const origin = days[0].date;
  const blocks = workBlocks(days, isWork);
  const violations: Violation[] = [];

  for (const rule of effectiveRules(input.rules, employment, input.chain, days[days.length - 1].date)) {
    const report = (date: DateOnly, actual: number) => {
      violations.push({
        ruleId: rule.id,
        ruleName: rule.name,
        employmentId: employment.id,
        date,
        measure: rule.measure,
        actual: Math.round(actual * 100) / 100,
        threshold: rule.threshold,
        severity: rule.severity,
        waived: input.waivers.some(
          (w) => w.ruleId === rule.id && w.employmentId === employment.id && w.from <= date && w.to >= date,
        ),
      });
    };
    const broken = (value: number) =>
      MEASURE_DIRECTION[rule.measure] === 'max' ? value > rule.threshold + 1e-9 : value < rule.threshold - 1e-9;

    if (rule.measure === 'DAILY_WORK_HOURS') {
      const day = days.find((d) => broken(d.workMinutes / 60));
      if (day) report(day.date, day.workMinutes / 60);
    } else if (rule.measure === 'AVERAGE_WEEKLY_HOURS') {
      const window = Math.min(rule.windowDays ?? 7, days.length);
      if (window < 7) continue;
      for (let index = 0; index + window <= days.length; index += 1) {
        const total = days.slice(index, index + window).reduce((sum, d) => sum + d.workMinutes, 0);
        const average = (total / 60 / window) * 7;
        if (broken(average)) {
          report(days[index].date, average);
          break;
        }
      }
    } else if (rule.measure === 'REST_BETWEEN_DAYS_HOURS') {
      for (let index = 1; index < blocks.length; index += 1) {
        const rest = (blocks[index].start - blocks[index - 1].end) / 60;
        // Seuls les repos entre deux journées différentes comptent (une journée coupée n'en est pas un).
        if (blocks[index].date !== blocks[index - 1].date && broken(rest)) {
          report(blocks[index].date, rest);
          break;
        }
      }
    } else if (rule.measure === 'NIGHT_CONSECUTIVE_HOURS') {
      const block = blocks.find((b) => broken(nightMinutes(b.start, b.end, policy) / 60));
      if (block) report(block.date, nightMinutes(block.start, block.end, policy) / 60);
    } else if (rule.measure === 'CONSECUTIVE_WORK_DAYS') {
      let run = 0;
      for (const day of days) {
        run = day.workMinutes > 0 ? run + 1 : 0;
        if (broken(run)) {
          report(day.date, run);
          break;
        }
      }
    } else if (rule.measure === 'WEEKLY_REST_HOURS') {
      for (let index = 0; index + 7 <= days.length; index += 1) {
        const from = index * 1440;
        const to = from + 7 * 1440;
        let cursor = from;
        let longest = 0;
        for (const block of blocks) {
          if (block.end <= from || block.start >= to) continue;
          longest = Math.max(longest, block.start - cursor);
          cursor = Math.max(cursor, block.end);
        }
        longest = Math.max(longest, to - cursor);
        if (broken(longest / 60)) {
          report(addDays(origin, index), longest / 60);
          break;
        }
      }
    }
  }
  return violations;
}
