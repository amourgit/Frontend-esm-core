import { describe, expect, it } from 'vitest';
import { buildDirectory } from './build-directory';

const labels = { available: 'En poste', away: 'En congé', offline: 'Sans emploi actif', candidate: 'Candidat', former: 'Ancien employé' };
const empty = { employments: [], assignments: [], positions: [], dimensions: [], leaveRequests: [], skills: [] };

describe('annuaire du personnel', () => {
  it('projette une personne sans emploi', () => {
    const { employees, dimensions } = buildDirectory(
      { ...empty, persons: [{ id: 'p1', firstName: 'Ada', lastName: 'Test', status: 'ACTIVE' }] },
      '2026-12-23',
      labels,
    );
    expect(employees[0]).toMatchObject({ id: 'p1', status: 'offline', dimension: '—', extension: '—' });
    expect(dimensions).toEqual([]);
  });
});

describe('annuaire — personnes sans emploi actif', () => {
  const position = {
    id: 'pos-1',
    code: 'POS',
    title: 'Agent',
    jobId: 'j1',
    dimensionId: 'dim-1',
    validFrom: '2020-01-01',
    validTo: null,
  } as const;
  const sources = {
    ...empty,
    positions: [position],
    dimensions: [{ id: 'dim-1', name: 'Service test' }],
    employments: [
      {
        id: 'emp-1',
        personId: 'p2',
        legalEmployerDimensionId: 'd',
        contractType: 'CDI',
        startDate: '2019-01-01',
        endDate: '2024-06-30',
        status: 'TERMINATED',
        positionTitle: 'Agent',
      } as never,
    ],
    assignments: [
      {
        id: 'asg-1',
        employmentId: 'emp-1',
        positionId: 'pos-1',
        kind: 'primary',
        startDate: '2019-01-01',
        endDate: '2024-06-30',
        fte: 1,
        status: 'ENDED',
      } as never,
    ],
  };

  it('conserve le dernier poste et la dimension d’un agent parti', () => {
    const { employees } = buildDirectory(
      { ...sources, persons: [{ id: 'p2', firstName: 'Ancien', lastName: 'Agent', status: 'LEFT' }] },
      '2026-12-26',
      labels,
    );
    expect(employees[0]).toMatchObject({
      role: 'Agent',
      department: 'Service test',
      dimension: 'Service test',
      status: 'offline',
      outOfService: true,
    });
  });

  it('marque outOfService quand la personne n’a aucune affectation active', () => {
    const active = buildDirectory(
      {
        ...sources,
        persons: [{ id: 'p3', firstName: 'En', lastName: 'Service', status: 'ACTIVE' }],
        employments: [
          {
            id: 'emp-2',
            personId: 'p3',
            legalEmployerDimensionId: 'd',
            contractType: 'CDI',
            startDate: '2020-01-01',
            endDate: null,
            status: 'ACTIVE',
          } as never,
        ],
        assignments: [
          {
            id: 'asg-2',
            employmentId: 'emp-2',
            positionId: 'pos-1',
            kind: 'primary',
            startDate: '2020-01-01',
            endDate: null,
            fte: 1,
            status: 'ACTIVE',
          } as never,
        ],
      },
      '2026-12-26',
      labels,
    );
    expect(active.employees[0].outOfService).toBe(false);
  });
});
