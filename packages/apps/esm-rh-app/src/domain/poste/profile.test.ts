import { describe, expect, it } from 'vitest';
import { acceptsAssignment, emptyProfile, occupancyState, revise, sectionErrors } from './profile';
import { POSTE_SECTIONS } from './schema';

const section = (id: string) => POSTE_SECTIONS.find((s) => s.id === id)!;

describe('fiche de poste', () => {
  it('contrôle la capacité et la fin d’un poste temporaire', () => {
    expect(sectionErrors(section('occupancy'), [{ mode: 'INDIVIDUAL', capacity: 3 }])).toEqual(['capacity:individual']);
    expect(sectionErrors(section('occupancy'), [{ mode: 'MULTIPLE', capacity: 3 }])).toEqual([]);
    expect(
      sectionErrors(section('classification'), [{ organisational: ['ORGANIC'], functional: 'SUPPORT', temporal: 'PROJECT' }]),
    ).toEqual(['endsOn:required']);
  });

  it('versionne chaque modification et bloque l’affectation hors état actif', () => {
    const frozen = revise(emptyProfile('p'), { section: 'lifecycle', note: 'gel', date: '2026-12-26' }, { lifecycle: 'FROZEN' });
    expect(frozen.version).toBe(2);
    expect(acceptsAssignment(frozen)).toBe(false);
    expect(acceptsAssignment(undefined)).toBe(true);
  });

  it('distingue vacant, partiel et occupé', () => {
    expect([occupancyState(0, 3), occupancyState(1, 3), occupancyState(1, null)]).toEqual(['VACANT', 'PARTIAL', 'OCCUPIED']);
  });
});
