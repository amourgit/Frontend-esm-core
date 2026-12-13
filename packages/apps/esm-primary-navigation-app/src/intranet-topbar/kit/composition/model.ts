// =============================================================================
//  COMPOSITION de la TopBar — modèle de données (pur)
//
//  Comme les Dimensions : trois collections À PLAT (niveaux, régions, options), reliées par `parent`. Déplacer un
//  élément = changer son `parent` ; les couches (configuration < utilisateur) se fusionnent clé par clé.
//    parent d'une région ou d'une option : `@<niveau>` (directement dans le niveau) ou l'id d'une région.
//  Une OPTION (extension d'app) ne se supprime jamais : on la place, on la masque, on la réinitialise. Seul le
//  développeur la retire (en retirant son extension).
// =============================================================================

export type Device = 'mobile' | 'tablet' | 'desktop';
export const DEVICES: readonly Device[] = ['mobile', 'tablet', 'desktop'];

/** Réglages d'une boîte (niveau, région ou option). Une clé absente = comportement par défaut. */
export interface NodeSettings {
  name?: string;
  // Disposition des enfants
  display?: 'flex' | 'grid';
  direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  align?: 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
  wrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  gap?: string;
  columns?: string;
  // Taille et place dans le parent
  width?: string;
  height?: string;
  minWidth?: string;
  minHeight?: string;
  maxWidth?: string;
  maxHeight?: string;
  grow?: number;
  shrink?: number;
  basis?: string;
  alignSelf?: 'auto' | 'stretch' | 'flex-start' | 'center' | 'flex-end';
  padding?: string;
  margin?: string;
  // Apparence
  background?: string;
  color?: string;
  border?: string;
  radius?: string;
  shadow?: 'none' | 'sm' | 'md' | 'lg';
  opacity?: number;
  overflow?: 'visible' | 'hidden' | 'auto' | 'scroll';
  separator?: 'none' | 'before' | 'after' | 'both';
  // Visibilité
  hidden?: boolean;
  hideOn?: Device[];
  /** Région repliée derrière un bouton « … » qui ouvre son contenu. */
  collapse?: 'never' | 'mobile' | 'always';
  showLabel?: boolean;
}

export interface LevelNode extends NodeSettings {
  /** Région qui accueille les options non placées. */
  defaultRegion?: string;
  /** Niveau créé par l'utilisateur ou la configuration : rendu même vide. */
  custom?: boolean;
}
export interface RegionNode extends NodeSettings {
  parent: string;
  order: number;
  /** Région supprimée (masque aussi celle d'une couche inférieure). */
  deleted?: boolean;
}
export interface ItemNode extends NodeSettings {
  parent?: string;
  order?: number;
}

export interface Composition {
  levels: Record<string, LevelNode>;
  regions: Record<string, RegionNode>;
  items: Record<string, ItemNode>;
  /** Ordre de la pile choisi (prime sur la configuration `levels.order` et sur les rangs des apps). */
  levelOrder?: string[];
}

export const emptyComposition = (): Composition => ({ levels: {}, regions: {}, items: {} });

export const levelRef = (level: string) => `@${level}`;
export const isLevelRef = (ref: string) => ref.startsWith('@');
/** Région par défaut implicite d'un niveau (matérialisée dès qu'on la configure). */
export const implicitRegionId = (level: string) => `default-${level}`;

// ---- Validation -------------------------------------------------------------------------------------------------

const UNIT = 'px|rem|em|%|vw|vh|vmin|vmax|dvw|dvh|svw|svh|lvw|lvh|cqw|cqh|cqi|cqb|ch|ex|lh|rlh|cm|mm|in|pt|pc|q|fr';
const NUMBER = '-?(?:\\d+|\\d*\\.\\d+)';
const LENGTH = new RegExp(`^(?:0|${NUMBER}(?:${UNIT}))$`, 'i');
const KEYWORD = /^(?:auto|fit-content|min-content|max-content|stretch|none)$/i;
const FUNCTION = /^(?:calc|min|max|clamp|fit-content|var|minmax|repeat|env)\([a-z0-9%\s.,+\-*/()_]*\)$/i;

/** Une taille CSS : mot-clé, longueur avec unité, ou fonction (`calc`, `clamp`…). */
export const isSize = (value: unknown): value is string =>
  typeof value === 'string' && (KEYWORD.test(value) || LENGTH.test(value) || FUNCTION.test(value));
/** 1 à 4 tailles (padding, margin, gap). */
export const isSizeList = (value: unknown): boolean => {
  if (typeof value !== 'string' || !value.trim()) return false;
  const parts = value.trim().match(/(?:[a-z-]+\([^()]*(?:\([^()]*\))?[^()]*\)|\S+)/gi) ?? [];
  return parts.length <= 4 && parts.every(isSize);
};
/** Valeur CSS libre mais bornée : jamais de `;`, `{`, `}`, `<`. */
const isFreeCss = (v: unknown) => typeof v === 'string' && v.length <= 400 && !/[;{}<>]/.test(v);

const oneOf =
  (...values: string[]) =>
  (v: unknown) =>
    values.includes(v as string);
const bool = (v: unknown) => typeof v === 'boolean';
const num = (min: number, max: number) => (v: unknown) => typeof v === 'number' && v >= min && v <= max;

export const VALIDATORS: Record<string, (v: unknown) => boolean> = {
  name: (v) => typeof v === 'string' && v.length <= 60,
  display: oneOf('flex', 'grid'),
  direction: oneOf('row', 'column', 'row-reverse', 'column-reverse'),
  justify: oneOf('flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'),
  align: oneOf('stretch', 'flex-start', 'center', 'flex-end', 'baseline'),
  wrap: oneOf('nowrap', 'wrap', 'wrap-reverse'),
  gap: isSizeList,
  columns: isFreeCss,
  width: isSize,
  height: isSize,
  minWidth: isSize,
  minHeight: isSize,
  maxWidth: isSize,
  maxHeight: isSize,
  grow: num(0, 100),
  shrink: num(0, 100),
  basis: isSize,
  alignSelf: oneOf('auto', 'stretch', 'flex-start', 'center', 'flex-end'),
  padding: isSizeList,
  margin: isSizeList,
  background: isFreeCss,
  color: isFreeCss,
  border: isFreeCss,
  radius: isSizeList,
  shadow: oneOf('none', 'sm', 'md', 'lg'),
  opacity: num(0, 1),
  overflow: oneOf('visible', 'hidden', 'auto', 'scroll'),
  separator: oneOf('none', 'before', 'after', 'both'),
  hidden: bool,
  hideOn: (v) => Array.isArray(v) && v.every((d) => (DEVICES as readonly string[]).includes(d)),
  collapse: oneOf('never', 'mobile', 'always'),
  showLabel: bool,
  defaultRegion: (v) => typeof v === 'string',
  custom: bool,
};

const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const isSafeId = (id: string) => /^[^\s"'<>\\]{1,160}$/.test(id) && !FORBIDDEN.has(id);

function sanitizeNode(raw: unknown, structural: boolean): Record<string, unknown> | null {
  if (!isObject(raw)) return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (VALIDATORS[key]?.(value)) out[key] = value;
    else if (structural && key === 'parent' && typeof value === 'string') out[key] = value;
    else if (structural && key === 'order' && Number.isFinite(value)) out[key] = value;
    else if (structural && key === 'deleted' && typeof value === 'boolean') out[key] = value;
  }
  return out;
}

/** Lit un document venu de l'extérieur (stockage, configuration, import) : tout ce qui est invalide est ignoré. */
export function sanitize(raw: unknown): Composition {
  const result = emptyComposition();
  if (!isObject(raw)) return result;
  for (const bucket of ['levels', 'regions', 'items'] as const) {
    const entries = raw[bucket];
    if (!isObject(entries)) continue;
    for (const [id, value] of Object.entries(entries)) {
      const node = isSafeId(id) ? sanitizeNode(value, bucket !== 'levels') : null;
      if (node) (result[bucket] as Record<string, unknown>)[id] = node;
    }
  }
  if (Array.isArray(raw.levelOrder)) result.levelOrder = raw.levelOrder.filter((x) => typeof x === 'string');
  return result;
}

/** Fusion de couches, clé par clé : la couche supérieure prime. */
export function mergeLayers(base: Composition, top: Composition): Composition {
  const merge = <T>(a: Record<string, T>, b: Record<string, T>) => {
    const out: Record<string, T> = { ...a };
    for (const [id, node] of Object.entries(b)) out[id] = { ...a[id], ...node };
    return out;
  };
  return {
    levels: merge(base.levels, top.levels),
    regions: merge(base.regions, top.regions),
    items: merge(base.items, top.items),
    levelOrder: top.levelOrder ?? base.levelOrder,
  };
}
