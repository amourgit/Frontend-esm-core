import type { DimensionSnapshot } from '../../domain/dimensions';
import type { AttendanceContext } from '../../domain/temps/qualify';
import { presenceCheckins } from '../../domain/presence';
import type { DemoRhData } from './seed';

export function timeContext(data: DemoRhData, snapshot: DimensionSnapshot): AttendanceContext {
  return {
    time: data.time,
    employments: data.employments,
    assignments: data.assignments,
    positions: data.positions,
    holidays: data.holidays,
    // Les pointages sont la projection des événements de présence consolidés.
    checkins: presenceCheckins(data.presenceEvents, data.presenceSources),
    leaveRequests: data.leaveRequests,
    snapshot,
  };
}
