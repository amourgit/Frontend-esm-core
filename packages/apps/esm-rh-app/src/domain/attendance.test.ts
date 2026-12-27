import { describe, expect, it } from 'vitest';
import {
  applyCheckin,
  attendanceRangesAt,
  isUnclosedDay,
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
  id: 'st-1',
  code: 'STD',
  name: 'Standard',
  startTime: '08:30',
  endTime: '17:00',
  lateGraceMinutes: 15,
  earlyGraceMinutes: 15,
  active: true,
};

const employment: Employment = {
  id: 'emp-1',
  personId: 'p-1',
  legalEmployerDimensionId: 'd',
  contractType: 'CDI',
  startDate: '2024-01-01',
  endDate: null,
  status: 'ACTIVE',
};

const ctx: AttendanceComputationContext = {
  shiftTypes: [shift],
  shiftAssignments: [
    {
      id: 'sa-1',
      employmentId: 'emp-1',
      shiftTypeId: 'st-1',
      startDate: '2024-01-01',
      endDate: null,
      status: 'ACTIVE',
    },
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
    expect(() =>
      applyCheckin(
        [...checkins, first.checkin],
        { employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T09:00' },
        'c2',
      ),
    ).toThrow();
    const out = applyCheckin(
      [...checkins, first.checkin],
      { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T17:00' },
      'c3',
    );
    expect(out.checkin.logType).toBe('OUT');
    expect(() =>
      applyCheckin(
        [...checkins, first.checkin, out.checkin],
        { employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T18:00' },
        'c4',
      ),
    ).toThrow();
  });
});

describe('computeAttendanceAt', () => {
  it('marque ABSENT sans pointage', () => {
    const record = computeAttendanceAt('emp-1', '2025-03-03', ctx);
    expect(record?.status).toBe('ABSENT');
  });

  it('calcule DEPARTED avec retard et dernière plage d’absence (sortie anticipée)', () => {
    const withCheckins: AttendanceComputationContext = {
      ...ctx,
      checkins: [
        { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T09:10' },
        { id: 'c2', employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T16:00' },
      ],
    };
    const record = computeAttendanceAt('emp-1', '2025-03-03', withCheckins);
    // Dernière plage = absence 16:00 → 17:00 : la personne n'est plus là.
    expect(record?.status).toBe('DEPARTED');
    expect(record?.lateEntry).toBe(true);
    expect(record?.earlyExit).toBe(true);
    expect(record?.workedMinutes).toBe(6 * 60 + 50);
  });

  it('reste PRESENT quand la dernière plage est une présence close à l’heure', () => {
    const withCheckins: AttendanceComputationContext = {
      ...ctx,
      checkins: [
        { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T08:45' },
        { id: 'c2', employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T17:00' },
      ],
    };
    const record = computeAttendanceAt('emp-1', '2025-03-03', withCheckins);
    expect(record?.status).toBe('PRESENT');
  });

  it('marque HALF_DAY quand la présence est inférieure à la moitié de l’horaire', () => {
    const withCheckins: AttendanceComputationContext = {
      ...ctx,
      checkins: [
        { id: 'c1', employmentId: 'emp-1', logType: 'IN', at: '2025-03-03T08:30' },
        { id: 'c2', employmentId: 'emp-1', logType: 'OUT', at: '2025-03-03T10:00' },
      ],
    };
    const record = computeAttendanceAt('emp-1', '2025-03-03', withCheckins);
    expect(record?.status).toBe('HALF_DAY');
  });

  it('marque ON_LEAVE sur congé approuvé et HOLIDAY sur férié', () => {
    const leave: LeaveRequest = {
      id: 'r1',
      employmentId: 'emp-1',
      leaveTypeId: 'lt',
      fromDate: '2025-03-03',
      toDate: '2025-03-04',
      halfDay: false,
      totalDays: 2,
      status: 'APPROVED',
      createdAt: '2025-01-01',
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
      id: 'sa',
      employmentId: 'emp-1',
      shiftTypeId: 'st-1',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      status: 'ACTIVE',
    };
    expect(isShiftAssignmentInEffectAt(assignment, '2025-06-01')).toBe(true);
    expect(isShiftAssignmentInEffectAt(assignment, '2026-01-01')).toBe(false);
    expect(shiftAssignmentAt([assignment], 'emp-1', '2025-06-01')?.id).toBe('sa');
  });

  it('énumère les dates d’une plage', () => {
    expect(datesInMonthRange('2025-02-27', '2025-03-02')).toEqual([
      '2025-02-27',
      '2025-02-28',
      '2025-03-01',
      '2025-03-02',
    ]);
  });
});

describe('attendanceRangesAt', () => {
  const base = {
    employmentId: 'emp-1',
    date: '2025-03-03' as const,
    status: 'PRESENT' as const,
    lateEntry: false,
    earlyExit: false,
  };

  it('type la journée : arrivée tardive, pause et départ anticipé dans la fenêtre de l’horaire', () => {
    const record = {
      ...base,
      punches: [
        { inTime: '2025-03-03T09:00', outTime: '2025-03-03T12:00' },
        { inTime: '2025-03-03T13:00', outTime: '2025-03-03T16:00' },
      ],
    };
    const ranges = attendanceRangesAt(record, shift);
    expect(ranges.map((range) => `${range.kind}:${range.startTime}→${range.endTime ?? '…'}`)).toEqual([
      'ABSENCE:08:30→09:00',
      'PRESENCE:09:00→12:00',
      'ABSENCE:12:00→13:00',
      'PRESENCE:13:00→16:00',
      'ABSENCE:16:00→17:00',
    ]);
  });

  it('couvre tout l’horaire en absence pour un agent absent', () => {
    const ranges = attendanceRangesAt({ ...base, status: 'ABSENT', punches: [] }, shift);
    expect(ranges).toHaveLength(1);
    expect(ranges[0]).toMatchObject({ kind: 'ABSENCE', startTime: '08:30', endTime: '17:00' });
  });

  it('sans horaire, ne retient que les interruptions entre pointages', () => {
    const record = {
      ...base,
      punches: [
        { inTime: '2025-03-03T09:00', outTime: '2025-03-03T12:00' },
        { inTime: '2025-03-03T13:00', outTime: '2025-03-03T17:00' },
      ],
    };
    const ranges = attendanceRangesAt(record);
    expect(ranges.map((range) => range.kind)).toEqual(['PRESENCE', 'ABSENCE', 'PRESENCE']);
    expect(ranges[1]).toMatchObject({ startTime: '12:00', endTime: '13:00' });
  });
});

describe('attendanceRangesAt — sortie anticipée', () => {
  it('démarre la plage d’absence à la seconde du OUT, même dans la tolérance', () => {
    // Shift 08:30→17:00, grace 15 min : OUT à 16:50 = earlyExit false,
    // mais le temps 16:50→17:00 est quand même une plage d'absence.
    const record = {
      employmentId: 'emp-1',
      date: '2025-03-03' as const,
      status: 'PRESENT' as const,
      lateEntry: false,
      earlyExit: false,
      punches: [{ inTime: '2025-03-03T08:30', outTime: '2025-03-03T16:50' }],
    };
    const ranges = attendanceRangesAt(record, shift);
    const absence = ranges.find((range) => range.kind === 'ABSENCE');
    expect(absence).toMatchObject({ startTime: '16:50', endTime: '17:00' });
  });
});

describe('isUnclosedDay', () => {
  const open = {
    employmentId: 'emp-1',
    date: '2025-03-03' as const,
    status: 'PRESENT' as const,
    lateEntry: false,
    earlyExit: false,
    punches: [{ inTime: '2025-03-03T08:30' }],
  };
  const today = '2025-03-03' as const;

  it('jour passé avec pointage ouvert → non clôturée', () => {
    expect(isUnclosedDay(open, shift, '2025-03-02', 600, today)).toBe(true);
  });

  it('aujourd’hui pendant le créneau → pas encore non clôturée', () => {
    expect(isUnclosedDay(open, shift, today, 12 * 60, today)).toBe(false);
  });

  it('aujourd’hui après la fin de l’horaire → non clôturée', () => {
    expect(isUnclosedDay(open, shift, today, 18 * 60, today)).toBe(true);
  });

  it('journée close → jamais non clôturée', () => {
    const closed = { ...open, punches: [{ inTime: '2025-03-03T08:30', outTime: '2025-03-03T17:00' }] };
    expect(isUnclosedDay(closed, shift, '2025-03-02', 600, today)).toBe(false);
  });
});
