import { getGlobalStore } from '@egen-civitas/esm-state';
import type { ToolWindowAnchor } from '@egen-civitas/esm-extensions';
import { isRailOpenMode, zoneForPosition, type RailOpenMode, type RailPosition } from './rail-layout';
import { isRailGroupRegion } from './rail-regions';

/**
 * Ouverture de zones : **dans quelle zone** une option (ou un groupe d'options) s'ouvre.
 *
 * Ce système est volontairement séparé des **régions** (`page.rail-gauche`, …), qui décident OÙ les options et leurs
 * groupes sont placés et les déplacent (`rail-regions.ts`). Un groupe est ici une région `groupe.*` d'un rail.
 *
 * Ici, on configure uniquement la **cible** d'ouverture, librement croisée : une option du rail gauche peut ouvrir
 * la zone droite, une option du rail droit la zone basse, etc. Aucune zone n'est codée en dur dans une option.
 *
 * Ordre de résolution (le plus précis gagne) :
 *   1. choix de l'utilisateur pour l'option (clic droit sur l'option) ;
 *   2. choix de l'utilisateur pour le groupe où elle se trouve (clic droit sur le groupe) ;
 *   3. configuration déclarée par l'app (`meta.opening`) ;
 *   4. repli de compatibilité : la zone qui correspond à la position dans le rail.
 */
export type ZoneTarget = ToolWindowAnchor;

export const ZONE_TARGETS: readonly ZoneTarget[] = ['left', 'right', 'bottom'];

/** Région de l'arbre global qui porte chaque zone : une table de configuration, pas de logique. */
export const ZONE_REGION_IDS: Readonly<Record<ZoneTarget, string>> = {
  left: 'page.zone-gauche',
  right: 'page.zone-droite',
  bottom: 'page.zone-bas',
};

export const ZONE_LABELS: Readonly<Record<ZoneTarget, string>> = {
  left: 'Zone gauche',
  right: 'Zone droite',
  bottom: 'Zone basse',
};

export function isZoneTarget(value: unknown): value is ZoneTarget {
  return value === 'left' || value === 'right' || value === 'bottom';
}

/** Configuration d'ouverture déclarée par une app dans la `meta` de son option. */
export interface OpeningProposal {
  zone: ZoneTarget;
  mode?: RailOpenMode;
}

/** Lit `meta.opening` ; `undefined` si absente ou invalide (la déclaration invalide est ignorée, jamais fatale). */
export function readOpeningProposal(meta: unknown): OpeningProposal | undefined {
  const raw = (meta as { opening?: unknown } | null | undefined)?.opening;
  if (!raw || typeof raw !== 'object') return undefined;
  const { zone, mode } = raw as { zone?: unknown; mode?: unknown };
  if (!isZoneTarget(zone)) return undefined;
  return isRailOpenMode(mode) ? { zone, mode } : { zone };
}

export interface ZoneOpeningState {
  /** Zone choisie par l'utilisateur pour une option (id d'option). */
  options: Record<string, ZoneTarget>;
  /** Zone choisie par l'utilisateur pour tout un groupe. */
  /** Zone choisie par l'utilisateur pour tout un groupe (id de la région `groupe.*`). */
  groups: Record<string, ZoneTarget>;
}

export type OpeningSource = 'option' | 'group' | 'declared' | 'position';

export function emptyZoneOpening(): ZoneOpeningState {
  return { options: {}, groups: {} };
}

/** Zone ouverte par une option et d'où vient ce choix. */
export function resolveOpening(input: {
  id: string;
  position: RailPosition;
  /** Région de groupe où se trouve l'option, ou `null`. */
  groupId: string | null;
  proposal?: OpeningProposal;
  opening: ZoneOpeningState;
}): { zone: ZoneTarget; source: OpeningSource } {
  const { id, position, groupId, proposal, opening } = input;
  const own = opening.options[id];
  if (own) return { zone: own, source: 'option' };
  const group = groupId ? opening.groups[groupId] : undefined;
  if (group) return { zone: group, source: 'group' };
  if (proposal) return { zone: proposal.zone, source: 'declared' };
  return { zone: zoneForPosition(position), source: 'position' };
}

/** Nouveau choix pour une option ; `zone === null` revient à la configuration déclarée. */
export function withOptionOpening(state: ZoneOpeningState, id: string, zone: ZoneTarget | null): ZoneOpeningState {
  const options = { ...state.options };
  if (zone === null) delete options[id];
  else options[id] = zone;
  return { ...state, options };
}

/** Nouveau choix pour un groupe ; `zone === null` le retire. */
export function withGroupOpening(state: ZoneOpeningState, key: string, zone: ZoneTarget | null): ZoneOpeningState {
  const groups = { ...state.groups };
  if (zone === null) delete groups[key];
  else groups[key] = zone;
  return { ...state, groups };
}

export const ZONE_OPENING_STORAGE_KEY = 'egen-workbench-zone-opening';
const ZONE_OPENING_VERSION = 1;

/** Relit un état mémorisé en écartant tout ce qui n'est pas valide (jamais d'exception). */
export function parseZoneOpening(raw: unknown): ZoneOpeningState {
  const state = emptyZoneOpening();
  if (!raw || typeof raw !== 'object') return state;
  const { version, options, groups } = raw as { version?: unknown; options?: unknown; groups?: unknown };
  if (version !== ZONE_OPENING_VERSION) return state;
  if (options && typeof options === 'object') {
    for (const [id, zone] of Object.entries(options)) if (id && isZoneTarget(zone)) state.options[id] = zone;
  }
  if (groups && typeof groups === 'object') {
    for (const [key, zone] of Object.entries(groups as Record<string, unknown>)) {
      if (isRailGroupRegion(key) && isZoneTarget(zone)) state.groups[key] = zone;
    }
  }
  return state;
}

function readStored(): ZoneOpeningState {
  try {
    const raw = window.localStorage.getItem(ZONE_OPENING_STORAGE_KEY);
    return raw ? parseZoneOpening(JSON.parse(raw)) : emptyZoneOpening();
  } catch {
    return emptyZoneOpening();
  }
}

export const zoneOpeningStore = getGlobalStore<ZoneOpeningState>('workbench-zone-opening', readStored());

zoneOpeningStore.subscribe((state) => {
  try {
    window.localStorage.setItem(
      ZONE_OPENING_STORAGE_KEY,
      JSON.stringify({ version: ZONE_OPENING_VERSION, options: state.options, groups: state.groups }),
    );
  } catch {
    // stockage indisponible : le choix reste valable pour la session
  }
});

/** Rend toutes les ouvertures à la configuration déclarée par les apps. */
export function resetZoneOpening() {
  zoneOpeningStore.setState(emptyZoneOpening(), true);
}
