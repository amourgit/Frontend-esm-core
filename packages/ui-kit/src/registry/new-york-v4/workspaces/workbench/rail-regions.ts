import { getGlobalStore } from '@egen-civitas/esm-state';
import type { ToolWindowAnchor } from '@egen-civitas/esm-extensions';

/**
 * Les rails dans l'arbre de régions.
 *
 * Le **placement** des options (dans quel rail, dans quel groupe, à quel rang) et le glisser-déposer appartiennent
 * entièrement au moteur de régions : une option est un élément, un groupe est une région. Le système des rails ne
 * place rien ; il **indexe** l'arbre pour appliquer sa propre configuration, l'ouverture de zones :
 *
 * - toute région de `page.rail-gauche` / `page.rail-droite` dont l'id contient un segment `groupe.<nom>` est un
 *   **groupe** ; l'ouverture de zone se règle pour tout le groupe (clic droit sur le groupe) ;
 * - toute option se règle individuellement (clic droit sur l'option).
 *
 * Un groupe se déclare comme n'importe quelle région : dans le `regions` du `routes.json` d'une app, ou dans l'interface.
 * Ses options y arrivent par `meta.group` (nom du groupe) ; le déplacement d'une option ou d'un groupe est du ressort
 * des régions (mode édition), jamais d'ici.
 */
export type RailSide = 'left' | 'right';

/** Région du rail de chaque côté. */
export const RAIL_REGION_IDS: Readonly<Record<RailSide, string>> = {
  left: 'page.rail-gauche',
  right: 'page.rail-droite',
};

/** Marque qui désigne un groupe dans le nom d'une région. */
export const GROUP_MARK = 'groupe.';

/** Groupes présents par défaut dans l'ossature (`esm-layout-app`) : le haut du rail et son bas. */
export const DEFAULT_GROUP_NAMES = { top: 'haut', bottom: 'bas' } as const;

/** Préfixe des éléments « option de rail » dans l'arbre. */
export const OPTION_ELEMENT_PREFIX = 'rail.option.';

export const optionElementId = (toolId: string) => `${OPTION_ELEMENT_PREFIX}${toolId}`;

/** Côté du rail qui contient la région `id` (ou qui l'est), `null` hors des rails. */
export function railSideOfRegion(id: string): RailSide | null {
  for (const side of ['left', 'right'] as const) {
    const root = RAIL_REGION_IDS[side];
    if (id === root || id.startsWith(`${root}.`)) return side;
  }
  return null;
}

/** Vrai pour une région de rail dont l'id contient un segment `groupe.<nom>` (`page.rail-gauche.groupe.haut`). */
export function isRailGroupRegion(id: string): boolean {
  const side = railSideOfRegion(id);
  if (!side) return false;
  const rest = id.slice(RAIL_REGION_IDS[side].length + 1);
  return rest.startsWith(GROUP_MARK) || rest.includes(`.${GROUP_MARK}`);
}

/** Id de la région d'un groupe nommé : `page.rail-gauche.groupe.outils`. */
export function groupRegionId(side: RailSide, name: string): string {
  return `${RAIL_REGION_IDS[side]}.${GROUP_MARK}${name}`;
}

/** Nom court d'un groupe : ce qui suit la dernière marque (`page.rail-gauche.groupe.outils` → `outils`). */
export function groupName(regionId: string): string {
  const at = regionId.lastIndexOf(GROUP_MARK);
  return at === -1 ? regionId : regionId.slice(at + GROUP_MARK.length);
}

/** Id de groupe valide pour `meta.group` : lettres, chiffres et tirets. */
export function isGroupName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/i.test(value);
}

/**
 * Nom du groupe proposé pour une option : `meta.group`, sinon `haut` (slots de rail) ou `bas` (slot de zone basse).
 * Les anciens noms `top` et `bottom` restent acceptés.
 */
export function proposedGroupName(slot: ToolWindowAnchor, group: unknown): string {
  if (isGroupName(group)) {
    if (group === 'top') return DEFAULT_GROUP_NAMES.top;
    if (group === 'bottom') return DEFAULT_GROUP_NAMES.bottom;
    return group;
  }
  return slot === 'bottom' ? DEFAULT_GROUP_NAMES.bottom : DEFAULT_GROUP_NAMES.top;
}

/** Côté du rail proposé : celui du slot, ou `meta.rail` pour le slot de zone basse. */
export function proposedSide(slot: ToolWindowAnchor, rail: unknown): RailSide {
  if (slot === 'bottom') return rail === 'right' ? 'right' : 'left';
  return slot;
}

/** Région de groupe proposée pour une option. */
export const proposedGroupRegion = (slot: ToolWindowAnchor, meta: { rail?: unknown; group?: unknown }) =>
  groupRegionId(proposedSide(slot, meta.rail), proposedGroupName(slot, meta.group));

/* ---------------------------------------------------------------------------------------------------------------
 * Index de l'arbre
 * ------------------------------------------------------------------------------------------------------------- */

/**
 * Visibilité d'une option (`meta.visibility`), avec la syntaxe des régions : le moteur la applique à l'élément de
 * l'option ; le système des rails ne fait que l'y transmettre et en tirer la conséquence pour la zone.
 */
export interface OptionVisibility {
  rule?: unknown;
  dimensions?: string[];
  hidden?: boolean;
  requiresActiveApp?: boolean;
}

/** Lit `meta.visibility` ; les champs invalides sont ignorés (jamais fatal). */
export function readVisibility(meta: unknown): OptionVisibility | undefined {
  const raw = (meta as { visibility?: unknown } | null | undefined)?.visibility;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const { rule, dimensions, hidden, requiresActiveApp } = raw as Record<string, unknown>;
  const visibility: OptionVisibility = {};
  if (rule !== undefined && rule !== null && typeof rule === 'object') visibility.rule = rule;
  if (Array.isArray(dimensions) && dimensions.every((d) => typeof d === 'string')) visibility.dimensions = dimensions;
  if (typeof hidden === 'boolean') visibility.hidden = hidden;
  if (typeof requiresActiveApp === 'boolean') visibility.requiresActiveApp = requiresActiveApp;
  return Object.keys(visibility).length > 0 ? visibility : undefined;
}

/** Vrai quand seule l'arbre de régions peut dire si l'option est visible (règle, dimensions ou masquage explicite). */
export const isEngineRestricted = (visibility: OptionVisibility | undefined): boolean =>
  visibility !== undefined &&
  (visibility.rule !== undefined || !!visibility.dimensions?.length || visibility.hidden === true);

/** Ce que le système des rails retient de l'arbre de régions. */
export interface RailIndex {
  /** Ids des régions de groupe, par côté, dans l'ordre de l'arbre. */
  groups: Record<RailSide, string[]>;
  /** Région de groupe qui contient chaque option (id de fenêtre d'outils), là où l'arbre l'a placée. */
  groupOf: Record<string, string>;
  /** Options présentes dans l'arbre et visibles pour le moteur (règle et dimensions satisfaites, non masquées). */
  present: string[];
}

export const emptyRailIndex = (): RailIndex => ({ groups: { left: [], right: [] }, groupOf: {}, present: [] });

/** Le strict nécessaire d'un nœud d'arbre : permet de tester sans moteur de régions. */
export interface IndexedNode {
  kind: 'region' | 'element';
  id: string;
  parent: string | null;
  /** Masqué par son réglage de visibilité (présent dans l'arbre, caché hors mode édition). */
  hidden?: boolean;
  children?: readonly IndexedNode[];
}

/** Indexe l'arbre : groupes de rail et groupe de chaque option. Fonction pure. */
export function indexRails(roots: readonly IndexedNode[]): RailIndex {
  const index = emptyRailIndex();
  const visit = (node: IndexedNode, group: string | null) => {
    let current = group;
    if (node.kind === 'region' && isRailGroupRegion(node.id)) {
      current = node.id;
      const side = railSideOfRegion(node.id)!;
      if (!index.groups[side].includes(node.id)) index.groups[side].push(node.id);
    }
    if (node.kind === 'element' && node.id.startsWith(OPTION_ELEMENT_PREFIX)) {
      const toolId = node.id.slice(OPTION_ELEMENT_PREFIX.length);
      if (!node.hidden) index.present.push(toolId);
      if (current) index.groupOf[toolId] = current;
    }
    for (const child of node.children ?? []) visit(child, current);
  };
  for (const root of roots) visit(root, null);
  return index;
}

export function sameRailIndex(a: RailIndex, b: RailIndex): boolean {
  const same = (x: readonly string[], y: readonly string[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  const keys = Object.keys(a.groupOf);
  return (
    same(a.groups.left, b.groups.left) &&
    same(a.groups.right, b.groups.right) &&
    same([...a.present].sort(), [...b.present].sort()) &&
    keys.length === Object.keys(b.groupOf).length &&
    keys.every((key) => a.groupOf[key] === b.groupOf[key])
  );
}

/** Index courant, publié par `RailIndexer` (dans l'arbre) et lu partout, y compris hors de l'arbre React des régions. */
export const railIndexStore = getGlobalStore<RailIndex>('workbench-rail-index', emptyRailIndex());

export const readRailIndex = (): RailIndex => railIndexStore.getState();
