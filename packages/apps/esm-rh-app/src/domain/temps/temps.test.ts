import { describe, expect, it } from 'vitest';
import type { Employment } from '../hr';
import { parseDimensionSnapshot } from '../dimensions';
import { countLeaveDays } from '../leave';
import { seedTime } from '../../data/demo/time-seed';
import rawSnapshot from '../../data/demo/dimensions.snapshot.json';
import type { WorkRule } from './model';
import { parseSegments } from './notation';
import { computeAttendanceAt, qualify, type AttendanceContext } from './qualify';
import { resolveDay, scheduledWorkDay } from './resolve';
import { effectiveRules } from './rules';
import { simulate } from './simulate';
import { staffingAt } from './coverage';
import { assertDayDefinition } from './validate';

const snapshot = parseDimensionSnapshot(rawSnapshot);
const root = snapshot.dimensions.find((d) => d.code === 'UNIV')!.id;
const team = ['a', 'b', 'c', 'd'];
const employment = (id: string): Employment => ({
  id,
  personId: `p-${id}`,
  legalEmployerDimensionId: root,
  contractType: 'CDI',
  startDate: '2024-01-01',
  endDate: null,
  status: 'ACTIVE',
});

/** La clinique du document d'architecture : quatre équipes, rotation de 8 jours. */
function clinic(): AttendanceContext {
  const time = seedTime({ morningEmploymentIds: [], rotationEmploymentIds: team, rootDimensionId: root });
  time.schedules = time.schedules.map((s) => (s.patternId === 'pattern-rotation' ? { ...s, anchor: '2027-01-01' } : s));
  return {
    time,
    employments: [...team, 'office'].map(employment),
    assignments: [],
    positions: [],
    holidays: [],
    checkins: [],
    leaveRequests: [],
    snapshot,
  };
}

const templateAt = (ctx: AttendanceContext, id: string, date: string) => resolveDay(id, date, ctx).provenance[0]?.templateId ?? null;

describe('résolution', () => {
  it('décale les équipes dans le même motif', () => {
    const ctx = clinic();
    expect(team.map((id) => templateAt(ctx, id, '2027-01-12'))).toEqual(['day-shift-a', 'day-shift-n', null, 'day-shift-m']);
  });

  it('préfère la cible la plus précise et refuse de choisir entre égales', () => {
    const ctx = clinic();
    expect(resolveDay('office', '2027-01-12', ctx).workMinutes).toBe(480);
    ctx.time.schedules.push({ ...ctx.time.schedules[0], id: 'twin', patternId: 'pattern-morning' });
    const day = resolveDay('office', '2027-01-12', ctx);
    expect(day.conflicts).toHaveLength(1);
    expect(day.segments).toEqual([]);
  });

  it('chôme les fériés selon le motif et superpose les couches', () => {
    const ctx = clinic();
    ctx.holidays = [{ id: 'h', date: '2027-01-12', name: 'Férié' }];
    expect(resolveDay('office', '2027-01-12', ctx).segments).toEqual([]);
    ctx.holidays = [];
    ctx.time.exceptions.push({ id: 'x', employmentId: 'office', date: '2027-01-12', operation: 'ADD', segments: parseSegments('18:00-22:00', 'ON_CALL'), reason: 'astreinte', origin: 'MANUAL', status: 'APPROVED' });
    const day = resolveDay('office', '2027-01-12', ctx);
    expect(day.segments.map((s) => s.nature)).toContain('ON_CALL');
    expect(day.workMinutes).toBe(480);
  });

  it('applique la nouvelle version à sa date seulement', () => {
    const ctx = clinic();
    const standard = ctx.time.templates.find((t) => t.id === 'day-standard')!;
    standard.versions.push({ ...standard.versions[0], version: 2, effectiveFrom: '2027-02-01', segments: parseSegments('08:00-12:00') });
    expect(resolveDay('office', '2027-01-29', ctx).workMinutes).toBe(480);
    expect(resolveDay('office', '2027-02-01', ctx).workMinutes).toBe(240);
  });

  it('décompte un congé selon l’horaire de la personne', () => {
    const ctx = clinic();
    // Équipe A, 1er au 8 janvier : un cycle complet, six vacations.
    expect(countLeaveDays('2027-01-01', '2027-01-08', [], { workDay: scheduledWorkDay('a', ctx) })).toBe(6);
  });
});

describe('règles', () => {
  it('retient la plus protectrice et n’assouplit la loi que si elle l’autorise', () => {
    const law: WorkRule = { id: 'law', name: 'loi', measure: 'REST_BETWEEN_DAYS_HOURS', threshold: 12, severity: 'DEROGABLE', source: 'LAW', validFrom: '2024-01-01', active: true };
    const agreement: WorkRule = { ...law, id: 'agreement', threshold: 11, source: 'AGREEMENT' };
    const pick = (rules: WorkRule[]) => effectiveRules(rules, employment('a'), [root], '2027-01-01').map((r) => r.id);
    expect(pick([law, agreement])).toEqual(['law']);
    expect(pick([{ ...law, overridableByAgreement: true }, agreement])).toEqual(['agreement']);
  });

  it('accepte la rotation et signale une nuit de neuf heures', () => {
    const ctx = clinic();
    expect(simulate(ctx, team, '2027-01-01', '2027-02-25').violations).toEqual([]);
    const night = ctx.time.templates.find((t) => t.id === 'day-shift-n')!;
    night.versions[0].segments = parseSegments('18:00-06:00');
    expect(simulate(ctx, ['b'], '2027-01-01', '2027-02-25').violations.map((v) => v.ruleId)).toContain('rule-night');
  });

  it('couvre la nuit, pause sur place comprise', () => {
    const [night] = staffingAt('2027-01-12', clinic());
    expect(night).toMatchObject({ missing: 0, present: ['b'] });
  });
});

describe('réalisé', () => {
  it('qualifie une nuit prolongée', () => {
    const ctx = clinic();
    ctx.checkins = [
      { id: '1', employmentId: 'b', logType: 'IN', at: '2027-01-12T21:55' },
      { id: '2', employmentId: 'b', logType: 'OUT', at: '2027-01-13T06:40' },
    ];
    const record = computeAttendanceAt('b', '2027-01-12', ctx)!;
    expect(record).toMatchObject({ status: 'PRESENT', lateEntry: false, earlyExit: false });
    const quantities = qualify(record, record.planned!, ctx);
    expect(quantities.planned).toBe(450);
    expect(quantities.beyondPlan).toBe(quantities.worked - 450);
    expect(quantities.night).toBeGreaterThan(400);
  });
});

describe('cohérence', () => {
  it('refuse deux segments qui se chevauchent', () => {
    const { natures } = clinic().time;
    const definition = { mode: 'FIXED' as const, segments: [...parseSegments('08:00-12:00'), ...parseSegments('11:00-13:00')], tolerance: { lateMinutes: 0, earlyMinutes: 0 } };
    expect(() => assertDayDefinition(definition, natures)).toThrow();
  });
});
