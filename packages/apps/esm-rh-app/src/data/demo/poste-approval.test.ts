import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { DEMO_EMPLOYMENT_ALI, DEMO_EMPLOYMENT_MME_N, demoDimensionId } from './seed';

describe('validation d’un poste et règle hors Dimension', () => {
  it('passe par le valideur désigné, puis contrôle l’affectation', async () => {
    const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-manager' });
    await ports.commands.createApprovalCircuit({
      name: 'Postes',
      scope: 'position',
      leaveTypeId: null,
      steps: [{ label: 'RH', approver: 'specific', employmentId: DEMO_EMPLOYMENT_MME_N }],
    });
    const position = await ports.commands.createPosition({
      code: 'TEST-1',
      title: 'Poste neuf',
      jobId: 'job-administration',
      dimensionId: demoDimensionId('SRV-PERS'),
      validFrom: '2026-01-01',
    });
    const move = (lifecycle: 'IN_REVIEW' | 'APPROVED' | 'ACTIVE', actorEmploymentId: string) =>
      ports.commands.setPosteLifecycle({ positionId: position.id, lifecycle, note: '', actorEmploymentId });

    expect((await ports.commands.getPosteProfile(position.id)).lifecycle).toBe('DRAFT');
    await move('IN_REVIEW', DEMO_EMPLOYMENT_ALI);
    await expect(move('APPROVED', DEMO_EMPLOYMENT_ALI)).rejects.toThrow('valideur');
    await expect(
      ports.commands.savePosteSection({ positionId: position.id, sectionId: 'conditions', records: [{}], note: '' }),
    ).rejects.toThrow('verrouillée');
    expect(await ports.commands.listPosteApprovals(DEMO_EMPLOYMENT_MME_N)).toHaveLength(1);
    await move('APPROVED', DEMO_EMPLOYMENT_MME_N);
    expect((await move('ACTIVE', DEMO_EMPLOYMENT_ALI)).lifecycle).toBe('ACTIVE');

    await ports.commands.savePosteSection({
      positionId: position.id,
      sectionId: 'occupancy',
      records: [{ mode: 'INDIVIDUAL', capacity: 1, outsideDimension: 'FORBIDDEN' }],
      note: '',
    });
    await expect(
      ports.commands.assignPosition({
        employmentId: DEMO_EMPLOYMENT_ALI,
        positionId: position.id,
        kind: 'secondary',
        startDate: '2026-12-26',
        fte: 0.1,
        dimensionId: demoDimensionId('FAC-SCI'),
      }),
    ).rejects.toThrow('Dimension');
  });
});
