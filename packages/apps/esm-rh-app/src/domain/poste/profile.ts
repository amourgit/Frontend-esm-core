import type { DateOnly } from '../dates';
import { POSTE_SECTIONS, type SectionDef } from './schema';

export interface Rated {
  name: string;
  level: string;
}
export type FieldValue = string | number | boolean | string[] | Rated[];
export type SectionRecord = Record<string, FieldValue>;

export type PosteLifecycle =
  | 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ACTIVE' | 'SUSPENDED'
  | 'FROZEN' | 'TO_DELETE' | 'DELETED' | 'ARCHIVED';

export interface PosteRevision {
  version: number;
  date: DateOnly;
  /** Bloc modifié, ou `lifecycle`. */
  section: string;
  note: string;
}

export interface PosteProfile {
  positionId: string;
  lifecycle: PosteLifecycle;
  version: number;
  sections: Record<string, SectionRecord[]>;
  revisions: PosteRevision[];
}

/** Changements d'état permis ; la publication passe toujours par une validation. */
export const LIFECYCLE_NEXT: Record<PosteLifecycle, PosteLifecycle[]> = {
  DRAFT: ['IN_REVIEW'],
  IN_REVIEW: ['APPROVED', 'DRAFT'],
  APPROVED: ['ACTIVE'],
  ACTIVE: ['SUSPENDED', 'FROZEN', 'TO_DELETE'],
  SUSPENDED: ['ACTIVE', 'TO_DELETE'],
  FROZEN: ['ACTIVE', 'TO_DELETE'],
  TO_DELETE: ['ACTIVE', 'DELETED'],
  DELETED: ['ARCHIVED'],
  ARCHIVED: [],
};

export const emptyProfile = (positionId: string, lifecycle: PosteLifecycle = 'ACTIVE'): PosteProfile => ({
  positionId,
  lifecycle,
  version: 1,
  sections: {},
  revisions: [],
});

/** Seul un poste actif reçoit de nouvelles affectations ; un titulaire en place le reste. */
export const acceptsAssignment = (profile: PosteProfile | undefined): boolean =>
  !profile || profile.lifecycle === 'ACTIVE';

export function capacityOf(profile: PosteProfile | undefined): number | null {
  const capacity = profile?.sections.occupancy?.[0]?.capacity;
  return typeof capacity === 'number' ? capacity : null;
}

export type OccupancyState = 'VACANT' | 'PARTIAL' | 'OCCUPIED';

export function occupancyState(holders: number, capacity: number | null): OccupancyState {
  if (holders === 0) return 'VACANT';
  return holders < (capacity ?? 1) ? 'PARTIAL' : 'OCCUPIED';
}

const filled = (value: FieldValue | undefined): boolean =>
  Array.isArray(value) ? value.length > 0 : value !== undefined && value !== '';

/** Codes d'erreur `champ:règle` d'un bloc ; vide s'il est valide. */
export function sectionErrors(section: SectionDef, records: SectionRecord[]): string[] {
  const errors: string[] = [];
  for (const record of records) {
    for (const field of section.fields) {
      const value = record[field.key];
      if (field.required && !filled(value)) errors.push(`${field.key}:required`);
      if (field.type === 'number' && typeof value === 'number' && value < 0) errors.push(`${field.key}:negative`);
    }
    if (section.id === 'occupancy') {
      const capacity = record.capacity as number;
      if (!(capacity >= 1) || !Number.isInteger(capacity)) errors.push('capacity:integer');
      if (record.mode === 'INDIVIDUAL' && capacity > 1) errors.push('capacity:individual');
    }
    if (section.id === 'classification' && record.temporal && record.temporal !== 'PERMANENT' && !record.endsOn) {
      errors.push('endsOn:required');
    }
  }
  return [...new Set(errors)];
}

/** Part des blocs renseignés, pour situer l'avancement de la fiche. */
export function completeness(profile: PosteProfile): number {
  const done = POSTE_SECTIONS.filter((s) => profile.sections[s.id]?.some((r) => Object.values(r).some(filled)));
  return Math.round((done.length / POSTE_SECTIONS.length) * 100);
}

/** Nouvelle version de la fiche, avec sa trace. */
export function revise(
  profile: PosteProfile,
  change: { section: string; note: string; date: DateOnly },
  patch: Partial<Pick<PosteProfile, 'sections' | 'lifecycle'>>,
): PosteProfile {
  const version = profile.version + 1;
  return { ...profile, ...patch, version, revisions: [...profile.revisions, { ...change, version }] };
}
