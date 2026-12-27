// Modèle de gestion du temps — voir docs/rh/TEMPS.md.
// Aucun « type d'horaire » : des natures, des segments, des motifs et des règles.
import type { DateOnly } from '../dates';

export interface TimeNature {
  code: string;
  name: string;
  /** Compte comme travail effectif. */
  work: boolean;
  paid: boolean;
  presence: 'SITE' | 'REMOTE' | 'TRAVEL' | 'FREE';
  onCall: boolean;
}

/** Intervalle en minutes depuis 00:00 du jour de référence ; `end` peut dépasser 1440 (passage de minuit). */
export interface Segment {
  start: number;
  end: number;
  nature: string;
}

export interface Tolerance {
  lateMinutes: number;
  earlyMinutes: number;
}

export interface Versioned<T> {
  id: string;
  code: string;
  name: string;
  /** Versions publiées, immuables : une modification ajoute une version. */
  versions: (T & { version: number; effectiveFrom: DateOnly })[];
}

/** FIXED : heures imposées ; FLEXIBLE : fenêtre d'arrivée ; DURATION : durée seule ; UNIT : décompte en jours. */
export type DayMode = 'FIXED' | 'FLEXIBLE' | 'DURATION' | 'UNIT';

export interface DayDefinition {
  mode: DayMode;
  /** FIXED : la journée. FLEXIBLE : les plages obligatoires. */
  segments: Segment[];
  earliestStart?: number;
  latestStart?: number;
  /** Travail attendu (FLEXIBLE, DURATION). */
  requiredMinutes?: number;
  tolerance: Tolerance;
}

export type DayTemplate = Versioned<DayDefinition>;

/** CYCLE : N positions qui se répètent ; VOLUME : quantité sans journées imposées ; FREE : aucun attendu. */
export type PatternKind = 'CYCLE' | 'VOLUME' | 'FREE';

export interface PatternDefinition {
  kind: PatternKind;
  /** Une entrée par jour du cycle : identifiant de gabarit, ou `null` pour le repos. */
  positions: (string | null)[];
  volume?: { period: 'WEEK' | 'MONTH' | 'YEAR'; minutes: number };
  /** Conduite les jours fériés chômés. */
  holidays: 'OFF' | 'WORK';
}

export type WorkPattern = Versioned<PatternDefinition>;

export type ScheduleTargetType = 'ALL' | 'DIMENSION' | 'EMPLOYMENT' | 'ASSIGNMENT' | 'PERSON';

export interface ScheduleTarget {
  type: ScheduleTargetType;
  id?: string;
}

export interface ScheduleAssignment {
  id: string;
  target: ScheduleTarget;
  patternId: string;
  /** Date de la position 0 du cycle, avant décalage. */
  anchor: DateOnly;
  offset: number;
  /** Une affectation en remplace une autre dans la même couche ; les couches s'ajoutent. */
  layer: string;
  priority: number;
  startDate: DateOnly;
  endDate: DateOnly | null;
  status: 'ACTIVE' | 'ENDED' | 'CANCELLED';
}

/** Modification d'une date précise, sans toucher au motif. */
export interface ScheduleException {
  id: string;
  employmentId: string;
  date: DateOnly;
  operation: 'REPLACE' | 'ADD';
  segments: Segment[];
  reason: string;
  origin: 'MANUAL' | 'SWAP';
  createdBy?: string | null;
  status: 'APPROVED' | 'CANCELLED';
}

export type RuleMeasure =
  | 'DAILY_WORK_HOURS'
  | 'AVERAGE_WEEKLY_HOURS'
  | 'REST_BETWEEN_DAYS_HOURS'
  | 'NIGHT_CONSECUTIVE_HOURS'
  | 'CONSECUTIVE_WORK_DAYS'
  | 'WEEKLY_REST_HOURS';

export type RuleSeverity = 'BLOCKING' | 'DEROGABLE' | 'WARNING' | 'INFO';
export type RuleSource = 'LAW' | 'AGREEMENT' | 'COMPANY';

export interface WorkRule {
  id: string;
  name: string;
  measure: RuleMeasure;
  threshold: number;
  /** Fenêtre de moyenne, en jours (AVERAGE_WEEKLY_HOURS). */
  windowDays?: number;
  severity: RuleSeverity;
  source: RuleSource;
  /** Règle légale qu'un accord peut assouplir. */
  overridableByAgreement?: boolean;
  population?: { contractTypes?: string[]; dimensionId?: string };
  validFrom: DateOnly;
  active: boolean;
  note?: string;
}

export interface RuleWaiver {
  id: string;
  ruleId: string;
  employmentId: string;
  from: DateOnly;
  to: DateOnly;
  reason: string;
  approverEmploymentId: string;
}

export interface TimePolicy {
  nightStart: number;
  nightEnd: number;
  /** Majorations transmises à la paie, à régler selon la convention applicable. */
  overtimeRates: { DAY: number; NIGHT: number; WEEKEND: number };
}

export interface CoverageRequirement {
  id: string;
  label: string;
  dimensionId: string;
  start: number;
  end: number;
  minimum: number;
  /** 0 = dimanche. Vide = tous les jours. */
  weekdays: number[];
  active: boolean;
}

export type LedgerCounter = 'PLANNED' | 'WORKED' | 'NIGHT' | 'SUNDAY' | 'HOLIDAY' | 'BEYOND_PLAN' | 'OVERTIME';

/** Écriture de compteur : on en ajoute, on n'en efface aucune. */
export interface LedgerEntry {
  id: string;
  employmentId: string;
  month: string;
  counter: LedgerCounter;
  minutes: number;
  origin: string;
}

export interface PeriodClosure {
  month: string;
  closedOn: DateOnly;
  closedBy?: string | null;
}

export interface TimeData {
  natures: TimeNature[];
  templates: DayTemplate[];
  patterns: WorkPattern[];
  schedules: ScheduleAssignment[];
  exceptions: ScheduleException[];
  rules: WorkRule[];
  waivers: RuleWaiver[];
  policy: TimePolicy;
  coverage: CoverageRequirement[];
  ledger: LedgerEntry[];
  closures: PeriodClosure[];
}

export function versionAt<T>(entity: Versioned<T> | undefined, date: DateOnly) {
  return entity?.versions
    .filter((item) => item.effectiveFrom <= date)
    .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || a.version - b.version)
    .pop();
}

export function formatMinute(minute: number): string {
  const value = ((minute % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
}

export function parseMinute(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}
