import { describe, expect, it } from 'vitest';
import { personCategory, type Employment } from './hr';

const contract = (patch: Partial<Employment>) =>
  ({ id: 'e', personId: 'p', startDate: '2026-01-01', endDate: null, status: 'ACTIVE', ...patch }) as Employment;

describe('candidat, employé, ancien employé', () => {
  it('est candidat sans contrat', () => {
    expect(personCategory('p', [], '2026-06-01')).toBe('CANDIDATE');
  });
  it('est employé avec un contrat en cours ou à venir', () => {
    expect(personCategory('p', [contract({})], '2026-06-01')).toBe('EMPLOYEE');
    expect(personCategory('p', [contract({ status: 'SCHEDULED', startDate: '2027-01-01' })], '2026-06-01')).toBe('EMPLOYEE');
  });
  it('est ancien employé quand tous ses contrats sont finis', () => {
    expect(personCategory('p', [contract({ status: 'TERMINATED' })], '2026-06-01')).toBe('FORMER');
    expect(personCategory('p', [contract({ endDate: '2026-05-31' })], '2026-06-01')).toBe('FORMER');
    expect(personCategory('p', [contract({ status: 'TERMINATED', endDate: '2026-12-31' })], '2026-06-01')).toBe('EMPLOYEE');
  });
});
