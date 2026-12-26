import { describe, expect, it } from 'vitest';
import { capacityOf, sectionErrors } from '../../domain/poste/profile';
import { POSTE_SECTIONS } from '../../domain/poste/schema';
import { createSeedData } from './seed';

describe('historique de démonstration', () => {
  const data = createSeedData();

  it('donne à chaque poste une fiche valide au regard de ses propres règles', () => {
    expect(data.posteProfiles).toHaveLength(data.positions.length);
    for (const profile of data.posteProfiles!) {
      for (const section of POSTE_SECTIONS) {
        expect(sectionErrors(section, profile.sections[section.id] ?? [])).toEqual([]);
      }
      expect(capacityOf(profile)).toBeGreaterThanOrEqual(1);
    }
  });

  it('ne duplique aucun identifiant', () => {
    for (const list of [data.persons, data.employments, data.assignments, data.leaveRequests, data.leaveAllocations, data.trainingEnrollments!]) {
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    }
  });
});
