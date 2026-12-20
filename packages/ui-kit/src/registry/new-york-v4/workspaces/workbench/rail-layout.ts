import { getGlobalStore } from '@egen-civitas/esm-state';
import type { ToolWindowAnchor } from '@egen-civitas/esm-extensions';
import { DEFAULT_GROUP_NAMES, groupName, railSideOfRegion, type RailSide } from './rail-regions';

/**
 * Réglages des options de rail que le moteur de régions ne porte pas : le **mode d'ouverture** (compartiment par
 * défaut ou séparé). Le placement (rail, groupe, rang) et le glisser-déposer sont ceux des régions (`rail-regions.ts`) ;
 * la zone ouverte se règle dans `zone-opening.ts`. Seules les surcharges de l'utilisateur sont mémorisées.
 */
export type { RailSide } from './rail-regions';

/** Où une option se trouve dans le rail : son côté et le nom de son groupe (`haut`, `bas`, `outils`…). */
export interface RailPosition {
  rail: RailSide;
  group: string;
}

export const RAIL_LAYOUT_STORAGE_KEY = 'egen-workbench-rail-layout';
const RAIL_LAYOUT_VERSION = 2;

/**
 * Façon dont une option ouvre sa zone latérale :
 * - `default` : dans le compartiment par défaut de la zone (une seule option à la fois) ;
 * - `separate` : dans un compartiment propre, empilé à côté des autres et ouvert indépendamment.
 * Sans effet dans la zone basse (pas de compartiments).
 */
export type RailOpenMode = 'default' | 'separate';

export function isRailOpenMode(value: unknown): value is RailOpenMode {
  return value === 'default' || value === 'separate';
}

export interface RailLayoutState {
  /** Modes d'ouverture choisis par l'utilisateur (seulement ceux qui diffèrent de la proposition de l'app). */
  modes: Record<string, RailOpenMode>;
}

/** Position d'une option d'après la région de groupe où l'arbre l'a placée ; `null` si elle n'est pas dans un groupe. */
export function positionOfGroupRegion(regionId: string | undefined): RailPosition | null {
  const rail = regionId ? railSideOfRegion(regionId) : null;
  return regionId && rail ? { rail, group: groupName(regionId) } : null;
}

/** Zone ouverte par défaut selon la position : groupe du bas → zone basse, sinon la zone du même côté. */
export function zoneForPosition({ rail, group }: RailPosition): ToolWindowAnchor {
  return group === DEFAULT_GROUP_NAMES.bottom ? 'bottom' : rail;
}

/** Mode d'ouverture proposé par l'app : `meta.opening.mode`, sinon compartiment propre si `meta.compartment` est un objet. */
export function proposedOpenMode(meta: { compartment?: unknown; opening?: unknown }): RailOpenMode {
  const declared = (meta.opening as { mode?: unknown } | null | undefined)?.mode;
  if (isRailOpenMode(declared)) return declared;
  return meta.compartment !== undefined && meta.compartment !== 'default' && meta.compartment !== null
    ? 'separate'
    : 'default';
}

/** Nouveau mode choisi pour `id` ; revenir à la proposition retire la surcharge. */
export function applyOpenMode(
  layout: RailLayoutState,
  id: string,
  proposed: RailOpenMode,
  mode: RailOpenMode,
): RailLayoutState {
  const modes = { ...layout.modes };
  if (mode === proposed) delete modes[id];
  else modes[id] = mode;
  return { modes };
}

/** Retire la surcharge d'une option : elle retourne au mode proposé par son app. */
export function withoutOverrides(layout: RailLayoutState, id: string): RailLayoutState {
  const modes = { ...layout.modes };
  delete modes[id];
  return { modes };
}

const defaultLayout = (): RailLayoutState => ({ modes: {} });

/** Lecture tolérante : toute valeur invalide est ignorée (jamais d'erreur au démarrage du shell). */
export function parseRailLayout(raw: unknown): RailLayoutState {
  const layout = defaultLayout();
  if (!raw || typeof raw !== 'object') return layout;
  const { modes } = raw as { version?: unknown; modes?: unknown };
  // Les versions antérieures mémorisaient aussi placements et ordre : ils sont désormais ceux des régions.
  if (modes && typeof modes === 'object') {
    for (const [id, mode] of Object.entries(modes as Record<string, unknown>)) {
      if (id && isRailOpenMode(mode)) layout.modes[id] = mode;
    }
  }
  return layout;
}

function readStoredLayout(): RailLayoutState {
  try {
    const raw = window.localStorage.getItem(RAIL_LAYOUT_STORAGE_KEY);
    return raw ? parseRailLayout(JSON.parse(raw)) : defaultLayout();
  } catch {
    return defaultLayout();
  }
}

export const railLayoutStore = getGlobalStore<RailLayoutState>('workbench-rail-layout', readStoredLayout());

railLayoutStore.subscribe((state) => {
  try {
    window.localStorage.setItem(
      RAIL_LAYOUT_STORAGE_KEY,
      JSON.stringify({ version: RAIL_LAYOUT_VERSION, modes: state.modes }),
    );
  } catch {
    // stockage indisponible : le réglage reste valable pour la session
  }
});

/** Rétablit, pour toutes les options, le mode d'ouverture proposé par leurs apps. */
export function resetRailLayout() {
  railLayoutStore.setState(defaultLayout(), true);
}
