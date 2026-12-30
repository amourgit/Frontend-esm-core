import type { DemoRhData } from './seed';
import { createSeedData } from './seed';
import { upgradeDemoState } from './upgrade';

// La clé est versionnée : quand le schéma ou la graine évolue, l'état
// persisté par une version antérieure est ignoré (sinon les anciennes données
// — ex. un effectif réduit — masqueraient silencieusement la nouvelle graine).
const STORAGE_KEY = '@egen/esm-rh-app/demo-state:v10';
const LEGACY_STORAGE_KEYS = [
  '@egen/esm-rh-app/demo-state',
  '@egen/esm-rh-app/demo-state:v2',
  '@egen/esm-rh-app/demo-state:v3',
  '@egen/esm-rh-app/demo-state:v4',
  '@egen/esm-rh-app/demo-state:v5',
  '@egen/esm-rh-app/demo-state:v6',
  '@egen/esm-rh-app/demo-state:v7',
  '@egen/esm-rh-app/demo-state:v8',
  '@egen/esm-rh-app/demo-state:v9',
];

export class DemoRhStore {
  private state: DemoRhData;
  private readonly persist: boolean;

  constructor(persist = true) {
    this.persist = persist && typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    this.state = this.load();
  }

  getState(): DemoRhData {
    return this.state;
  }

  reset(): void {
    this.state = createSeedData();
    this.save();
  }

  replace(next: DemoRhData): void {
    this.state = next;
    this.save();
  }

  private load(): DemoRhData {
    if (!this.persist) return createSeedData();
    try {
      for (const legacyKey of LEGACY_STORAGE_KEYS) window.localStorage.removeItem(legacyKey);
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedData();
      const parsed = JSON.parse(raw) as Partial<DemoRhData>;
      if (
        Array.isArray(parsed.persons) &&
        Array.isArray(parsed.employments) &&
        Array.isArray(parsed.jobs) &&
        Array.isArray(parsed.positions) &&
        Array.isArray(parsed.assignments) &&
        Array.isArray(parsed.mandates) &&
        Array.isArray(parsed.leaveTypes) &&
        Array.isArray(parsed.leaveAllocations) &&
        Array.isArray(parsed.leaveRequests) &&
        Array.isArray(parsed.holidays) &&
        Array.isArray(parsed.time?.schedules) &&
        Array.isArray(parsed.time?.ledger) &&
        Array.isArray(parsed.presenceSources) &&
        Array.isArray(parsed.presenceEvents) &&
        Array.isArray(parsed.openings) &&
        Array.isArray(parsed.applications) &&
        Array.isArray(parsed.journeyTasks) &&
        Array.isArray(parsed.attendanceRequests) &&
        Array.isArray(parsed.overtimeRequests) &&
        Array.isArray(parsed.reviewCycles) &&
        Array.isArray(parsed.objectives) &&
        Array.isArray(parsed.evaluations) &&
        Array.isArray(parsed.skills) &&
        Array.isArray(parsed.certifications) &&
        Array.isArray(parsed.expenseClaims) &&
        Array.isArray(parsed.hrDocuments) &&
        Array.isArray(parsed.relationCases) &&
        Array.isArray(parsed.workIncidents) &&
        Array.isArray(parsed.employmentAmendments) &&
        Array.isArray(parsed.successionPlans) &&
        Array.isArray(parsed.jobFunctions) &&
        Array.isArray(parsed.jobEmployments) &&
        Array.isArray(parsed.positionEmployments) &&
        Array.isArray(parsed.auditEvents)
      ) {
        return upgradeDemoState(parsed as DemoRhData);
      }
    } catch {
      // Les données locales corrompues sont ignorées : on repart sur la graine.
    }
    return createSeedData();
  }

  private save(): void {
    if (!this.persist) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Le stockage peut être indisponible (navigation privée, quota) : la démo reste en mémoire.
    }
  }
}
