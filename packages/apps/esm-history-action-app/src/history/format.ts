import type { ActionCategory, ActionStatus } from '../data/history';

// =============================================================================
//  Formatage des actions — dates, durées, libellés de catégories/statuts
// =============================================================================

const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const timeFormat = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const dayFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const dayShortFormat = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

/** « 14 janv. 2025, 09:12:04 » — horodatage complet. */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso));
}

/** « 09:12:04 » — heure seule (colonne gauche de la timeline). */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}

/** « mardi 14 janvier 2025 » — séparateur de jour dans la timeline. */
export function formatDay(iso: string): string {
  return dayFormat.format(new Date(iso));
}

/** « 14 janv. 2025 » — titre court d'une étape de la timeline. */
export function formatDayShort(iso: string): string {
  return dayShortFormat.format(new Date(iso));
}

/** Regroupe les actions par jour calendaire local (`YYYY-MM-DD`). */
export function dayKey(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** « il y a 2 h » / « hier » / date courte — mention relative sous l'heure. */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  const diffMin = Math.max(0, Math.round((now.getTime() - then) / 60000));
  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `il y a ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  if (diffD === 1) return 'hier';
  if (diffD < 7) return `il y a ${diffD} j`;
  return formatDateTime(iso).split(',')[0];
}

/** « 1,28 s » / « 412 ms » — durée de traitement quand connue. */
export function formatDuration(ms: number | undefined): string | null {
  if (ms === undefined || ms === null) return null;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s`;
}

export const CATEGORY_ORDER: ActionCategory[] = [
  'creation',
  'modification',
  'suppression',
  'consultation',
  'validation',
  'authentification',
  'navigation',
  'export',
  'systeme',
];

export const STATUS_ORDER: ActionStatus[] = ['success', 'error', 'denied', 'pending'];
