import { describe, expect, it } from 'vitest';
import type { AttendanceRecord, Checkin, OvertimeRequest } from '../domain/attendance';
import type { Employment, Person } from '../domain/hr';
import type { PlannedDay } from '../domain/temps/resolve';
import type { PresenceEvent, PresenceSource } from '../domain/presence';
import { buildRhLookups } from './lookups';
import { buildAttendanceDay, buildAttendanceRow, dayMinutesOf, hhmmOf } from './attendance';
import { buildPresenceFeed, filterPresenceFeed, presenceFeedSources, presenceFeedStats } from './presence';

// ---------------------------------------------------------------------------
// Fixtures partagées
// ---------------------------------------------------------------------------

const PERSONS: Person[] = [
  {
    id: 'p1',
    firstName: 'Awa',
    lastName: 'Diallo',
    fullName: 'Awa Diallo',
    photoUrl: 'https://img/awa.png',
    status: 'ACTIVE',
  },
  { id: 'p2', firstName: 'Moussa', lastName: 'Ba', status: 'ACTIVE' },
];

const EMPLOYMENTS: Employment[] = [
  {
    id: 'emp-1',
    personId: 'p1',
    legalEmployerDimensionId: 'dim-1',
    contractType: 'CDI',
    startDate: '2024-01-01',
    endDate: null,
    status: 'ACTIVE',
    positionTitle: 'Caissier',
  },
  {
    id: 'emp-2',
    personId: 'p2',
    legalEmployerDimensionId: 'dim-1',
    contractType: 'CDD',
    startDate: '2024-01-01',
    endDate: null,
    status: 'ACTIVE',
    positionTitle: 'Magasinier',
  },
];

const LOOKUPS = buildRhLookups({ employments: EMPLOYMENTS, persons: PERSONS });

const SOURCES: PresenceSource[] = [
  { id: 'src-reception', code: 'RECEPTION', name: 'Réception', kind: 'RECEPTION', location: 'Accueil', active: true },
  { id: 'src-badge', code: 'BADGEUSE', name: 'Badgeuse', kind: 'BADGE_READER', active: true },
];

const DAY = '2025-03-03';
const WORK_NATURES: ReadonlySet<string> = new Set(['WORK']);

function plannedDay(partial: Partial<PlannedDay> = {}): PlannedDay {
  return {
    employmentId: 'emp-1',
    date: DAY,
    scheduled: true,
    mode: 'FIXED',
    segments: [
      { start: 8 * 60, end: 12 * 60, nature: 'WORK' },
      { start: 14 * 60, end: 17 * 60, nature: 'WORK' },
    ],
    workMinutes: 7 * 60,
    tolerance: { lateMinutes: 15, earlyMinutes: 15 },
    provenance: [],
    exceptionIds: [],
    conflicts: [],
    ...partial,
  };
}

function presenceEvent(partial: Partial<PresenceEvent>): PresenceEvent {
  return {
    id: 'e1',
    employmentId: 'emp-1',
    kind: 'IN',
    occurredAt: `${DAY}T08:30`,
    recordedAt: `${DAY}T08:30`,
    sourceId: 'src-reception',
    status: 'CONFIRMED',
    ...partial,
  };
}

function attendance(partial: Partial<AttendanceRecord>): AttendanceRecord {
  return {
    employmentId: 'emp-1',
    date: DAY,
    status: 'PRESENT',
    lateEntry: false,
    earlyExit: false,
    ...partial,
  };
}

function checkin(partial: Partial<Checkin>): Checkin {
  return { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: `${DAY}T08:30`, ...partial };
}

// ---------------------------------------------------------------------------
// buildRhLookups
// ---------------------------------------------------------------------------

describe('buildRhLookups', () => {
  it('expose les index et les accesseurs de croisement', () => {
    expect(LOOKUPS.employmentName('emp-1')).toBe('Awa Diallo');
    expect(LOOKUPS.personOfEmployment('emp-1')?.id).toBe('p1');
    expect(LOOKUPS.photoUrlOf('emp-1')).toBe('https://img/awa.png');
    expect(LOOKUPS.positionTitleOf('emp-1')).toBe('Caissier');
    expect(LOOKUPS.initialsOf('Awa Diallo')).toBe('AD');
  });

  it('retombe proprement sur des valeurs sûres pour les ids inconnus', () => {
    expect(LOOKUPS.employmentName('inconnu')).toBe('inconnu');
    expect(LOOKUPS.photoUrlOf('inconnu')).toBeUndefined();
    expect(LOOKUPS.personOfEmployment('inconnu')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// buildPresenceFeed
// ---------------------------------------------------------------------------

describe('buildPresenceFeed', () => {
  const events: PresenceEvent[] = [
    presenceEvent({
      id: 'out',
      kind: 'OUT',
      occurredAt: `${DAY}T17:05`,
      recordedByEmploymentId: 'emp-2',
      checkinId: 'c-out',
    }),
    presenceEvent({ id: 'in', kind: 'IN', occurredAt: `${DAY}T08:45`, checkinId: 'c-in' }),
    presenceEvent({ id: 'cancelled', kind: 'IN', occurredAt: `${DAY}T07:00`, status: 'CANCELLED' }),
    presenceEvent({
      id: 'pending',
      kind: 'IN',
      occurredAt: `${DAY}T12:00`,
      employmentId: 'emp-2',
      status: 'RECORDED',
      sourceId: 'src-badge',
    }),
  ];
  const attendances = [attendance({ lateEntry: true, earlyExit: true })];

  const feed = buildPresenceFeed({ events, sources: SOURCES, attendances, lookups: LOOKUPS });

  it('exclut les annulés et trie par occurredAt', () => {
    expect(feed.map((item) => item.id)).toEqual(['in', 'pending', 'out']);
  });

  it('croise source, personne, photo et agent réception', () => {
    const first = feed[0];
    expect(first.name).toBe('Awa Diallo');
    expect(first.photoUrl).toBe('https://img/awa.png');
    expect(first.positionTitle).toBe('Caissier');
    expect(first.source?.name).toBe('Réception');
    expect(first.time).toBe('08:45');
    const out = feed[2];
    expect(out.recordedByName).toBe('Moussa Ba');
  });

  it('marque arrivée tardive sur le premier IN et départ anticipé sur le dernier OUT', () => {
    expect(feed[0].lateArrival).toBe(true);
    expect(feed[2].earlyDeparture).toBe(true);
    expect(feed[1].lateArrival).toBe(false);
  });
});

describe('filterPresenceFeed / stats / sources', () => {
  const items = buildPresenceFeed({
    events: [
      presenceEvent({ id: 'a', kind: 'IN', occurredAt: `${DAY}T08:30` }),
      presenceEvent({ id: 'b', kind: 'OUT', occurredAt: `${DAY}T17:00`, employmentId: 'emp-2', sourceId: 'src-badge' }),
    ],
    sources: SOURCES,
    attendances: [],
    lookups: LOOKUPS,
  });

  it('filtre par type, source et recherche', () => {
    expect(filterPresenceFeed(items, { kind: 'OUT' })).toHaveLength(1);
    expect(filterPresenceFeed(items, { sourceId: 'src-badge' })[0].id).toBe('b');
    expect(filterPresenceFeed(items, { query: 'moussa' })).toHaveLength(1);
    expect(filterPresenceFeed(items, { query: 'inconnu' })).toHaveLength(0);
  });

  it('agrège les statistiques et les sources utilisées', () => {
    expect(presenceFeedStats(items)).toEqual({ arrivals: 1, departures: 1, people: 2, sources: 2 });
    expect(presenceFeedSources(items, SOURCES).map((s) => s.id)).toEqual(['src-badge', 'src-reception']);
  });
});

// ---------------------------------------------------------------------------
// buildAttendanceDay / buildAttendanceRow (nouveau modèle temps)
// ---------------------------------------------------------------------------

describe('dayMinutesOf / hhmmOf', () => {
  it('convertit les horodatages en minutes du jour, y compris après minuit', () => {
    expect(dayMinutesOf(DAY, `${DAY}T08:30`)).toBe(8 * 60 + 30);
    expect(dayMinutesOf(DAY, '2025-03-04T06:00')).toBe(24 * 60 + 6 * 60);
    expect(hhmmOf(8 * 60 + 30)).toBe('08:30');
    expect(hhmmOf(24 * 60 + 6 * 60)).toBe('06:00');
  });
});

describe('buildAttendanceRow', () => {
  const checkins: Checkin[] = [
    checkin({ id: 'in', at: `${DAY}T08:45` }),
    checkin({ id: 'out', logType: 'OUT', at: `${DAY}T12:00` }),
    checkin({ id: 'in2', at: `${DAY}T14:05` }),
    checkin({ id: 'out2', logType: 'OUT', at: `${DAY}T17:00` }),
  ];

  const record = attendance({
    planned: plannedDay(),
    inTime: `${DAY}T08:45`,
    outTime: `${DAY}T17:00`,
    workedMinutes: 360,
    lateEntry: true,
  });

  const row = buildAttendanceRow(record, {
    checkins,
    workNatures: WORK_NATURES,
    lookups: LOOKUPS,
    date: DAY,
    nowMinutes: 18 * 60,
    today: DAY,
  });

  it('apparie les pointages et croise nom, photo, poste et journée planifiée', () => {
    expect(row.name).toBe('Awa Diallo');
    expect(row.photoUrl).toBe('https://img/awa.png');
    expect(row.positionTitle).toBe('Caissier');
    expect(row.planned?.workMinutes).toBe(7 * 60);
    expect(row.workSegments).toEqual([
      { start: 8 * 60, end: 12 * 60 },
      { start: 14 * 60, end: 17 * 60 },
    ]);
    expect(row.punches).toHaveLength(2);
    expect(row.punches[0]).toMatchObject({ inMin: 8 * 60 + 45, outMin: 12 * 60 });
  });

  it('calcule les plages présence et absence sur les fenêtres de travail', () => {
    const kinds = row.ranges.map((range) => range.kind);
    // 08:45→12:00 présence, 14:05→17:00 présence ; absence : 08:00→08:45
    // (avant arrivée) et 14:00→14:05. La pause 12:00→14:00 est hors fenêtres.
    expect(kinds).toEqual(['ABSENCE', 'PRESENCE', 'ABSENCE', 'PRESENCE']);
    const absences = row.ranges.filter((range) => range.kind === 'ABSENCE');
    expect(absences).toHaveLength(2);
    expect(absences[0].startMin).toBe(8 * 60);
    expect(absences[0].endMin).toBe(8 * 60 + 45);
    expect(absences[1].startMin).toBe(14 * 60);
    expect(absences[1].endMin).toBe(14 * 60 + 5);
  });

  it('détecte une journée non clôturée sur un jour passé', () => {
    const open = buildAttendanceRow(attendance({ planned: plannedDay(), inTime: `${DAY}T08:45` }), {
      checkins: [checkin({ id: 'in', at: `${DAY}T08:45` })],
      workNatures: WORK_NATURES,
      lookups: LOOKUPS,
      date: DAY,
      nowMinutes: 18 * 60,
      today: '2025-03-04',
    });
    expect(open.unclosed).toBe(true);
    expect(open.ranges.find((range) => range.kind === 'PRESENCE')?.endMin).toBe(17 * 60);
  });
});

describe('buildAttendanceDay', () => {
  const overtime: OvertimeRequest[] = [
    {
      id: 'ot-1',
      employmentId: 'emp-1',
      date: DAY,
      minutes: 60,
      period: 'DAY',
      rate: 0.25,
      status: 'APPROVED',
      createdAt: `${DAY}T10:00`,
    },
    {
      id: 'ot-2',
      employmentId: 'emp-1',
      date: DAY,
      minutes: 30,
      period: 'DAY',
      rate: 0.25,
      status: 'PENDING',
      createdAt: `${DAY}T10:00`,
    },
  ];

  const day = buildAttendanceDay({
    attendances: [
      attendance({ employmentId: 'emp-2', status: 'ABSENT' }),
      attendance({
        planned: plannedDay(),
        inTime: `${DAY}T08:45`,
        outTime: `${DAY}T17:00`,
        workedMinutes: 500,
        lateEntry: true,
      }),
    ],
    checkins: [checkin({ id: 'in', at: `${DAY}T08:45` }), checkin({ id: 'out', logType: 'OUT', at: `${DAY}T17:00` })],
    workNatures: WORK_NATURES,
    overtimeRequests: overtime,
    lookups: LOOKUPS,
    date: DAY,
    nowMinutes: 18 * 60,
    today: DAY,
  });

  it('construit les lignes croisées (nom, photo, plages, HS)', () => {
    const row = day.rows[0];
    expect(row.record.employmentId).toBe('emp-1');
    expect(row.name).toBe('Awa Diallo');
    expect(row.initials).toBe('AD');
    expect(row.overtimeMinutes).toBe(60);
    expect(row.unclosed).toBe(false);
  });

  it("trie présents d'abord puis absents, et agrège le résumé", () => {
    expect(day.rows.map((row) => row.record.status)).toEqual(['PRESENT', 'ABSENT']);
    expect(day.summary.counts.PRESENT).toBe(1);
    expect(day.summary.counts.ABSENT).toBe(1);
    expect(day.summary.workedMinutes).toBe(500);
    expect(day.summary.overtimeMinutes).toBe(60);
    expect(day.summary.unclosedDays).toBe(0);
  });
});
