import { type Composition, implicitRegionId, isLevelRef, type NodeSettings, levelRef } from './model';

// =============================================================================
//  Résolution de l'arbre affiché (pur) : niveaux → régions (à l'infini) → options.
//  Rien n'est jamais perdu : un parent disparu, un cycle ou un niveau non rendu renvoient l'option dans la région
//  par défaut du niveau d'accueil.
// =============================================================================

export interface TreeNode {
  kind: 'level' | 'region' | 'item';
  id: string;
  level: string;
  order: number;
  settings: NodeSettings;
  children: TreeNode[];
}

export interface DiscoveredItem {
  id: string;
  /** Niveau PROPOSÉ par l'app. */
  level: string;
  order: number;
}

/** Niveau qui contient une région ; `null` si la chaîne est rompue, supprimée ou circulaire. */
export function levelOfRef(doc: Composition, ref: string): string | null {
  const seen = new Set<string>();
  let current = ref;
  while (!isLevelRef(current)) {
    const region = doc.regions[current];
    if (!region || region.deleted || !region.parent || seen.has(current)) return null;
    seen.add(current);
    current = region.parent;
  }
  return current.slice(1);
}

/** Niveau que vise une option : celui où l'utilisateur l'a placée, sinon celui proposé par l'app. */
export function levelOfItem(doc: Composition, item: DiscoveredItem): string {
  const parent = doc.items[item.id]?.parent;
  return (parent && levelOfRef(doc, parent)) || item.level;
}

export function defaultRegionOf(doc: Composition, level: string): string {
  const chosen = doc.levels[level]?.defaultRegion;
  return chosen && levelOfRef(doc, chosen) === level ? chosen : implicitRegionId(level);
}

export function buildTree(
  doc: Composition,
  levels: readonly string[],
  items: readonly DiscoveredItem[],
  resolve: (level: string) => string | null = (l) => l,
): TreeNode[] {
  const childrenOf = new Map<string, TreeNode[]>();
  const push = (parent: string, node: TreeNode) => childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), node]);

  for (const [id, region] of Object.entries(doc.regions)) {
    if (region.deleted || !region.parent) continue;
    const level = levelOfRef(doc, region.parent);
    if (!level) continue;
    push(region.parent, { kind: 'region', id, level, order: region.order ?? 0, settings: region, children: [] });
  }

  const needsDefault = new Set<string>();
  for (const item of items) {
    const settings = doc.items[item.id] ?? {};
    const wanted = levelOfItem(doc, item);
    const target = resolve(wanted);
    if (!target) continue;
    const own = settings.parent && levelOfRef(doc, settings.parent) === target ? settings.parent : null;
    const parent = own ?? defaultRegionOf(doc, target);
    if (parent === implicitRegionId(target) && (!doc.regions[parent] || doc.regions[parent].deleted))
      needsDefault.add(target);
    const order = settings.order ?? item.order;
    push(parent, { kind: 'item', id: item.id, level: target, order, settings, children: [] });
  }

  for (const level of needsDefault) {
    const id = implicitRegionId(level);
    push(levelRef(level), { kind: 'region', id, level, order: 1e6, settings: { grow: 1 }, children: [] });
  }

  const fill = (ref: string): TreeNode[] =>
    (childrenOf.get(ref) ?? [])
      .sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((node) => (node.kind === 'region' ? { ...node, children: fill(node.id) } : node));

  return levels.map((level, order) => ({
    kind: 'level',
    id: level,
    level,
    order,
    settings: doc.levels[level] ?? {},
    children: fill(levelRef(level)),
  }));
}

export function findNode(tree: readonly TreeNode[], kind: TreeNode['kind'], id: string): TreeNode[] | null {
  for (const node of tree) {
    if (node.kind === kind && node.id === id) return [node];
    const below = findNode(node.children, kind, id);
    if (below) return [node, ...below];
  }
  return null;
}

export const flatten = (nodes: readonly TreeNode[], depth = 0): Array<{ node: TreeNode; depth: number }> =>
  nodes.flatMap((node) => [{ node, depth }, ...flatten(node.children, depth + 1)]);
