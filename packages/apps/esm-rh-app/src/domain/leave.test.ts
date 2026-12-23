import { describe, expect, it } from 'vitest';
import {
  assertCanDecide,
  checkLeaveRequest,
  countLeaveDays,
  leaveBalancesAt,
  resolveLeaveApprover,
  type Holiday,
  type LeaveAllocation,
  type LeaveRequest,
  type LeaveType,
} from './leave';
import type { Assignment, Employment, Mandate, Person, Position } from './hr';
import { parseDimensionSnapshot } from './dimensions';
import rawSnapshot from '../data/demo/dimensions.snapshot.json';

const holidays: Holiday[] = [
  { id: 'h1', date: '2025-05-01', name: 'Fête du travail' },
];

const cpType: LeaveType = {
  id: 'lt-cp',
  code: 'CP',
  name: 'Congés payés',
  isLwp: false,
  allowNegative: false,
  includeHoliday: false,
  applicableAfterDays: 0,
  active: true,
};

const employment: Employment = {
  id: 'emp-1',
  personId: 'p-1',
  legalEmployerDimensionId: 'dim-1',
  contractType: 'CDI',
  startDate: '2024-01-01',
  endDate: null,
  status: 'ACTIVE',
};

const baseCtx = {
  employments: [employment],
  leaveTypes: [cpType],
  allocations: [] as LeaveAllocation[],
  requests: [] as LeaveRequest[],
  holidays,
  today: '2025-01-01',
};

describe('countLeaveDays', () => {
  it('exclut les week-ends et les fériés', () => {
    // 2025-04-28 (lun) → 2025-05-02 (ven) : 5 jours moins le férié du 1er = 4
    expect(countLeaveDays('2025-04-28', '2025-05-02', holidays)).toBe(4);
    expect(countLeaveDays('2025-04-28', '2025-05-02', holidays, { includeHoliday: true })).toBe(5);
  });

  it('retire une demi-journée', () => {
    expect(countLeaveDays('2025-04-28', '2025-04-28', [], { halfDay: true })).toBe(0.5);
  });

  it('renvoie 0 sur période inversée', () => {
    expect(countLeaveDays('2025-05-02', '2025-04-28', [])).toBe(0);
  });
});

describe('checkLeaveRequest', () => {
  it('accepte une demande dans le solde', () => {
    const ctx = {
      ...baseCtx,
      allocations: [
        { id: 'a1', employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-01-01', toDate: '2025-12-31', allocated: 30 },
      ] as LeaveAllocation[],
    };
    const check = checkLeaveRequest(
      { employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-04-28', toDate: '2025-04-30' },
      ctx,
    );
    expect(check.allowed).toBe(true);
    expect(check.totalDays).toBe(3);
  });

  it('refuse un solde insuffisant sans allowNegative', () => {
    const check = checkLeaveRequest(
      { employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-04-28', toDate: '2025-05-09' },
      baseCtx,
    );
    expect(check.allowed).toBe(false);
    expect(check.reason).toBe('INSUFFICIENT_BALANCE');
  });

  it('refuse un chevauchement avec une demande en attente', () => {
    const ctx = {
      ...baseCtx,
      allocations: [
        { id: 'a1', employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-01-01', toDate: '2025-12-31', allocated: 30 },
      ] as LeaveAllocation[],
      requests: [
        {
          id: 'r1', employmentId: 'emp-1', leaveTypeId: 'lt-cp',
          fromDate: '2025-04-28', toDate: '2025-04-30', halfDay: false, totalDays: 3,
          status: 'PENDING' as const, createdAt: '2025-01-10',
        },
      ] as LeaveRequest[],
    };
    const check = checkLeaveRequest(
      { employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-04-30', toDate: '2025-05-02' },
      ctx,
    );
    expect(check.allowed).toBe(false);
    expect(check.reason).toBe('OVERLAP');
  });
});

describe('leaveBalancesAt', () => {
  it('calcule alloué - pris - en attente', () => {
    const allocations: LeaveAllocation[] = [
      { id: 'a1', employmentId: 'emp-1', leaveTypeId: 'lt-cp', fromDate: '2025-01-01', toDate: '2025-12-31', allocated: 30 },
    ];
    const requests: LeaveRequest[] = [
      {
        id: 'r1', employmentId: 'emp-1', leaveTypeId: 'lt-cp',
        fromDate: '2025-04-28', toDate: '2025-04-30', halfDay: false, totalDays: 3,
        status: 'APPROVED', createdAt: '2025-01-10',
      },
      {
        id: 'r2', employmentId: 'emp-1', leaveTypeId: 'lt-cp',
        fromDate: '2025-06-02', toDate: '2025-06-06', halfDay: false, totalDays: 5,
        status: 'PENDING', createdAt: '2025-02-10',
      },
    ];
    const balances = leaveBalancesAt(allocations, requests, [employment], '2025-03-01');
    expect(balances).toHaveLength(1);
    expect(balances[0]).toMatchObject({ allocated: 30, used: 3, pending: 5, remaining: 22 });
  });
});

describe('resolveLeaveApprover', () => {
  const person: Person = { id: 'p-1', firstName: 'A', lastName: 'B', status: 'ACTIVE' };
  const managerPerson: Person = { id: 'p-2', firstName: 'C', lastName: 'D', status: 'ACTIVE' };

  const subPosition: Position = {
    id: 'pos-sub', code: 'SUB', title: 'Subordonné', jobId: 'j', dimensionId: 'dim-sub',
    reportsToPositionId: 'pos-manager', validFrom: '2024-01-01', validTo: null,
  };
  const managerPosition: Position = {
    id: 'pos-manager', code: 'MGR', title: 'Manager', jobId: 'j', dimensionId: 'dim-mgr',
    reportsToPositionId: null, validFrom: '2024-01-01', validTo: null,
  };

  const subEmployment: Employment = { ...employment, id: 'emp-sub', personId: 'p-1' };
  const managerEmployment: Employment = {
    ...employment, id: 'emp-mgr', personId: 'p-2',
  };
  const assignments: Assignment[] = [
    {
      id: 'asg-sub', employmentId: 'emp-sub', positionId: 'pos-sub', kind: 'primary',
      startDate: '2024-01-01', endDate: null, fte: 1, status: 'ACTIVE',
    },
    {
      id: 'asg-mgr', employmentId: 'emp-mgr', positionId: 'pos-manager', kind: 'primary',
      startDate: '2024-01-01', endDate: null, fte: 1, status: 'ACTIVE',
    },
  ];

  const snapshot = parseDimensionSnapshot(rawSnapshot);

  it('retient le titulaire du poste supérieur', () => {
    const result = resolveLeaveApprover('emp-sub', {
      assignments,
      positions: [subPosition, managerPosition],
      employments: [subEmployment, managerEmployment],
      persons: [person, managerPerson],
      mandates: [],
      snapshot,
      at: '2025-03-01',
    });
    expect(result.approverEmploymentId).toBe('emp-mgr');
    expect(result.via).toBe('supervision');
  });

  it('remonte la chaîne si le poste supérieur est vacant', () => {
    // Le poste manager devient vacant : le subordonné n'a plus de valideur
    // par supervision ; sans mandat responsible → blocage explicite.
    const vacantAssignments = assignments.filter((a) => a.id !== 'asg-mgr');
    const result = resolveLeaveApprover('emp-sub', {
      assignments: vacantAssignments,
      positions: [subPosition, managerPosition],
      employments: [subEmployment, managerEmployment],
      persons: [person, managerPerson],
      mandates: [],
      snapshot,
      at: '2025-03-01',
    });
    expect(result.approverEmploymentId).toBeNull();
    expect(result.via).toBe('none');
  });

  it('retombe sur un mandat responsible de la dimension', () => {
    const vacantAssignments = assignments.filter((a) => a.id !== 'asg-mgr');
    const mandate: Mandate = {
      id: 'm1', employmentId: 'emp-mgr', dimensionId: 'dim-sub', type: 'responsible',
      startDate: '2024-01-01', endDate: null, status: 'ACTIVE',
    };
    const result = resolveLeaveApprover('emp-sub', {
      assignments: vacantAssignments,
      positions: [subPosition, managerPosition],
      employments: [subEmployment, managerEmployment],
      persons: [person, managerPerson],
      mandates: [mandate],
      snapshot,
      at: '2025-03-01',
    });
    expect(result.approverEmploymentId).toBe('emp-mgr');
    expect(result.via).toBe('mandate');
  });
});

describe('assertCanDecide', () => {
  const request: LeaveRequest = {
    id: 'r1', employmentId: 'emp-1', leaveTypeId: 'lt-cp',
    fromDate: '2025-04-28', toDate: '2025-04-30', halfDay: false, totalDays: 3,
    status: 'PENDING', approverEmploymentId: 'emp-mgr', createdAt: '2025-01-10',
  };

  it('bloque la auto-validation et le mauvais valideur', () => {
    expect(() => assertCanDecide(request, 'emp-1')).toThrow();
    expect(() => assertCanDecide(request, 'emp-other')).toThrow();
    expect(() => assertCanDecide(request, 'emp-mgr')).not.toThrow();
  });
});
