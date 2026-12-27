import { describe, expect, it } from 'vitest';
import { acquiredDays, carriedOverDays, countLeaveDays, hasOverlappingAllocation, leaveBalancesAt, seatAt } from './leave';

describe('politiques de congé', () => {
  it('décompte selon les jours de repos de l’organisation', () => {
    // 2026-12-04 est un vendredi.
    expect(countLeaveDays('2026-12-04', '2026-12-07', [])).toBe(2);
    expect(countLeaveDays('2026-12-04', '2026-12-07', [], { restDays: [5] })).toBe(3);
  });

  it('partage le solde entre les contrats quand il suit la personne', () => {
    const employments = [{ id: 'e1', personId: 'p' }, { id: 'e2', personId: 'p' }] as never;
    const allocations = [
      { employmentId: 'e1', leaveTypeId: 'cp', fromDate: '2026-01-01', toDate: '2026-12-31', allocated: 20 },
    ] as never;
    const requests = [{ employmentId: 'e2', leaveTypeId: 'cp', fromDate: '2026-03-02', totalDays: 5, status: 'APPROVED' }] as never;
    const type = { id: 'cp', scope: 'PERSON' } as never;
    const balances = leaveBalancesAt(allocations, requests, employments, '2026-06-01', [type]);
    expect(balances.map((b) => b.remaining)).toEqual([15, 15]);
  });

  it('reporte le reste de la période précédente, plafonné, sans le recompter ensuite', () => {
    const employments = [{ id: 'e1', personId: 'p' }] as never;
    const type = { id: 'cp', carryForwardMax: 5 } as never;
    const previous = { employmentId: 'e1', leaveTypeId: 'cp', fromDate: '2025-01-01', toDate: '2025-12-31', allocated: 20 };
    const taken = { employmentId: 'e1', leaveTypeId: 'cp', fromDate: '2025-06-02', totalDays: 8, status: 'APPROVED' };
    expect(carriedOverDays(type, 'e1', '2026-01-01', [previous] as never, [taken] as never, employments)).toBe(5);
    const next = { ...previous, fromDate: '2026-01-01', toDate: '2026-12-31', allocated: 25 };
    const [balance] = leaveBalancesAt([previous, next] as never, [taken] as never, employments, '2026-06-01', [type]);
    expect(balance.remaining).toBe(25);
  });

  it('refuse d’attribuer deux fois une même période', () => {
    const type = { id: 'cp' } as never;
    const existing = [{ employmentId: 'e1', leaveTypeId: 'cp', fromDate: '2026-01-01', toDate: '2026-12-31' }] as never;
    const overlaps = (fromDate: string, toDate: string) =>
      hasOverlappingAllocation(type, { employmentId: 'e1', fromDate, toDate }, existing, []);
    expect(overlaps('2026-12-31', '2027-12-31')).toBe(true);
    expect(overlaps('2027-01-01', '2027-12-31')).toBe(false);
  });

  it('acquiert les droits mois par mois, report disponible d’emblée', () => {
    const type = { accrualMode: 'MONTHLY', accrualDaysPerMonth: 2 } as never;
    const allocation = { fromDate: '2026-01-01', allocated: 29, carried: 5 } as never;
    expect(acquiredDays(type, allocation, '2026-01-30')).toBe(5);
    expect(acquiredDays(type, allocation, '2026-01-31')).toBe(7);
    expect(acquiredDays(type, allocation, '2026-12-31')).toBe(29);
  });

  it('tient un solde par affectation quand le type la suit', () => {
    const employments = [{ id: 'e1', personId: 'p' }] as never;
    const allocation = (assignmentId: string, allocated: number) => ({ employmentId: 'e1', assignmentId, leaveTypeId: 't', fromDate: '2026-01-01', toDate: '2026-12-31', allocated });
    const taken = { employmentId: 'e1', assignmentId: 'a2', leaveTypeId: 't', fromDate: '2026-03-02', totalDays: 2, status: 'APPROVED' };
    const balances = leaveBalancesAt([allocation('a1', 10), allocation('a2', 5)] as never, [taken] as never, employments, '2026-06-01', [{ id: 't', scope: 'ASSIGNMENT' } as never]);
    expect(balances.map((b) => [b.assignmentId, b.remaining])).toEqual([['a1', 10], ['a2', 3]]);
  });

  it('déplace le solde à la date de la mutation, pas avant', () => {
    const item = { assignmentId: 'a1', transfers: [{ assignmentId: 'a2', on: '2027-01-01' }] };
    expect([seatAt(item, '2026-12-31'), seatAt(item, '2027-01-01')]).toEqual(['a1', 'a2']);
  });
});
