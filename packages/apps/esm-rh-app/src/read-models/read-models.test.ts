import { describe, expect, it } from 'vitest';
import type { AttendanceRecord, OvertimeRequest, ShiftType } from '../domain/attendance';
import type { Employment, Person } from '../domain/hr';
import type { PresenceEvent, PresenceSource } from '../domain/presence';
import { buildRhLookups } from './lookups';
import { buildAttendanceDay, buildAttendanceMonth } from './attendance';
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

const SHIFT: ShiftType = {
  id: 'shift-1',
  code: 'J',
  name: 'Journée',
  startTime: '08:00',
  endTime: '17:00',
  lateGraceMinutes: 15,
  earlyGraceMinutes: 15,
  active: true,
};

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
  const attendances = [
    attendance({ lateEntry: true, earlyExit: true, punches: [{ inTime: `${DAY}T08:45`, outTime: `${DAY}T17:05` }] }),
  ];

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
// buildAttendanceDay
// ---------------------------------------------------------------------------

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
        shiftTypeId: 'shift-1',
        inTime: `${DAY}T08:45`,
        outTime: `${DAY}T17:05`,
        workedMinutes: 500,
        lateEntry: true,
        earlyExit: true,
        punches: [{ inTime: `${DAY}T08:45`, outTime: `${DAY}T17:05` }],
      }),
    ],
    overtimeRequests: overtime,
    shiftTypes: [SHIFT],
    lookups: LOOKUPS,
    date: DAY,
    nowMinutes: 18 * 60,
    today: DAY,
  });

  it('construit les lignes croisées (nom, photo, horaire, plages, HS)', () => {
    const row = day.rows[0];
    expect(row.record.employmentId).toBe('emp-1');
    expect(row.name).toBe('Awa Diallo');
    expect(row.initials).toBe('AD');
    expect(row.photoUrl).toBe('https://img/awa.png');
    expect(row.shift?.code).toBe('J');
    // Plages triées par heure : absence résiduelle (08:00 → 08:45) puis présence.
    expect(row.ranges.map((range) => range.kind)).toEqual(['ABSENCE', 'PRESENCE']);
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

  it('détecte une journée non clôturée (pointage ouvert sur jour passé)', () => {
    const unclosed = buildAttendanceDay({
      attendances: [attendance({ inTime: `${DAY}T08:45`, punches: [{ inTime: `${DAY}T08:45` }] })],
      shiftTypes: [SHIFT],
      lookups: LOOKUPS,
      date: DAY,
      nowMinutes: 18 * 60,
      today: '2025-03-04',
    });
    expect(unclosed.rows[0].unclosed).toBe(true);
    expect(unclosed.summary.unclosedDays).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// buildAttendanceMonth
// ---------------------------------------------------------------------------

describe('buildAttendanceMonth', () => {
  const month = buildAttendanceMonth({
    attendances: [
      attendance({
        employmentId: 'emp-1',
        inTime: `${DAY}T09:00`,
        outTime: `${DAY}T17:00`,
        punches: [{ inTime: `${DAY}T09:00`, outTime: `${DAY}T17:00` }],
      }),
      attendance({ employmentId: 'emp-2', date: DAY, status: 'ABSENT' }),
      attendance({
        employmentId: 'emp-1',
        date: '2025-03-02',
        inTime: '2025-03-02T08:00',
        punches: [{ inTime: '2025-03-02T08:00' }],
      }),
    ],
    shiftTypes: [SHIFT],
    lookups: LOOKUPS,
    dates: ['2025-03-04', DAY, '2025-03-02'],
    nowMinutes: 12 * 60,
    today: '2025-03-04',
  });

  it("produit une ligne par date demandée, dans l'ordre", () => {
    expect(month.map((day) => day.date)).toEqual(['2025-03-04', DAY, '2025-03-02']);
    expect(month[0].rows).toHaveLength(0);
    expect(month[1].rows).toHaveLength(2);
    expect(month[2].rows).toHaveLength(1);
  });

  it('croise présents, retards et alertes de journée non clôturée', () => {
    const day = month[1];
    expect(day.present.map((row) => row.record.employmentId)).toEqual(['emp-1']);
    expect(day.lates).toBe(0);
    expect(day.openAlert).toBe(false);
    // 2025-03-02 : pointage ouvert sur jour passé → alerte.
    expect(month[2].openAlert).toBe(true);
  });
});
