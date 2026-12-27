// Configuration de temps de démonstration. Les seuils légaux sont à valider par un juriste avant tout usage réel.
import type { DateOnly } from '../../domain/dates';
import type { Holiday } from '../../domain/leave';
import type { DayDefinition, DayTemplate, ScheduleAssignment, Segment, TimeData, WorkPattern } from '../../domain/temps/model';

const SINCE = '2024-01-01';
/** Lundi : origine des cycles hebdomadaires. */
const ANCHOR = '2024-01-01';

const at = (hours: number, minutes = 0) => hours * 60 + minutes;
const work = (start: number, end: number): Segment => ({ start, end, nature: 'WORK' });
const pause = (start: number, end: number): Segment => ({ start, end, nature: 'BREAK' });

function template(id: string, code: string, name: string, definition: DayDefinition): DayTemplate {
  return { id, code, name, versions: [{ ...definition, version: 1, effectiveFrom: SINCE }] };
}

const fixed = (segments: Segment[], minutes = 15): DayDefinition => ({
  mode: 'FIXED',
  segments,
  tolerance: { lateMinutes: minutes, earlyMinutes: minutes },
});

function cycle(id: string, code: string, name: string, positions: (string | null)[]): WorkPattern {
  return { id, code, name, versions: [{ kind: 'CYCLE', positions, holidays: 'OFF', version: 1, effectiveFrom: SINCE }] };
}

const week = (templateId: string) => [templateId, templateId, templateId, templateId, templateId, null, null];

/** Jours fériés gabonais (décret n° 727/1998 modifié) ; les fêtes musulmanes restent provisoires. */
export function seedHolidays(): Holiday[] {
  const moving: Record<number, { easter: string; ascension: string; pentecost: string; fitr: string; adha: string }> = {
    2025: { easter: '04-21', ascension: '05-29', pentecost: '06-09', fitr: '03-31', adha: '06-06' },
    2026: { easter: '04-06', ascension: '05-14', pentecost: '05-25', fitr: '03-20', adha: '05-27' },
    2027: { easter: '03-29', ascension: '05-06', pentecost: '05-17', fitr: '03-10', adha: '05-17' },
  };
  return Object.entries(moving).flatMap(([year, m]) => {
    const rows: [string, string, Partial<Holiday>?][] = [
      ['01-01', 'Jour de l’an'],
      [m.fitr, 'Aïd el-Fitr', { provisional: true }],
      [m.easter, 'Lundi de Pâques'],
      ['04-17', 'Journée nationale de la femme', { recoverable: true }],
      ['05-01', 'Fête du travail'],
      [m.ascension, 'Ascension'],
      [m.pentecost, 'Lundi de Pentecôte'],
      [m.adha, 'Aïd el-Adha', { provisional: true }],
      ['08-15', 'Assomption'],
      ['08-16', 'Fête de l’indépendance'],
      ['08-17', 'Fête de l’indépendance'],
      ['11-01', 'Toussaint'],
      ['12-25', 'Noël'],
    ];
    return rows.map(([day, name, extra], index) => ({
      id: `holiday-${year}-${day}-${index}`,
      date: `${year}-${day}` as DateOnly,
      name,
      ...extra,
    }));
  });
}

export function seedTime(input: {
  morningEmploymentIds: string[];
  rotationEmploymentIds: string[];
  rootDimensionId: string;
}): TimeData {
  const schedule = (
    id: string,
    target: ScheduleAssignment['target'],
    patternId: string,
    anchor = ANCHOR,
    offset = 0,
  ): ScheduleAssignment => ({
    id,
    target,
    patternId,
    anchor,
    offset,
    layer: 'base',
    priority: 0,
    startDate: SINCE,
    endDate: null,
    status: 'ACTIVE',
  });

  return {
    natures: [
      { code: 'WORK', name: 'Travail', work: true, paid: true, presence: 'SITE', onCall: false },
      { code: 'BREAK', name: 'Pause non payée', work: false, paid: false, presence: 'SITE', onCall: false },
      { code: 'REMOTE', name: 'Télétravail', work: true, paid: true, presence: 'REMOTE', onCall: false },
      { code: 'ON_CALL', name: 'Astreinte', work: false, paid: true, presence: 'FREE', onCall: true },
      { code: 'TRAINING', name: 'Formation', work: true, paid: true, presence: 'SITE', onCall: false },
      { code: 'MISSION', name: 'Mission', work: true, paid: true, presence: 'TRAVEL', onCall: false },
    ],
    templates: [
      template('day-standard', 'STD', 'Journée administrative', fixed([work(at(8, 30), at(12, 30)), pause(at(12, 30), at(13)), work(at(13), at(17))])),
      template('day-morning', 'MAT', 'Matin', fixed([work(at(6), at(14))], 10)),
      template('day-shift-m', 'RM', 'Rotation — matin', fixed([work(at(6), at(10)), pause(at(10), at(10, 30)), work(at(10, 30), at(14))], 10)),
      template('day-shift-a', 'RA', 'Rotation — après-midi', fixed([work(at(14), at(18)), pause(at(18), at(18, 30)), work(at(18, 30), at(22))], 10)),
      template('day-shift-n', 'RN', 'Rotation — nuit', fixed([work(at(22), at(26)), pause(at(26), at(26, 30)), work(at(26, 30), at(30))], 10)),
      template('day-flex', 'FLEX', 'Horaire flexible', {
        mode: 'FLEXIBLE',
        segments: [work(at(9), at(12)), work(at(14), at(16))],
        earliestStart: at(7, 30),
        latestStart: at(9),
        requiredMinutes: at(8),
        tolerance: { lateMinutes: 10, earlyMinutes: 10 },
      }),
    ],
    patterns: [
      cycle('pattern-admin', 'ADM', 'Semaine administrative', week('day-standard')),
      cycle('pattern-morning', 'HEB-MAT', 'Semaine du matin', week('day-morning')),
      cycle('pattern-rotation', 'ROT-8', 'Rotation continue 2-2-2-2', [
        'day-shift-m', 'day-shift-m', 'day-shift-a', 'day-shift-a', 'day-shift-n', 'day-shift-n', null, null,
      ]),
      cycle('pattern-flex', 'HEB-FLEX', 'Semaine flexible', week('day-flex')),
      { id: 'pattern-volume', code: 'VAC', name: 'Vacataire — volume mensuel', versions: [{ kind: 'VOLUME', positions: [], volume: { period: 'MONTH', minutes: at(64) }, holidays: 'OFF', version: 1, effectiveFrom: SINCE }] },
    ],
    schedules: [
      schedule('schedule-default', { type: 'ALL' }, 'pattern-admin'),
      ...input.morningEmploymentIds.map((id) => schedule(`schedule-morning-${id}`, { type: 'EMPLOYMENT', id }, 'pattern-morning')),
      // Quatre équipes, même motif, décalées de deux jours.
      ...input.rotationEmploymentIds.map((id, index) => schedule(`schedule-rotation-${id}`, { type: 'EMPLOYMENT', id }, 'pattern-rotation', ANCHOR, index * 2)),
    ],
    exceptions: [],
    rules: [
      { id: 'rule-weekly', name: 'Durée légale hebdomadaire (moyenne)', measure: 'AVERAGE_WEEKLY_HOURS', threshold: 40, windowDays: 56, severity: 'WARNING', source: 'LAW', validFrom: SINCE, active: true, note: 'Code du travail, art. 195 : au-delà, heures supplémentaires.' },
      { id: 'rule-weekly-cap', name: 'Plafond hebdomadaire avec heures supplémentaires', measure: 'AVERAGE_WEEKLY_HOURS', threshold: 60, windowDays: 7, severity: 'BLOCKING', source: 'LAW', validFrom: SINCE, active: true, note: 'Décret n° 726/1998 cité par une source secondaire — à valider.' },
      { id: 'rule-night', name: 'Travail de nuit consécutif', measure: 'NIGHT_CONSECUTIVE_HOURS', threshold: 8, severity: 'BLOCKING', source: 'LAW', validFrom: SINCE, active: true, note: 'Code du travail, art. 202.' },
      { id: 'rule-weekly-rest', name: 'Repos hebdomadaire', measure: 'WEEKLY_REST_HOURS', threshold: 24, severity: 'BLOCKING', source: 'LAW', validFrom: SINCE, active: true, note: 'Code du travail, art. 220.' },
      { id: 'rule-daily-rest', name: 'Repos entre deux journées', measure: 'REST_BETWEEN_DAYS_HOURS', threshold: 12, severity: 'DEROGABLE', source: 'LAW', validFrom: SINCE, active: true, note: 'Seuil à valider par un juriste.' },
    ],
    waivers: [],
    policy: { nightStart: at(21), nightEnd: at(6), overtimeRates: { DAY: 0.25, NIGHT: 0.5, WEEKEND: 0.5 } },
    coverage: [
      { id: 'coverage-night', label: 'Présence de nuit', dimensionId: input.rootDimensionId, start: at(22), end: at(30), minimum: 1, weekdays: [], active: true },
    ],
    ledger: [],
    closures: [],
  };
}
