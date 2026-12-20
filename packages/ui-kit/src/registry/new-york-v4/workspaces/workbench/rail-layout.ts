import { getGlobalStore } from '@egen-civitas/esm-state';
import type { ToolWindowAnchor, ToolWindowMeta } from '@egen-civitas/esm-extensions';

/**
 * Disposition des rails : **où** chaque fenêtre d'outils apparaît.
 *
 * Une app ne fixe plus l'emplacement de ses options : sa déclaration (slot + `meta.rail` + `meta.order`) est une
 * **proposition**. L'utilisateur la remplace à chaud (glisser-déposer ou menu contextuel du rail) ; seules ses
 * surcharges sont mémorisées, si bien qu'une nouvelle app arrive toujours à l'emplacement qu'elle propose.
 *
 * Le **mode d'ouverture** (compartiment par défaut ou séparé) se règle de la même façon.
 *
 * La zone ouverte découle uniquement de la position courante, jamais de la déclaration :
 *
 *   rail gauche, groupe haut → zone gauche      rail droit, groupe haut → zone droite
 *   rail gauche, groupe bas  → zone basse       rail droit, groupe bas  → zone basse
 */
export type RailSide = 'left' | 'right';
/** Id d'un groupe de rail : `top` et `bottom` par défaut, ou tout nom libre (`outils`, `ia`…) déclaré par une app. */
export type RailGroup = string;

export interface RailPosition {
  rail: RailSide;
  group: RailGroup;
}

/** Clé d'un groupe de rail : `left:top`, `right:bottom`, `left:outils`… */
export type RailGroupKey = `${RailSide}:${RailGroup}`;

/** Les quatre groupes toujours présents ; les autres existent dès qu'une app ou une déclaration les nomme. */
export const RAIL_GROUP_KEYS: readonly RailGroupKey[] = ['left:top', 'left:bottom', 'right:top', 'right:bottom'];

export const RAIL_LAYOUT_STORAGE_KEY = 'egen-workbench-rail-layout';
const RAIL_LAYOUT_VERSION = 1;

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
  /** Emplacements choisis par l'utilisateur (seulement ceux qui diffèrent de la proposition de l'app). */
  placements: Record<string, RailPosition>;
  /** Modes d'ouverture choisis par l'utilisateur (seulement ceux qui diffèrent de la proposition de l'app). */
  modes: Record<string, RailOpenMode>;
  /** Ordre choisi par l'utilisateur dans chaque groupe (ids, y compris ceux d'apps momentanément absentes). */
  order: Partial<Record<RailGroupKey, string[]>>;
}

export function railGroupKey({ rail, group }: RailPosition): RailGroupKey {
  return `${rail}:${group}`;
}

export function parseRailGroupKey(key: string): RailPosition | null {
  const at = key.indexOf(':');
  const rail = key.slice(0, at);
  const group = key.slice(at + 1);
  return isRailSide(rail) && isRailGroup(group) ? { rail, group } : null;
}

export function isSameRailPosition(a: RailPosition, b: RailPosition): boolean {
  return a.rail === b.rail && a.group === b.group;
}

/** Zone ouverte par une option selon sa position : groupe haut → zone du même côté, groupe bas → zone basse. */
export function zoneForPosition({ rail, group }: RailPosition): ToolWindowAnchor {
  return group === 'bottom' ? 'bottom' : rail;
}

/** Emplacement proposé par la déclaration d'une app (slot de rail + `meta.rail` pour la zone basse). */
export function proposedRailPosition(
  declared: ToolWindowAnchor,
  meta: Pick<ToolWindowMeta, 'rail'> & { group?: unknown },
): RailPosition {
  const named = isRailGroup(meta.group) ? meta.group : undefined;
  if (declared === 'bottom') return { rail: meta.rail === 'right' ? 'right' : 'left', group: named ?? 'bottom' };
  return { rail: declared, group: named ?? 'top' };
}

/**
 * Fusionne deux ordres : `primary` est gardé tel quel, et chaque id de `reference` absent de `primary` est
 * inséré juste après son plus proche prédécesseur (dans `reference`) déjà placé — ou en tête s'il n'en a pas.
 * Sert à intégrer une nouvelle option sans bousculer l'ordre choisi, et à préserver la place des options d'apps
 * momentanément absentes quand l'utilisateur réordonne ce qui est visible.
 */
export function mergeOrder(primary: readonly string[], reference: readonly string[]): string[] {
  const result = [...new Set(primary)];
  const placed = new Set(result);
  reference.forEach((id, index) => {
    if (placed.has(id)) return;
    let at = 0;
    for (let previous = index - 1; previous >= 0; previous--) {
      const anchor = result.indexOf(reference[previous]);
      if (anchor !== -1) {
        at = anchor + 1;
        break;
      }
    }
    result.splice(at, 0, id);
    placed.add(id);
  });
  return result;
}

/** Un élément à disposer : son id, l'emplacement proposé par l'app et son rang de base (`meta.order`, puis slot). */
export interface RailLayoutEntry {
  id: string;
  proposed: RailPosition;
}

/**
 * Répartit des entrées (déjà triées par rang de base) dans les quatre groupes, selon les surcharges de `layout`.
 * Résultat : ids ordonnés par groupe.
 */
export function resolveRailGroups(
  entries: readonly RailLayoutEntry[],
  layout: RailLayoutState,
  /** Groupes déclarés (même vides) en plus des quatre par défaut. */
  extraKeys: readonly RailGroupKey[] = [],
): Record<RailGroupKey, string[]> {
  const keys = new Set<RailGroupKey>([...RAIL_GROUP_KEYS, ...extraKeys]);
  for (const entry of entries) keys.add(railGroupKey(layout.placements[entry.id] ?? entry.proposed));
  for (const key of Object.keys(layout.order)) if (parseRailGroupKey(key)) keys.add(key as RailGroupKey);
  const base = emptyGroups([...keys]);
  for (const entry of entries) base[railGroupKey(layout.placements[entry.id] ?? entry.proposed)].push(entry.id);
  const groups = emptyGroups([...keys]);
  for (const key of keys) {
    const present = new Set(base[key]);
    const chosen = (layout.order[key] ?? []).filter((id) => present.has(id));
    groups[key] = mergeOrder(chosen, base[key]);
  }
  return groups;
}

/**
 * Vrai si une option de mode `openMode` s'ouvre dans un compartiment séparé quand elle est rangée dans le groupe
 * `key` : seuls les groupes du haut ouvrent une zone latérale (le groupe du bas ouvre la zone basse, sans compartiments).
 */
export function opensSeparatelyIn(openMode: RailOpenMode, key: RailGroupKey): boolean {
  return openMode === 'separate' && key.endsWith(':top');
}

/**
 * Rangement visuel d'un groupe : d'abord les options qui s'ouvrent dans la zone par défaut, puis (sous une
 * séparation) celles qui s'ouvrent dans un compartiment séparé. Partition stable : l'ordre choisi est gardé dans
 * chaque moitié. Retourne `ids` lui-même si le groupe est déjà rangé.
 */
export function partitionByOpening(ids: readonly string[], isSeparate: (id: string) => boolean): readonly string[] {
  const defaults = ids.filter((id) => !isSeparate(id));
  const separate = ids.filter(isSeparate);
  const sorted = [...defaults, ...separate];
  return sorted.every((id, index) => id === ids[index]) ? ids : sorted;
}

export function emptyGroups(extraKeys: readonly RailGroupKey[] = []): Record<RailGroupKey, string[]> {
  const groups: Record<RailGroupKey, string[]> = { 'left:top': [], 'left:bottom': [], 'right:top': [], 'right:bottom': [] };
  for (const key of extraKeys) groups[key] ??= [];
  return groups;
}

/**
 * Calcule la nouvelle disposition après le dépôt de `id` dans `to` : `groups` est la répartition **visible**
 * finale (après le dépôt). Les ordres mémorisés gardent la place des options invisibles (app non montée).
 */
export function applyRailMove(
  layout: RailLayoutState,
  move: {
    id: string;
    proposed: RailPosition;
    to: RailPosition;
    groups: Readonly<Record<RailGroupKey, readonly string[]>>;
  },
): RailLayoutState {
  const placements = { ...layout.placements };
  if (isSameRailPosition(move.to, move.proposed)) delete placements[move.id];
  else placements[move.id] = { ...move.to };

  const target = railGroupKey(move.to);
  const order: RailLayoutState['order'] = {};
  const keys = new Set<string>([...RAIL_GROUP_KEYS, ...Object.keys(move.groups), ...Object.keys(layout.order)]);
  for (const key of keys as Set<RailGroupKey>) {
    const visible = (move.groups[key] ?? []).filter((id) => key === target || id !== move.id);
    const previous = (layout.order[key] ?? []).filter((id) => id !== move.id);
    const merged = mergeOrder(visible, previous);
    if (merged.length > 0) order[key] = merged;
  }
  return { ...layout, placements, order };
}

/** Mode d'ouverture proposé par l'app : compartiment propre si sa `meta.compartment` est un objet. */
export function proposedOpenMode(meta: { compartment?: unknown; opening?: unknown }): RailOpenMode {
  const declared = (meta.opening as { mode?: unknown } | null | undefined)?.mode;
  if (isRailOpenMode(declared)) return declared;
  return meta.compartment !== undefined && meta.compartment !== 'default' && meta.compartment !== null
    ? 'separate'
    : 'default';
}

/** Nouvelle disposition après le choix d'un mode d'ouverture ; revenir au mode proposé efface la surcharge. */
export function applyOpenMode(
  layout: RailLayoutState,
  id: string,
  proposed: RailOpenMode,
  mode: RailOpenMode,
): RailLayoutState {
  const modes = { ...layout.modes };
  if (mode === proposed) delete modes[id];
  else modes[id] = mode;
  return { ...layout, modes };
}

/** Retire toutes les surcharges d'une option : elle retourne à l'emplacement proposé par son app. */
export function withoutOverrides(layout: RailLayoutState, id: string): RailLayoutState {
  const placements = { ...layout.placements };
  delete placements[id];
  const modes = { ...layout.modes };
  delete modes[id];
  const order: RailLayoutState['order'] = {};
  for (const key of Object.keys(layout.order) as RailGroupKey[]) {
    const rest = (layout.order[key] ?? []).filter((other) => other !== id);
    if (rest.length > 0) order[key] = rest;
  }
  return { placements, modes, order };
}

/* ---------------------------------------------------------------------------------------------------------------
 * Glisser-déposer : calculs purs de l'aperçu (indépendants de la bibliothèque de drag and drop).
 * Les cibles sont soit un id d'option, soit l'id de dépôt d'un groupe (`railGroupDropId`).
 * ------------------------------------------------------------------------------------------------------------- */

const GROUP_DROP_PREFIX = 'rail-group:';

/** Id de dépôt d'un groupe entier (cible fiable même quand le groupe est vide). */
export function railGroupDropId(key: RailGroupKey): string {
  return `${GROUP_DROP_PREFIX}${key}`;
}

export function isRailGroupDropId(id: string): boolean {
  return id.startsWith(GROUP_DROP_PREFIX);
}

/** Groupe désigné par `id` : celui d'un id de dépôt de groupe, ou celui qui contient l'option `id`. */
export function findRailGroup(groups: Readonly<Record<RailGroupKey, readonly string[]>>, id: string) {
  if (isRailGroupDropId(id)) {
    const key = id.slice(GROUP_DROP_PREFIX.length) as RailGroupKey;
    return key in groups ? key : undefined;
  }
  return (Object.keys(groups) as RailGroupKey[]).find((key) => groups[key].includes(id));
}

/**
 * Aperçu pendant le survol : si `activeId` survole un autre groupe, il y est inséré avant `overId` (après si
 * `below`), ou à la fin si la cible est le groupe lui-même. Même groupe : aucun changement (le tri visuel est
 * géré par la liste triable). Retourne la même référence quand rien ne change.
 */
export function previewRailDragOver(
  groups: Record<RailGroupKey, string[]>,
  activeId: string,
  overId: string,
  below: boolean,
): Record<RailGroupKey, string[]> {
  const from = findRailGroup(groups, activeId);
  const to = findRailGroup(groups, overId);
  if (!from || !to || from === to) return groups;
  const target = groups[to];
  const overIndex = target.indexOf(overId);
  const index = overIndex === -1 ? target.length : overIndex + (below ? 1 : 0);
  return {
    ...groups,
    [from]: groups[from].filter((id) => id !== activeId),
    [to]: [...target.slice(0, index), activeId, ...target.slice(index)],
  };
}

/** Répartition finale au dépôt de `activeId` sur `overId` (réordonnancement dans le groupe d'arrivée). */
export function finalizeRailDrop(
  groups: Record<RailGroupKey, string[]>,
  activeId: string,
  overId: string,
): { to: RailGroupKey; groups: Record<RailGroupKey, string[]> } | null {
  const to = findRailGroup(groups, overId);
  if (!to) return null;
  if (findRailGroup(groups, activeId) !== to || isRailGroupDropId(overId)) return { to, groups };
  const list = groups[to];
  const from = list.indexOf(activeId);
  const at = list.indexOf(overId);
  if (from === -1 || at === -1 || from === at) return { to, groups };
  const next = [...list];
  next.splice(at, 0, ...next.splice(from, 1));
  return { to, groups: { ...groups, [to]: next } };
}

function isRailSide(value: unknown): value is RailSide {
  return value === 'left' || value === 'right';
}

/** Un id de groupe : lettres, chiffres et tirets (pas de `:` qui sépare le côté du groupe dans la clé). */
export function isRailGroup(value: unknown): value is RailGroup {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/i.test(value);
}

function defaultLayout(): RailLayoutState {
  return { placements: {}, modes: {}, order: {} };
}

/** Lecture tolérante : toute valeur invalide est ignorée (jamais d'erreur au démarrage du shell). */
export function parseRailLayout(raw: unknown): RailLayoutState {
  const layout = defaultLayout();
  if (!raw || typeof raw !== 'object') return layout;
  const { version, placements, modes, order } = raw as {
    version?: unknown;
    placements?: unknown;
    modes?: unknown;
    order?: unknown;
  };
  if (version !== RAIL_LAYOUT_VERSION) return layout;
  if (placements && typeof placements === 'object') {
    for (const [id, position] of Object.entries(placements as Record<string, unknown>)) {
      const { rail, group } = (position ?? {}) as { rail?: unknown; group?: unknown };
      if (id && isRailSide(rail) && isRailGroup(group)) layout.placements[id] = { rail, group };
    }
  }
  if (modes && typeof modes === 'object') {
    for (const [id, mode] of Object.entries(modes as Record<string, unknown>)) {
      if (id && isRailOpenMode(mode)) layout.modes[id] = mode;
    }
  }
  if (order && typeof order === 'object') {
    for (const [key, ids] of Object.entries(order as Record<string, unknown>)) {
      if (parseRailGroupKey(key) && Array.isArray(ids)) {
        const clean = [...new Set(ids.filter((id): id is string => typeof id === 'string' && id.length > 0))];
        if (clean.length > 0) layout.order[key as RailGroupKey] = clean;
      }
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
      JSON.stringify({
        version: RAIL_LAYOUT_VERSION,
        placements: state.placements,
        modes: state.modes,
        order: state.order,
      }),
    );
  } catch {
    // stockage indisponible : la disposition reste valable pour la session
  }
});

/** Rétablit, pour toutes les options, l'emplacement et l'ordre proposés par leurs apps. */
export function resetRailLayout() {
  railLayoutStore.setState(defaultLayout(), true);
}
