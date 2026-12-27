import type { AttendanceRecord } from '../domain/attendance';
import type { DateOnly } from '../domain/dates';
import type { PresenceEvent, PresenceSource } from '../domain/presence';
import type { RhLookups } from './lookups';

// -----------------------------------------------------------------------------
// Read model « flux de présence » — consolidation des événements du jour en
// lignes prêtes à afficher (tables, listes, timelines).
//
// Croisements effectués ici, une seule fois :
//   événement → source (nom, lieu, icône) → emploi → personne (nom, photo)
//   → assiduité du jour (lateEntry / earlyExit) → saisi par (réception)
//
// Quand le backend renverra des flux déjà consolidés, cette fonction devient
// un pass-through ou est remplacée côté repository — la page n'y touche pas.
// -----------------------------------------------------------------------------

export interface PresenceFeedItem {
  id: string;
  /** Horodatage métier `YYYY-MM-DDTHH:MM`. */
  at: string;
  /** `HH:MM` pour affichage. */
  time: string;
  kind: 'IN' | 'OUT';
  status: PresenceEvent['status'];
  employmentId: string;
  personId: string;
  name: string;
  initials: string;
  photoUrl?: string;
  positionTitle?: string;
  source?: PresenceSource;
  recordedByName?: string;
  lateArrival: boolean;
  earlyDeparture: boolean;
}

export interface PresenceFeedInput {
  /** Événements de la journée (tous statuts — les annulés sont exclus ici). */
  events: PresenceEvent[];
  sources: PresenceSource[];
  attendances: AttendanceRecord[];
  lookups: RhLookups;
}

export function buildPresenceFeed(input: PresenceFeedInput): PresenceFeedItem[] {
  const { events, sources, attendances, lookups } = input;
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  const attendanceByEmployment = new Map(attendances.map((item) => [item.employmentId, item]));

  // Tri chronologique métier, puis enregistrement (comparePresenceEvents).
  const active = events
    .filter((event) => event.status !== 'CANCELLED')
    .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt) || a.recordedAt.localeCompare(b.recordedAt));

  // Premier IN / dernier OUT de chaque emploi : portent les alertes
  // « arrivée tardive » / « départ anticipé » croisées avec l'assiduité.
  const firstIn = new Map<string, string>();
  const lastOut = new Map<string, string>();
  for (const event of active) {
    if (event.kind === 'IN' && !firstIn.has(event.employmentId)) firstIn.set(event.employmentId, event.id);
    if (event.kind === 'OUT') lastOut.set(event.employmentId, event.id);
  }

  return active.map((event) => {
    const employment = lookups.employmentOf(event.employmentId);
    const person = employment ? lookups.personOf(employment.personId) : undefined;
    const attendance = attendanceByEmployment.get(event.employmentId);
    const recordedByName = event.recordedByEmploymentId
      ? lookups.employmentName(event.recordedByEmploymentId)
      : undefined;
    const name = person ? lookups.personName(person.id) : '—';
    return {
      id: event.id,
      at: event.occurredAt,
      time: event.occurredAt.slice(11),
      kind: event.kind,
      status: event.status,
      employmentId: event.employmentId,
      personId: employment?.personId ?? '',
      name,
      initials: lookups.initialsOf(name),
      photoUrl: person?.photoUrl,
      positionTitle: employment?.positionTitle,
      source: sourceById.get(event.sourceId),
      recordedByName,
      lateArrival: event.id === firstIn.get(event.employmentId) && attendance?.lateEntry === true,
      earlyDeparture: event.id === lastOut.get(event.employmentId) && attendance?.earlyExit === true,
    };
  });
}

export interface PresenceFeedFilter {
  /** Recherche plein texte sur le nom. */
  query?: string;
  kind?: 'all' | 'IN' | 'OUT';
  sourceId?: string;
}

export function filterPresenceFeed(items: PresenceFeedItem[], filter: PresenceFeedFilter): PresenceFeedItem[] {
  const needle = filter.query?.trim().toLowerCase() ?? '';
  return items.filter((item) => {
    if (filter.kind && filter.kind !== 'all' && item.kind !== filter.kind) return false;
    if (filter.sourceId && filter.sourceId !== 'all' && item.source?.id !== filter.sourceId) return false;
    if (needle && !item.name.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export interface PresenceFeedStats {
  arrivals: number;
  departures: number;
  people: number;
  sources: number;
}

export function presenceFeedStats(items: PresenceFeedItem[]): PresenceFeedStats {
  return {
    arrivals: items.filter((item) => item.kind === 'IN').length,
    departures: items.filter((item) => item.kind === 'OUT').length,
    people: new Set(items.map((item) => item.personId)).size,
    sources: new Set(items.map((item) => item.source?.id).filter(Boolean)).size,
  };
}

/** Sources effectivement utilisées par un flux (pour le filtre du jour). */
export function presenceFeedSources(items: PresenceFeedItem[], sources: PresenceSource[]): PresenceSource[] {
  const used = new Set(items.map((item) => item.source?.id).filter(Boolean));
  return sources.filter((source) => used.has(source.id)).sort((a, b) => a.name.localeCompare(b.name));
}
