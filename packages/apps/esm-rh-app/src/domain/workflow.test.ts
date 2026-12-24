import { describe, expect, it } from 'vitest';
import { buildRequestSteps, selectCircuit, type ApprovalCircuit } from './workflow';

const superiors: Record<string, string> = { ada: 'bob', bob: 'cleo' };
const superiorOf = (id: string) => superiors[id] ?? null;

describe('circuits de validation', () => {
  it('résout les étapes dans l’ordre sans jamais désigner le demandeur', () => {
    const steps = buildRequestSteps(
      [
        { label: 'N+1', approver: 'hierarchy' },
        { label: 'N+2', approver: 'hierarchy_next' },
        { label: 'RH', approver: 'specific', employmentId: 'ada' },
      ],
      'ada',
      superiorOf,
    );
    expect(steps.map((s) => s.approverEmploymentId)).toEqual(['bob', 'cleo', null]);
  });

  it('préfère le circuit du type au circuit par défaut', () => {
    const circuits: ApprovalCircuit[] = [
      { id: 'd', name: 'Défaut', leaveTypeId: null, steps: [] },
      { id: 'cp', name: 'CP', leaveTypeId: 'cp', steps: [] },
    ];
    expect(selectCircuit(circuits, 'leave', 'cp')?.id).toBe('cp');
    expect(selectCircuit(circuits, 'leave', 'rtt')?.id).toBe('d');
    expect(selectCircuit(circuits, 'expense')).toBeUndefined();
  });
});
