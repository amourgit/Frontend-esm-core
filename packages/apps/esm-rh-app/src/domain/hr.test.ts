import { describe, expect, it } from 'vitest';
import {
  buildPersonTimeline,
  detectAssignmentConflicts,
  isAssignmentInEffectAt,
  occupancyAt,
  totalFteAt,
  type Assignment,
  type Employment,
  type Mandate,
  type Person,
} from './hr';

const person: Person = { id: 'p1', firstName: 'A', lastName: 'B', status: 'ACTIVE' };
const employment: Employment = {
  id: 'e1',
  personId: 'p1',
  legalEmployerDimensionId: 'd1',
  contractType: 'CDI',
  startDate: '2024-01-01',
  endDate: null,
  status: 'ACTIVE',
};

function assignment(partial: Partial<Assignment>): Assignment {
  return {
    id: partial.id ?? 'a1',
    employmentId: partial.employmentId ?? employment.id,
    positionId: partial.positionId ?? 'pos1',
    kind: partial.kind ?? 'primary',
    startDate: partial.startDate ?? '2025-01-01',
    endDate: partial.endDate ?? null,
    fte: partial.fte ?? 1,
    status: partial.status ?? 'ACTIVE',
  };
}

describe('domain/hr', () => {
  it('déduit vacant / occupé / intérim à une date', () => {
    const interim = assignment({ id: 'a-interim', positionId: 'pos1', kind: 'interim', endDate: '2025-06-30', fte: 0.2 });
    expect(isAssignmentInEffectAt(interim, '2025-03-01')).toBe(true);
    expect(isAssignmentInEffectAt(interim, '2025-07-01')).toBe(false);

    const occupied = occupancyAt([interim], [employment], [person], 'pos1', '2025-03-01');
    expect(occupied.vacant).toBe(false);
    expect(occupied.interimOccupants).toHaveLength(1);
    expect(occupancyAt([interim], [employment], [person], 'pos1', '2025-07-01').vacant).toBe(true);
  });

  it('refuse deux primaires simultanées et un total > 1 ETP', () => {
    const primary1 = assignment({ id: 'a1', kind: 'primary', fte: 0.7 });
    const primary2 = assignment({ id: 'a2', kind: 'primary', fte: 0.3, startDate: '2025-02-01' });
    const conflicts = detectAssignmentConflicts([primary1, primary2], '2025-03-01');
    expect(conflicts.map((conflict) => conflict.code)).toContain('DUPLICATE_PRIMARY');

    const secondary = assignment({ id: 'a3', kind: 'secondary', fte: 0.5 });
    const fteConflicts = detectAssignmentConflicts([primary1, secondary], '2025-03-01');
    expect(fteConflicts.map((conflict) => conflict.code)).toContain('FTE_EXCEEDED');
  });

  it('calcule la quotité totale à une date', () => {
    const list = [
      assignment({ id: 'a1', fte: 0.6 }),
      assignment({ id: 'a2', kind: 'secondary', fte: 0.2, startDate: '2025-01-01', endDate: '2025-06-30' }),
      assignment({ id: 'a3', kind: 'interim', fte: 0.2, startDate: '2025-01-01', endDate: '2025-06-30' }),
    ];
    expect(totalFteAt(list, employment.id, '2025-03-01')).toBeCloseTo(1);
    expect(totalFteAt(list, employment.id, '2025-08-01')).toBeCloseTo(0.6);
  });

  it('construit la frise chronologique triée', () => {
    const mandate: Mandate = {
      id: 'm1',
      employmentId: employment.id,
      dimensionId: 'd1',
      type: 'member',
      startDate: '2024-06-01',
      endDate: '2025-01-31',
      status: 'ENDED',
    };
    const endedEmployment: Employment = { ...employment, endDate: '2025-12-31', status: 'TERMINATED' };
    const timeline = buildPersonTimeline(
      [endedEmployment],
      [assignment({ id: 'a1', endDate: '2025-06-30' })],
      [mandate],
    );
    expect(timeline.map((entry) => entry.kind)).toEqual([
      'employment-start',
      'mandate-start',
      'assignment-start',
      'mandate-end',
      'assignment-end',
      'employment-end',
    ]);
  });
});
