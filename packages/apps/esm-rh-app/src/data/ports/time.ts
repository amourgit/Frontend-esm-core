// Contrat du temps : lecture de la configuration et commandes (docs/rh/CONTRAT-API.md).
import type { DateOnly } from '../../domain/dates';
import type { Holiday } from '../../domain/leave';
import type {
  CoverageRequirement,
  DayDefinition,
  DayTemplate,
  PatternDefinition,
  PeriodClosure,
  RuleWaiver,
  ScheduleAssignment,
  ScheduleException,
  ScheduleTarget,
  Segment,
  TimeData,
  TimeNature,
  TimePolicy,
  WorkPattern,
  WorkRule,
} from '../../domain/temps/model';
import type { AttendanceContext } from '../../domain/temps/qualify';
import type { Violation } from '../../domain/temps/rules';
import type { Simulation } from '../../domain/temps/simulate';

export interface TimeRepository {
  get(): Promise<TimeData>;
  /** Tout ce qu'il faut aux moteurs purs de `domain/temps`. */
  context(): Promise<AttendanceContext>;
}

export interface PublishDayTemplateInput {
  templateId?: string;
  code: string;
  name: string;
  effectiveFrom: DateOnly;
  definition: DayDefinition;
}

export interface PublishPatternInput {
  patternId?: string;
  code: string;
  name: string;
  effectiveFrom: DateOnly;
  definition: PatternDefinition;
}

export interface AssignScheduleInput {
  target: ScheduleTarget;
  patternId: string;
  startDate: DateOnly;
  endDate?: DateOnly | null;
  anchor?: DateOnly;
  offset?: number;
  layer?: string;
  priority?: number;
}

export interface ScheduleExceptionInput {
  employmentId: string;
  date: DateOnly;
  operation: 'REPLACE' | 'ADD';
  segments: Segment[];
  reason: string;
}

export interface SwapShiftsInput {
  fromEmploymentId: string;
  toEmploymentId: string;
  date: DateOnly;
  /** Jour que le premier reprend au second. */
  returnDate?: DateOnly;
  reason: string;
}

export interface TimeCommands {
  saveTimeNature(input: TimeNature): Promise<TimeNature>;
  publishDayTemplate(input: PublishDayTemplateInput): Promise<DayTemplate>;
  publishWorkPattern(input: PublishPatternInput): Promise<WorkPattern>;
  simulateSchedule(input: AssignScheduleInput): Promise<Simulation>;
  assignSchedule(input: AssignScheduleInput): Promise<{ schedule: ScheduleAssignment; warnings: Violation[] }>;
  endSchedule(input: { scheduleId: string; endDate: DateOnly }): Promise<ScheduleAssignment>;
  setScheduleException(input: ScheduleExceptionInput): Promise<ScheduleException>;
  cancelScheduleException(input: { exceptionId: string }): Promise<ScheduleException>;
  swapShifts(input: SwapShiftsInput): Promise<ScheduleException[]>;
  saveWorkRule(input: Omit<WorkRule, 'id'> & { id?: string }): Promise<WorkRule>;
  grantRuleWaiver(input: Omit<RuleWaiver, 'id' | 'approverEmploymentId'>): Promise<RuleWaiver>;
  saveTimePolicy(input: TimePolicy): Promise<TimePolicy>;
  saveCoverageRequirement(input: Omit<CoverageRequirement, 'id'> & { id?: string }): Promise<CoverageRequirement>;
  saveHoliday(input: Omit<Holiday, 'id'> & { id?: string }): Promise<Holiday>;
  closeTimePeriod(input: { month: string }): Promise<PeriodClosure>;
}
