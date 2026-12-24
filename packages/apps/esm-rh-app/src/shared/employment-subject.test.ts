import { describe, expect, it } from 'vitest';
import { employmentSubject } from './employment-subject';

describe('libellé d’une relation de travail', () => {
  it('montre la personne et ses affectations en cours, pas un « emploi »', () => {
    const label = employmentSubject(
      { id: 'e1', personId: 'p1', legalEmployerDimensionId: 'd1', contractType: 'CDI', startDate: '2026-01-01', endDate: null, status: 'active' } as never,
      [{ id: 'p1', firstName: 'Ada', lastName: 'Test', fullName: 'Ada Test', status: 'active' } as never],
      [{ employmentId: 'e1', positionId: 'x', startDate: '2026-01-01', endDate: null, status: 'active' } as never],
      [{ id: 'x', title: 'Comptable' } as never],
      '2026-12-23',
    );
    expect(label).toBe('Ada Test — Comptable');
  });
});
