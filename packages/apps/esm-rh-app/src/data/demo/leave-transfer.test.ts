import { describe, expect, it } from 'vitest';
import { createDemoRhPorts } from './index';
import { demoDimensionId, DEMO_EMPLOYMENT_ALI } from './seed';
import { seatAt } from '../../domain/leave';

describe('mutation et solde par affectation', () => {
  it('transfère le droit même si l’ancienne affectation est clôturée d’abord', async () => {
    const ports = createDemoRhPorts({ persist: false, latencyMs: 0, defaultRole: 'hr-manager' });
    const type = await ports.commands.createLeaveType({
      code: 'POSTE',
      name: 'Congé de poste',
      scope: 'ASSIGNMENT',
      transferOnMove: true,
    });
    const allocation = await ports.commands.allocateLeave({
      employmentId: DEMO_EMPLOYMENT_ALI,
      leaveTypeId: type.id,
      fromDate: '2030-01-01',
      toDate: '2030-12-31',
      allocated: 10,
    });
    const position = await ports.commands.createPosition({
      code: 'MUT-1',
      title: 'Nouveau poste',
      jobId: 'job-administration',
      dimensionId: demoDimensionId('SRV-PERS'),
      validFrom: '2026-01-01',
    });
    const all = await ports.repositories.assignments.list({ pageSize: 10000 });
    const current = all.items.find((a) => a.id === allocation.assignmentId)!;
    await ports.commands.closeAssignment({ assignmentId: current.id, endDate: '2030-05-31' });
    const next = await ports.commands.assignPosition({
      employmentId: DEMO_EMPLOYMENT_ALI,
      positionId: position.id,
      kind: 'primary',
      startDate: '2030-06-01',
      fte: 1,
    });
    const after = await ports.repositories.leaveAllocations.list({ pageSize: 10000 });
    const moved = after.items.find((a) => a.id === allocation.id)!;
    expect([seatAt(moved, '2030-05-31'), seatAt(moved, '2030-06-01')]).toEqual([current.id, next.id]);
  });
});
