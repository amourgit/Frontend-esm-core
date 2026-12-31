import { describe, expect, it } from 'vitest';
import { recruitmentApplications, recruitmentOffers, type TrunkSources } from './trunk';

const posting = {
  id: 'p1',
  reference: 'AC-1',
  title: 'Appel',
  positionId: 'pos',
  typeCode: 'T',
  opensOn: '2027-01-01',
  closesOn: '2027-01-31',
  seats: 1,
  status: 'OPEN' as const,
  needId: 'n1',
};

const sources: TrunkSources = {
  today: '2027-02-01',
  postings: [posting],
  openings: [
    { id: 'o1', code: 'OFF-1', title: 'Offre', positionId: 'pos', openings: 2, status: 'ON_HOLD', needId: 'n1' },
  ],
  candidacies: (['c1', 'c2', 'c3'] as const).map((id) => ({
    id,
    postingId: 'p1',
    employmentId: `e-${id}`,
    motivation: 'm',
    appliedOn: '2027-01-02',
    status: 'SELECTED' as const,
    movementId: `m-${id}`,
  })),
  movements: [
    { id: 'm-c1', status: 'IN_REVIEW' },
    { id: 'm-c2', status: 'COMPLETED' },
    { id: 'm-c3', status: 'CANCELLED' },
  ],
  applications: [
    {
      id: 'a1',
      openingId: 'o1',
      firstName: 'A',
      lastName: 'B',
      stage: 'OFFER',
      interviews: [],
      appliedAt: '2027-01-05',
    },
  ],
};

describe('recrutement — tronc commun', () => {
  it('donne aux deux voies des offres et des statuts comparables', () => {
    expect(recruitmentOffers(sources).map((o) => [o.key, o.status])).toEqual([
      ['INTERNAL:p1', 'CLOSED'],
      ['EXTERNAL:o1', 'SUSPENDED'],
    ]);
  });

  it('suit le mouvement d’un candidat interne retenu', () => {
    expect(recruitmentApplications(sources).map((a) => a.stage)).toEqual(['SELECTED', 'HIRED', 'CLOSED', 'PROPOSED']);
  });
});
