import { describe, expect, it } from 'vitest';
import { acceptsAssignment, applyScheduled, canDecideApproval, emptyProfile, occupancyState, revise, sectionErrors, type PosteProfile } from './profile';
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

  it('applique une modification à sa date d’effet seulement', () => {
    const planned: PosteProfile = { ...emptyProfile('p'), scheduled: [{ section: 'conditions', records: [{ weeklyHours: 35 }], effectiveOn: '2027-01-01', note: '' }] };
    expect(applyScheduled({ ...planned, scheduled: [...planned.scheduled!] }, '2026-12-31').version).toBe(1);
    const applied = applyScheduled({ ...planned, scheduled: [...planned.scheduled!] }, '2027-01-01');
    expect([applied.version, applied.sections.conditions?.[0]?.weeklyHours, applied.scheduled]).toEqual([2, 35, []]);
  });

  it('interdit de valider sa propre demande', () => {
    const approval = { requestedBy: 'ada', currentStep: 0, steps: [{ label: 'RH', approverEmploymentId: null }] };
    expect([canDecideApproval(approval, 'ada'), canDecideApproval(approval, 'bob')]).toEqual([false, true]);
  });
});
