import { describe, expect, it } from 'vitest';
import {
  applyCheckin,
  computeAttendanceAt,
  datesInMonthRange,
  isShiftAssignmentInEffectAt,
  shiftAssignmentAt,
  shiftDurationMinutes,
  type AttendanceComputationContext,
  type Checkin,
  type ShiftAssignment,
  type ShiftType,
} from './attendance';
import type { Employment } from './hr';
import type { Holiday, LeaveRequest } from './leave';

const shift: ShiftType = {
  id: 'st-1', code: 'STD', name: 'Standard',
  startTime: '08:30', endTime: '17:00',
  lateGraceMinutes: 15, earlyGraceMinutes: 15, active: true,
};

const employment: Employment = {
  id: 'emp-1', personId: 'p-1', legalEmployerDimensionId: 'd',
  contractType: 'CDI', startDate: '2024-01-01', endDate: null, status: 'ACTIVE',
};

const ctx: AttendanceComputationContext = {
  shiftTypes: [shift],
  shiftAssignments: [
    { id: 'sa-1', employmentId: 'emp-1', shiftTypeId: 'st-1', startDate: '2024-01-01', endDate: null, status: 'ACTIVE' },
  ],
  checkins: [],
  leaveRequests: [],
  holidays: [],
  employments: [employment],
};

describe('applyCheckin', () => {
  it('alterne IN/OUT et refuse les doublons', () => {
    const checkins: Checkin[] = [];
    const first = applyCheckin(checkins, { employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T08:30' }, 'c1');
    expect(first.checkin.logType).toBe('IN');
    expect(() => applyCheckin([...checkins, first.checkin], { employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T09:00' }, 'c2')).toThrow();
    const out = applyCheckin([...checkins, first.checkin], { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T17:00' }, 'c3');
    expect(out.checkin.logType).toBe('OUT');
    expect(() => applyCheckin([...checkins, first.checkin, out.checkin], { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T18:00' }, 'c4')).toThrow();
  });
});

describe('computeAttendanceAt', () => {
  it('marque ABSENT sans pointage', () => {
    const record = computeAttendanceAt('emp-1', '2025-03-03', ctx);
    expect(record?.status).toBe('ABSENT');
  });

  it('calcule PRESENT avec retard et sortie anticipée', () => {
    const withCheckins: AttendanceComputationContext = {
      ...ctx,
      checkins: [
        { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T09:10' },
        { id: 'c2', employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T16:00' },
      ],
    };
    const record = computeAttendanceAt('emp-1', '2025-03-03', withCheckins);
    expect(record?.status).toBe('PRESENT');
    expect(record?.lateEntry).toBe(true);
    expect(record?.earlyExit).toBe(true);
    expect(record?.workedMinutes).toBe(6 * 60 + 50);
  });

  it('marque ON_LEAVE sur congé approuvé et HOLIDAY sur férié', () => {
    const leave: LeaveRequest = {
      id: 'r1', employmentId: 'emp-1', leaveTypeId: 'lt',
      fromDate: '2025-03-03', toDate: '2025-03-04', halfDay: false, totalDays: 2,
      status: 'APPROVED', createdAt: '2025-01-01',
    };
    const holiday: Holiday = { id: 'h1', date: '2025-03-05', name: 'Férié' };
    const onLeave = computeAttendanceAt('emp-1', '2025-03-03', { ...ctx, leaveRequests: [leave] });
    expect(onLeave?.status).toBe('ON_LEAVE');
    const hol = computeAttendanceAt('emp-1', '2025-03-05', { ...ctx, holidays: [holiday] });
    expect(hol?.status).toBe('HOLIDAY');
  });

  it('marque NOT_SCHEDULED sans affectation d’horaire', () => {
    const record = computeAttendanceAt('emp-1', '2025-03-03', { ...ctx, shiftAssignments: [] });
    expect(record?.status).toBe('NOT_SCHEDULED');
  });
});

describe('shift helpers', () => {
  it('calcule la durée nominale y compris la nuit', () => {
    expect(shiftDurationMinutes(shift)).toBe(8 * 60 + 30);
    expect(shiftDurationMinutes({ startTime: '22:00', endTime: '06:00' })).toBe(8 * 60);
  });

  it('expose l’affectation d’horaire active à la date', () => {
    const assignment: ShiftAssignment = {
      id: 'sa', employmentId: 'emp-1', shiftTypeId: 'st-1',
      startDate: '2025-01-01', endDate: '2025-12-31', status: 'ACTIVE',
    };
    expect(isShiftAssignmentInEffectAt(assignment, '2025-06-01')).toBe(true);
    expect(isShiftAssignmentInEffectAt(assignment, '2026-01-01')).toBe(false);
    expect(shiftAssignmentAt([assignment], 'emp-1', '2025-06-01')?.id).toBe('sa');
  });

  it('énumère les dates d’une plage', () => {
    expect(datesInMonthRange('2025-02-27', '2025-03-02')).toEqual([
      '2025-02-27', '2025-02-28', '2025-03-01', '2025-03-02',
    ]);
  });
});
