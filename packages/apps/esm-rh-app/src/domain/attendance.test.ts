import { describe, expect, it } from 'vitest';
import { applyCheckin, datesInMonthRange, pairPunches, type Checkin } from './attendance';

describe('applyCheckin', () => {
  it('alterne IN/OUT et refuse les doublons', () => {
    const checkins: Checkin[] = [];
    const first = applyCheckin(checkins, { employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T08:30' }, 'c1');
    expect(first.checkin.logType).toBe('IN');
    expect(() => applyCheckin([...checkins, first.checkin], { employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T09:00' }, 'c2')).toThrow();
    const out = applyCheckin([...checkins, first.checkin], { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T17:00' }, 'c3');
    expect(out.checkin.logType).toBe('OUT');
    expect(() => applyCheckin([...checkins, first.checkin, out.checkin], { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T18:00' }, 'c4')).toThrow();
  });
});

describe('pointages à cheval sur minuit', () => {
  it('apparie une sortie du lendemain', () => {
    const entry = applyCheckin([], { employmentId: 'emp-1', logType: 'IN', at: '2027-01-12T21:55' }, 'c1').checkin;
    const exit = applyCheckin([entry], { employmentId: 'emp-1', logType: 'OUT', at: '2027-01-13T06:40' }, 'c2').checkin;
    expect(pairPunches([entry, exit], 'emp-1')).toEqual([{ in: entry, out: exit }]);
  });

  it('n’apparie pas une entrée oubliée depuis plus de 20 h', () => {
    const entry: Checkin = { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: '2027-01-11T08:00' };
    expect(() => applyCheckin([entry], { employmentId: 'emp-1', logType: 'OUT', at: '2027-01-12T17:00' }, 'c2')).toThrow();
    expect(applyCheckin([entry], { employmentId: 'emp-1', logType: 'IN', at: '2027-01-12T08:00' }, 'c3').checkin.id).toBe('c3');
  });
});

describe('datesInMonthRange', () => {
  it('énumère les dates d’une plage', () => {
    expect(datesInMonthRange('2025-02-27', '2025-03-02')).toEqual(['2025-02-27', '2025-02-28', '2025-03-01', '2025-03-02']);
  });
});
