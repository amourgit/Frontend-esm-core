import type { DimensionSnapshot } from '../../domain/dimensions';
import type { AttendanceContext } from '../../domain/temps/qualify';
import type { DemoRhData } from './seed';

export function timeContext(data: DemoRhData, snapshot: DimensionSnapshot): AttendanceContext {
  return {
    time: data.time,
    employments: data.employments,
    assignments: data.assignments,
    positions: data.positions,
    holidays: data.holidays,
    checkins: data.checkins,
    leaveRequests: data.leaveRequests,
    snapshot,
  };
}
