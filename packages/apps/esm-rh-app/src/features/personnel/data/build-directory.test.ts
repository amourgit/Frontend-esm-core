import { describe, expect, it } from 'vitest';
import { buildDirectory } from './build-directory';

const labels = { available: 'En poste', away: 'En congé', offline: 'Sans emploi actif' };
const empty = { employments: [], assignments: [], positions: [], dimensions: [], leaveRequests: [], skills: [] };

describe('annuaire du personnel', () => {
  it('projette une personne sans emploi', () => {
    const { employees, sites } = buildDirectory(
      { ...empty, persons: [{ id: 'p1', firstName: 'Ada', lastName: 'Test', status: 'ACTIVE' }] },
      '2026-12-23',
      labels,
    );
    expect(employees[0]).toMatchObject({ id: 'p1', status: 'offline', site: '—', extension: '—' });
    expect(sites).toEqual([]);
  });
});
