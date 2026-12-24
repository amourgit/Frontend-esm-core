import { describe, expect, it } from 'vitest';
import { countLeaveDays, leaveBalancesAt } from './leave';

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
    const requests = [{ employmentId: 'e2', leaveTypeId: 'cp', totalDays: 5, status: 'APPROVED' }] as never;
    const type = { id: 'cp', scope: 'PERSON' } as never;
    const balances = leaveBalancesAt(allocations, requests, employments, '2026-06-01', [type]);
    expect(balances.map((b) => b.remaining)).toEqual([15, 15]);
  });
});
