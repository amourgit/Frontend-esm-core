import { datesInMonth, pairPunches } from '../../domain/attendance';
import { addDays, compareDateOnly, isDateOnly, todayDateOnly, type DateOnly } from '../../domain/dates';
import type { DimensionSnapshot } from '../../domain/dimensions';
import { conflict, notFound, validation } from '../../domain/errors';
import type { LedgerCounter, TimeData } from '../../domain/temps/model';
import { presenceCheckins } from '../../domain/presence';
import { computeAttendanceAt, qualify } from '../../domain/temps/qualify';
import { resolveDay, type ResolveContext } from '../../domain/temps/resolve';
import { newViolations, simulate, simulationEnd, type Simulation } from '../../domain/temps/simulate';
import { assertDayDefinition, assertPatternDefinition } from '../../domain/temps/validate';
import type { AccessPolicy } from '../ports';
import type { AssignScheduleInput, TimeCommands } from '../ports/time';
import { timeContext } from './time-context';
import type { DemoRhStore } from './store';

export interface TimeCommandDeps {
  store: DemoRhStore;
  snapshot: DimensionSnapshot;
  access?: AccessPolicy;
  nextId(prefix: string): string;
  audit(action: string, entityType: string, entityId: string, summary: string): void;
}

/** Aucune écriture dans une période clôturée. */
export function assertPeriodOpen(time: TimeData, date: DateOnly): void {
  const month = date.slice(0, 7);
  if (time.closures.some((c) => c.month === month)) throw conflict(`La période ${month} est clôturée`);
}

/** Un changement à effet continu ne doit pas réécrire une période déjà clôturée après sa date d'effet. */
export function assertNothingClosedFrom(time: TimeData, date: DateOnly): void {
  const closed = time.closures
    .map((c) => c.month)
    .filter((month) => month >= date.slice(0, 7))
    .sort()[0];
  if (closed) throw conflict(`La période ${closed} est clôturée : choisissez une date d’effet postérieure`);
}

export function createTimeCommands({ store, snapshot, access, nextId, audit }: TimeCommandDeps): TimeCommands {
  const data = () => store.getState();
  const save = () => store.replace(data());
  const actor = () => access?.subject().employmentId ?? null;
  const required = (value: string | undefined, label: string) => {
    if (!value?.trim()) throw validation(`${label} est obligatoire`);
    return value.trim();
  };
  const date = (value: string | null | undefined, label: string) => {
    if (!isDateOnly(value)) throw validation(`${label} doit être une date AAAA-MM-JJ`);
  };
  const context = (time: TimeData = data().time): ResolveContext => ({ ...timeContext(data(), snapshot), time });

  /** Compare la configuration avant et après : refuse ce qui crée une infraction bloquante ou un conflit. */
  const check = (next: TimeData, employmentIds: string[], from: DateOnly, to = simulationEnd(from)) => {
    const before = simulate(context(), employmentIds, from, to);
    const after = simulate(context(next), employmentIds, from, to);
    const conflicting = after.conflicts.find((c) => !before.conflicts.some((o) => o.employmentId === c.employmentId));
    if (conflicting) throw conflict(`Affectations en conflit le ${conflicting.date} (${conflicting.schedules})`);
    const added = newViolations(before, after);
    const refused = added.find((v) => v.severity === 'BLOCKING' || (v.severity === 'DEROGABLE' && !v.waived));
    if (refused) {
      throw conflict(
        `${refused.ruleName} : ${refused.actual} pour un seuil de ${refused.threshold} le ${refused.date}` +
          (refused.severity === 'DEROGABLE' ? ' (dérogation requise)' : ''),
        refused,
      );
    }
    return added;
  };
  const everyone = () => data().employments.map((e) => e.id);
  const commit = (next: TimeData) => {
    data().time = next;
    save();
  };

  const candidate = (input: AssignScheduleInput) => {
    date(input.startDate, 'startDate');
    if (input.endDate) {
      date(input.endDate, 'endDate');
      if (compareDateOnly(input.startDate, input.endDate) > 0) throw validation('La fin précède le début');
    }
    assertNothingClosedFrom(data().time, input.startDate);
    if (!data().time.patterns.some((p) => p.id === input.patternId)) throw notFound('Motif', input.patternId);
    if (input.target.type !== 'ALL') required(input.target.id, 'La cible');
    const schedule = {
      id: nextId('schedule'),
      target: input.target,
      patternId: input.patternId,
      anchor: input.anchor ?? input.startDate,
      offset: input.offset ?? 0,
      layer: input.layer?.trim() || 'base',
      priority: input.priority ?? 0,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      status: 'ACTIVE' as const,
    };
    return { schedule, next: { ...data().time, schedules: [...data().time.schedules, schedule] } };
  };

  const exception = (
    employmentId: string,
    day: DateOnly,
    operation: 'REPLACE' | 'ADD',
    segments: TimeData['exceptions'][number]['segments'],
    reason: string,
    origin: 'MANUAL' | 'SWAP',
  ) => ({
    id: nextId('exception'),
    employmentId,
    date: day,
    operation,
    segments,
    reason,
    origin,
    createdBy: actor(),
    status: 'APPROVED' as const,
  });

  return {
    async saveTimeNature(input) {
      const nature = {
        ...input,
        code: required(input.code, 'Le code').toUpperCase(),
        name: required(input.name, 'Le nom'),
      };
      const time = data().time;
      commit({ ...time, natures: [...time.natures.filter((n) => n.code !== nature.code), nature] });
      audit('time-nature.save', 'time-nature', nature.code, `Nature de temps ${nature.name}`);
      save();
      return nature;
    },

    async publishDayTemplate(input) {
      date(input.effectiveFrom, 'effectiveFrom');
      assertNothingClosedFrom(data().time, input.effectiveFrom);
      assertDayDefinition(input.definition, data().time.natures);
      const time = data().time;
      const code = required(input.code, 'Le code');
      if (time.templates.some((t) => t.code === code && t.id !== input.templateId))
        throw conflict(`Code déjà utilisé : ${code}`);
      const current = time.templates.find((t) => t.id === input.templateId);
      if (input.templateId && !current) throw notFound('Gabarit', input.templateId);
      const template = {
        id: current?.id ?? nextId('day'),
        code,
        name: required(input.name, 'Le nom'),
        versions: [
          ...(current?.versions ?? []),
          { ...input.definition, version: (current?.versions.length ?? 0) + 1, effectiveFrom: input.effectiveFrom },
        ],
      };
      const next = { ...time, templates: [...time.templates.filter((t) => t.id !== template.id), template] };
      if (current) check(next, everyone(), input.effectiveFrom);
      commit(next);
      audit(
        'day-template.publish',
        'day-template',
        template.id,
        `Gabarit ${code}, version ${template.versions.length}`,
      );
      save();
      return template;
    },

    async publishWorkPattern(input) {
      date(input.effectiveFrom, 'effectiveFrom');
      assertNothingClosedFrom(data().time, input.effectiveFrom);
      assertPatternDefinition(input.definition, data().time.templates);
      const time = data().time;
      const code = required(input.code, 'Le code');
      if (time.patterns.some((p) => p.code === code && p.id !== input.patternId))
        throw conflict(`Code déjà utilisé : ${code}`);
      const current = time.patterns.find((p) => p.id === input.patternId);
      if (input.patternId && !current) throw notFound('Motif', input.patternId);
      const pattern = {
        id: current?.id ?? nextId('pattern'),
        code,
        name: required(input.name, 'Le nom'),
        versions: [
          ...(current?.versions ?? []),
          { ...input.definition, version: (current?.versions.length ?? 0) + 1, effectiveFrom: input.effectiveFrom },
        ],
      };
      const next = { ...time, patterns: [...time.patterns.filter((p) => p.id !== pattern.id), pattern] };
      if (current) check(next, everyone(), input.effectiveFrom);
      commit(next);
      audit('work-pattern.publish', 'work-pattern', pattern.id, `Motif ${code}, version ${pattern.versions.length}`);
      save();
      return pattern;
    },

    async simulateSchedule(input): Promise<Simulation> {
      const { next } = candidate(input);
      return simulate(context(next), everyone(), input.startDate, simulationEnd(input.startDate));
    },

    async assignSchedule(input) {
      const { schedule, next } = candidate(input);
      const warnings = check(next, everyone(), input.startDate);
      commit(next);
      audit('schedule.assign', 'schedule', schedule.id, `Affectation horaire à partir du ${schedule.startDate}`);
      save();
      return { schedule, warnings };
    },

    async endSchedule({ scheduleId, endDate }) {
      date(endDate, 'endDate');
      assertPeriodOpen(data().time, endDate);
      const found = data().time.schedules.find((s) => s.id === scheduleId);
      if (!found) throw notFound('Affectation horaire', scheduleId);
      if (compareDateOnly(endDate, found.startDate) < 0) throw validation('La fin précède le début');
      found.endDate = endDate;
      found.status = 'ENDED';
      audit('schedule.end', 'schedule', found.id, `Fin d’horaire au ${endDate}`);
      save();
      return found;
    },

    async setScheduleException(input) {
      date(input.date, 'date');
      assertPeriodOpen(data().time, input.date);
      if (!data().employments.some((e) => e.id === input.employmentId)) throw notFound('Emploi', input.employmentId);
      if (input.segments.length) {
        assertDayDefinition(
          { mode: 'FIXED', segments: input.segments, tolerance: { lateMinutes: 0, earlyMinutes: 0 } },
          data().time.natures,
        );
      }
      const created = exception(
        input.employmentId,
        input.date,
        input.operation,
        input.segments,
        required(input.reason, 'Le motif'),
        'MANUAL',
      );
      const time = data().time;
      const next = { ...time, exceptions: [...time.exceptions, created] };
      check(next, [input.employmentId], addDays(input.date, -7), addDays(input.date, 7));
      commit(next);
      audit('schedule-exception.create', 'schedule-exception', created.id, `Exception d’horaire le ${input.date}`);
      save();
      return created;
    },

    async cancelScheduleException({ exceptionId }) {
      const found = data().time.exceptions.find((e) => e.id === exceptionId);
      if (!found) throw notFound('Exception', exceptionId);
      assertPeriodOpen(data().time, found.date);
      found.status = 'CANCELLED';
      audit('schedule-exception.cancel', 'schedule-exception', found.id, `Exception annulée (${found.date})`);
      save();
      return found;
    },

    async swapShifts(input) {
      const { fromEmploymentId: from, toEmploymentId: to, returnDate } = input;
      if (from === to) throw validation('L’échange demande deux employés différents');
      const reason = required(input.reason, 'Le motif');
      const time = data().time;
      const move = (giver: string, taker: string, day: DateOnly) => {
        date(day, 'date');
        assertPeriodOpen(time, day);
        const given = resolveDay(giver, day, context());
        if (!given.segments.length) throw conflict(`Aucune vacation à céder le ${day}`);
        if (resolveDay(taker, day, context()).segments.length)
          throw conflict(`L’employé qui reprend travaille déjà le ${day}`);
        return [
          exception(giver, day, 'REPLACE', [], reason, 'SWAP'),
          exception(taker, day, 'REPLACE', given.segments, reason, 'SWAP'),
        ];
      };
      const created = [...move(from, to, input.date), ...(returnDate ? move(to, from, returnDate) : [])];
      const days = [input.date, returnDate ?? input.date].sort();
      const next = { ...time, exceptions: [...time.exceptions, ...created] };
      check(next, [from, to], addDays(days[0], -7), addDays(days[1], 7));
      commit(next);
      audit('schedule.swap', 'schedule-exception', created[0].id, `Échange de vacation le ${input.date}`);
      save();
      return created;
    },

    async saveWorkRule(input) {
      const name = required(input.name, 'Le nom');
      if (!Number.isFinite(input.threshold) || input.threshold <= 0) throw validation('Le seuil doit être positif');
      date(input.validFrom, 'validFrom');
      const rule = { ...input, name, id: input.id ?? nextId('rule') };
      const time = data().time;
      commit({ ...time, rules: [...time.rules.filter((r) => r.id !== rule.id), rule] });
      audit('work-rule.save', 'work-rule', rule.id, `Règle « ${name} » ${rule.active ? 'active' : 'inactive'}`);
      save();
      return rule;
    },

    async grantRuleWaiver(input) {
      const approver = actor();
      if (!approver) throw validation('Emploi du valideur requis');
      if (approver === input.employmentId) throw conflict('Un employé ne peut pas s’accorder une dérogation');
      date(input.from, 'from');
      date(input.to, 'to');
      if (compareDateOnly(input.from, input.to) > 0) throw validation('La fin précède le début');
      const rule = data().time.rules.find((r) => r.id === input.ruleId);
      if (!rule) throw notFound('Règle', input.ruleId);
      if (rule.severity !== 'DEROGABLE') throw conflict('Cette règle n’admet pas de dérogation');
      const waiver = {
        ...input,
        reason: required(input.reason, 'Le motif'),
        id: nextId('waiver'),
        approverEmploymentId: approver,
      };
      data().time.waivers.push(waiver);
      audit(
        'rule-waiver.grant',
        'rule-waiver',
        waiver.id,
        `Dérogation à « ${rule.name} » du ${input.from} au ${input.to}`,
      );
      save();
      return waiver;
    },

    async saveTimePolicy(input) {
      if (Object.values(input.overtimeRates).some((rate) => !Number.isFinite(rate) || rate < 0)) {
        throw validation('Les majorations doivent être positives');
      }
      data().time.policy = input;
      audit('time-policy.save', 'time-policy', 'policy', 'Politique de temps mise à jour');
      save();
      return input;
    },

    async saveCoverageRequirement(input) {
      if (input.end <= input.start || input.minimum < 1) throw validation('Intervalle ou effectif invalide');
      const requirement = { ...input, label: required(input.label, 'Le libellé'), id: input.id ?? nextId('coverage') };
      const time = data().time;
      commit({ ...time, coverage: [...time.coverage.filter((c) => c.id !== requirement.id), requirement] });
      audit('coverage.save', 'coverage', requirement.id, `Besoin « ${requirement.label} »`);
      save();
      return requirement;
    },

    async saveHoliday(input) {
      date(input.date, 'date');
      assertPeriodOpen(data().time, input.date);
      const holiday = { ...input, name: required(input.name, 'Le nom'), id: input.id ?? nextId('holiday') };
      data().holidays = [...data().holidays.filter((h) => h.id !== holiday.id), holiday];
      audit('holiday.save', 'holiday', holiday.id, `Jour férié ${holiday.name} (${holiday.date})`);
      save();
      return holiday;
    },

    async closeTimePeriod({ month }) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw validation('Le mois doit être au format AAAA-MM');
      if (month >= todayDateOnly().slice(0, 7)) throw conflict('Seul un mois terminé peut être clôturé');
      if (data().time.closures.some((c) => c.month === month)) throw conflict('Cette période est déjà clôturée');
      const ctx = timeContext(data(), snapshot);
      const open = data().employments.find((e) =>
        pairPunches(presenceCheckins(data().presenceEvents, data().presenceSources), e.id).some(
          (p) => p.in.at.startsWith(month) && !p.out,
        ),
      );
      if (open) throw conflict('Des journées ne sont pas clôturées : corriger les pointages avant de clôturer');
      for (const employment of data().employments) {
        const totals: Record<LedgerCounter, number> = {
          PLANNED: 0,
          WORKED: 0,
          NIGHT: 0,
          SUNDAY: 0,
          HOLIDAY: 0,
          BEYOND_PLAN: 0,
          OVERTIME: 0,
        };
        for (const day of datesInMonth(month)) {
          const record = computeAttendanceAt(employment.id, day, ctx);
          if (!record) continue;
          const quantities = qualify(record, record.planned ?? resolveDay(employment.id, day, ctx), ctx);
          totals.PLANNED += quantities.planned;
          totals.WORKED += quantities.worked;
          totals.NIGHT += quantities.night;
          totals.SUNDAY += quantities.sunday;
          totals.HOLIDAY += quantities.holiday;
          totals.BEYOND_PLAN += quantities.beyondPlan;
        }
        totals.OVERTIME = data()
          .overtimeRequests.filter(
            (r) => r.employmentId === employment.id && r.status === 'APPROVED' && r.date.startsWith(month),
          )
          .reduce((sum, r) => sum + r.minutes, 0);
        for (const [counter, minutes] of Object.entries(totals) as [LedgerCounter, number][]) {
          if (minutes > 0) {
            data().time.ledger.push({
              id: nextId('ledger'),
              employmentId: employment.id,
              month,
              counter,
              minutes,
              origin: `closure:${month}`,
            });
          }
        }
      }
      const closure = { month, closedOn: todayDateOnly(), closedBy: actor() };
      data().time.closures.push(closure);
      audit('time-period.close', 'time-period', month, `Clôture de la période ${month}`);
      save();
      return closure;
    },
  };
}
