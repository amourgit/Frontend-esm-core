import { isCheckinTimestamp, type Checkin } from './attendance';
import type { DateOnly } from './dates';
import { conflict, validation } from './errors';

// -----------------------------------------------------------------------------
// Événements de présence — journal des arrivées/départs enregistré à la
// réception et consolidé ensuite en pointages (`Checkin`) puis en présence
// calculée (`AttendanceRecord`). Ce module est la couche « événements » :
// sources de capture, horodatage métier vs horodatage d'enregistrement,
// statut de consolidation et agent de réception ayant saisi.
// -----------------------------------------------------------------------------

/** Point de capture d'un événement (guichet, badgeuse, mobile, kiosque…). */
export type PresenceSourceKind = 'RECEPTION' | 'BADGE_READER' | 'MOBILE' | 'KIOSK' | 'IMPORT';

export interface PresenceSource {
  id: string;
  code: string;
  name: string;
  kind: PresenceSourceKind;
  /** Précision géographique ou organisationnelle (hall, site, service). */
  location?: string;
  active: boolean;
}

/** IN = arrivée, OUT = départ (aligné sur `CheckinLogType`). */
export type PresenceEventKind = 'IN' | 'OUT';

/**
 * - `RECORDED`  : déclaré (ex. à la réception), pas encore consolidé en pointage ;
 * - `CONFIRMED` : consolidé — `checkinId` pointe vers le pointage normalisé ;
 * - `CANCELLED` : annulé (erreur de saisie), ignoré des calculs.
 */
export type PresenceEventStatus = 'RECORDED' | 'CONFIRMED' | 'CANCELLED';

export interface PresenceEvent {
  id: string;
  employmentId: string;
  kind: PresenceEventKind;
  /** Horodatage métier `YYYY-MM-DDTHH:MM` — quand l'agent est réellement arrivé/parti. */
  occurredAt: string;
  /** Horodatage d'enregistrement `YYYY-MM-DDTHH:MM` — quand la source l'a capturé. */
  recordedAt: string;
  sourceId: string;
  status: PresenceEventStatus;
  /** Agent de réception ayant saisi l'événement (sources manuelles). */
  recordedByEmploymentId?: string;
  /** Pointage consolidé correspondant, une fois l'événement confirmé. */
  checkinId?: string;
  note?: string;
}

// -- Helpers -------------------------------------------------------------------

export function isPresenceTimestamp(value: unknown): value is string {
  return isCheckinTimestamp(value);
}

/** Jour métier d'un événement (`YYYY-MM-DD`). */
export function presenceDayOf(at: string): DateOnly {
  return at.slice(0, 10) as DateOnly;
}

/** Compare deux événements : d'abord l'heure métier, puis l'enregistrement. */
export function comparePresenceEvents(a: PresenceEvent, b: PresenceEvent): number {
  return a.occurredAt.localeCompare(b.occurredAt) || a.recordedAt.localeCompare(b.recordedAt);
}

/** Événements actifs (non annulés) d'un emploi à une date, triés chronologiquement. */
export function presenceEventsOfDay(events: PresenceEvent[], employmentId: string, date: DateOnly): PresenceEvent[] {
  return events
    .filter(
      (event) =>
        event.employmentId === employmentId && event.status !== 'CANCELLED' && presenceDayOf(event.occurredAt) === date,
    )
    .sort(comparePresenceEvents);
}

export interface PresenceDaySummary {
  arrivals: number;
  departures: number;
  /** Premier IN confirmé/enregistré de la journée. */
  firstArrivalAt?: string;
  /** Dernier OUT confirmé/enregistré de la journée. */
  lastDepartureAt?: string;
  /** `true` si une arrivée n'a pas encore de départ (journée en cours ou oubli). */
  openDay: boolean;
}

/**
 * Synthèse de présence d'un emploi sur une date, calculée sur le journal des
 * événements (les `CANCELLED` sont exclus). Sert de base aux « temps de
 * présence » et aux alertes d'assiduité quand le pointage n'est pas encore
 * consolidé.
 */
export function summarizePresenceDay(
  events: PresenceEvent[],
  employmentId: string,
  date: DateOnly,
): PresenceDaySummary {
  const day = presenceEventsOfDay(events, employmentId, date);
  const ins = day.filter((event) => event.kind === 'IN');
  const outs = day.filter((event) => event.kind === 'OUT');
  return {
    arrivals: ins.length,
    departures: outs.length,
    firstArrivalAt: ins[0]?.occurredAt,
    lastDepartureAt: outs[outs.length - 1]?.occurredAt,
    openDay: ins.length > outs.length,
  };
}

/**
 * Résout la source d'un pointage : `deviceId` (`reception`, `badgeuse`…) est
 * rapproché du `code` des sources enregistrées ; à défaut, la première source
 * active fait foi (la réception saisit par défaut).
 */
export function presenceSourceIdForDevice(sources: PresenceSource[], deviceId: string | undefined): string {
  const active = sources.filter((source) => source.active);
  if (deviceId) {
    const wanted = deviceId.trim().toLowerCase();
    const byId = active.find((source) => source.id.toLowerCase() === `source-${wanted}`);
    if (byId) return byId.id;
    const byCode = active.find((source) => source.code.toLowerCase() === wanted);
    if (byCode) return byCode.id;
  }
  return active[0]?.id ?? '';
}

// -- Écriture ------------------------------------------------------------------

export interface RecordPresenceEventInput {
  employmentId: string;
  kind: PresenceEventKind;
  occurredAt: string;
  recordedAt?: string;
  sourceId: string;
  status?: PresenceEventStatus;
  recordedByEmploymentId?: string;
  checkinId?: string;
  note?: string;
}

export function buildPresenceEvent(input: RecordPresenceEventInput, id: string): PresenceEvent {
  if (!input.employmentId) throw validation('employmentId est requis');
  if (!isPresenceTimestamp(input.occurredAt)) {
    throw validation('occurredAt doit être un horodatage AAAA-MM-JJTHH:MM');
  }
  const recordedAt = input.recordedAt ?? input.occurredAt;
  if (!isPresenceTimestamp(recordedAt)) {
    throw validation('recordedAt doit être un horodatage AAAA-MM-JJTHH:MM');
  }
  if (input.status === 'CANCELLED' && !input.note?.trim()) {
    throw validation('Une annulation d’événement exige un motif (note)');
  }
  return {
    id,
    employmentId: input.employmentId,
    kind: input.kind,
    occurredAt: input.occurredAt,
    recordedAt,
    sourceId: input.sourceId,
    status: input.status ?? 'RECORDED',
    recordedByEmploymentId: input.recordedByEmploymentId,
    checkinId: input.checkinId,
    note: input.note?.trim() || undefined,
  };
}

/**
 * Projection consolidée : les événements `CONFIRMED` produisent les pointages
 * (`Checkin`) sur lesquels l'assiduité et les temps de présence sont calculés.
 * Les `RECORDED` (en attente) et `CANCELLED` ne produisent rien. Le `deviceId`
 * du pointage reprend le `code` de la source (réception, badgeuse, mobile…).
 * Source de vérité = `presenceEvents` ; `checkins` n'est jamais stocké à part.
 */
export function presenceCheckins(events: PresenceEvent[], sources: PresenceSource[]): Checkin[] {
  const sourceById = new Map(sources.map((source) => [source.id, source]));
  return events
    .filter((event) => event.status === 'CONFIRMED')
    .sort(comparePresenceEvents)
    .map((event) => ({
      id: event.checkinId ?? `checkin-${event.id}`,
      employmentId: event.employmentId,
      logType: event.kind,
      at: event.occurredAt,
      deviceId: sourceById.get(event.sourceId)?.code.toLowerCase(),
    }));
}

/**
 * Annule un événement : seul un événement non encore consolidé peut être
 * annulé — un événement `CONFIRMED` a déjà produit un pointage et doit passer
 * par une correction de pointage (`AttendanceRequest`).
 */
export function cancelPresenceEvent(events: PresenceEvent[], eventId: string, note: string): PresenceEvent[] {
  const event = events.find((item) => item.id === eventId);
  if (!event) throw conflict('Événement de présence introuvable');
  if (event.status === 'CANCELLED') throw conflict('Cet événement est déjà annulé');
  if (event.status === 'CONFIRMED') {
    throw conflict('Un événement consolidé ne peut pas être annulé : utilisez une demande de correction');
  }
  return events.map((item) => (item.id === eventId ? { ...item, status: 'CANCELLED' as const, note } : item));
}
