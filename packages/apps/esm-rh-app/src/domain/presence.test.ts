import { describe, expect, it } from 'vitest';
import {
  buildPresenceEvent,
  cancelPresenceEvent,
  comparePresenceEvents,
  presenceCheckins,
  presenceEventsOfDay,
  presenceSourceIdForDevice,
  summarizePresenceDay,
  type PresenceEvent,
  type PresenceSource,
} from './presence';

const SOURCES: PresenceSource[] = [
  { id: 'source-reception', code: 'RECEPTION', name: 'Réception', kind: 'RECEPTION', active: true },
  { id: 'source-badgeuse', code: 'BADGEUSE', name: 'Badgeuse', kind: 'BADGE_READER', active: true },
  { id: 'source-mobile', code: 'MOBILE', name: 'Mobile', kind: 'MOBILE', active: false },
];

function event(partial: Partial<PresenceEvent>): PresenceEvent {
  return {
    id: partial.id ?? 'e1',
    employmentId: 'emp-1',
    kind: 'IN',
    occurredAt: '2025-03-03T08:30',
    recordedAt: '2025-03-03T08:30',
    sourceId: 'source-reception',
    status: 'CONFIRMED',
    ...partial,
  };
}

describe('presenceSourceIdForDevice', () => {
  it('résout par le code de la source, insensible à la casse', () => {
    expect(presenceSourceIdForDevice(SOURCES, 'Badgeuse')).toBe('source-badgeuse');
    expect(presenceSourceIdForDevice(SOURCES, 'reception')).toBe('source-reception');
  });

  it('ignore les sources inactives et retombe sur la première active', () => {
    expect(presenceSourceIdForDevice(SOURCES, 'mobile')).toBe('source-reception');
    expect(presenceSourceIdForDevice(SOURCES, undefined)).toBe('source-reception');
  });
});

describe('buildPresenceEvent', () => {
  it('valide les horodatages et complète recordedAt', () => {
    const built = buildPresenceEvent(
      { employmentId: 'emp-1', kind: 'IN', occurredAt: '2025-03-03T08:30', sourceId: 'source-reception' },
      'e1',
    );
    expect(built.status).toBe('RECORDED');
    expect(built.recordedAt).toBe('2025-03-03T08:30');
  });

  it('exige un motif pour une annulation', () => {
    expect(() =>
      buildPresenceEvent(
        { employmentId: 'emp-1', kind: 'IN', occurredAt: '2025-03-03T08:30', sourceId: 's', status: 'CANCELLED' },
        'e1',
      ),
    ).toThrow();
  });
});

describe('presenceEventsOfDay / summarizePresenceDay', () => {
  const events: PresenceEvent[] = [
    event({ id: 'out', kind: 'OUT', occurredAt: '2025-03-03T17:00' }),
    event({ id: 'in2', kind: 'IN', occurredAt: '2025-03-03T13:00' }),
    event({ id: 'in1', kind: 'IN', occurredAt: '2025-03-03T08:30' }),
    event({ id: 'cancelled', kind: 'IN', occurredAt: '2025-03-03T07:00', status: 'CANCELLED' }),
    event({ id: 'other-day', kind: 'IN', occurredAt: '2025-03-04T08:30' }),
    event({ id: 'other-emp', employmentId: 'emp-2', kind: 'IN', occurredAt: '2025-03-03T09:00' }),
  ];

  it('trie par occurredAt et exclut annulés, autres jours et autres emplois', () => {
    const day = presenceEventsOfDay(events, 'emp-1', '2025-03-03');
    expect(day.map((item) => item.id)).toEqual(['in1', 'in2', 'out']);
  });

  it('synthétise arrivées, départs et journée clôturée', () => {
    const summary = summarizePresenceDay(events, 'emp-1', '2025-03-03');
    expect(summary.arrivals).toBe(2);
    expect(summary.departures).toBe(1);
    expect(summary.firstArrivalAt).toBe('2025-03-03T08:30');
    expect(summary.lastDepartureAt).toBe('2025-03-03T17:00');
    expect(summary.openDay).toBe(true);
  });

  it('détecte une journée ouverte (IN sans OUT)', () => {
    const summary = summarizePresenceDay([event({ id: 'in', kind: 'IN' })], 'emp-1', '2025-03-03');
    expect(summary.openDay).toBe(true);
    expect(summary.lastDepartureAt).toBeUndefined();
  });
});

describe('cancelPresenceEvent', () => {
  it('annule un événement RECORDED et refuse un CONFIRMED', () => {
    const recorded = event({ id: 'r1', status: 'RECORDED' });
    const cancelled = cancelPresenceEvent([recorded], 'r1', 'erreur de saisie');
    expect(cancelled[0].status).toBe('CANCELLED');
    expect(cancelled[0].note).toBe('erreur de saisie');
    expect(() => cancelPresenceEvent([event({ id: 'c1', status: 'CONFIRMED' })], 'c1', 'x')).toThrow();
  });
});

describe('presenceCheckins', () => {
  it('projette uniquement les événements CONFIRMED en pointages', () => {
    const events: PresenceEvent[] = [
      event({ id: 'e-in', kind: 'IN', occurredAt: '2025-03-03T08:30', checkinId: 'c-in' }),
      event({ id: 'e-out', kind: 'OUT', occurredAt: '2025-03-03T17:00', checkinId: 'c-out' }),
      event({ id: 'e-pending', kind: 'IN', occurredAt: '2025-03-03T09:00', status: 'RECORDED' }),
      event({ id: 'e-cancelled', kind: 'OUT', occurredAt: '2025-03-03T10:00', status: 'CANCELLED' }),
    ];
    const checkins = presenceCheckins(events, SOURCES);
    expect(checkins.map((item) => item.id)).toEqual(['c-in', 'c-out']);
    expect(checkins[0]).toMatchObject({
      employmentId: 'emp-1',
      logType: 'IN',
      at: '2025-03-03T08:30',
      deviceId: 'reception',
    });
  });

  it('déduit un checkinId stable depuis l’id de l’événement', () => {
    const [checkin] = presenceCheckins([event({ id: 'evt-1', kind: 'IN' })], SOURCES);
    expect(checkin.id).toBe('checkin-evt-1');
  });
});

describe('comparePresenceEvents', () => {
  it('compare occurredAt puis recordedAt', () => {
    const a = event({ id: 'a', occurredAt: '2025-03-03T08:30', recordedAt: '2025-03-03T08:35' });
    const b = event({ id: 'b', occurredAt: '2025-03-03T08:30', recordedAt: '2025-03-03T08:31' });
    expect(comparePresenceEvents(b, a)).toBeLessThan(0);
  });
});
