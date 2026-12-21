import {
  DEFAULT_REGION_LAYER_ORDER,
  regionLayerKeys,
  type RegionLayerScope,
  type RegionsDocument,
  type RegionsNode,
  type RegionSystemState,
  type RegionTreeNode,
  type ResolvedRegionTree,
} from '@egen-civitas/esm-framework';

/**
 * Catalogue des régions : ce que l'arbre contient et, surtout, **pourquoi** chaque nœud est où il est. Fonction pure : elle
 * lit l'état du moteur de régions (propositions des apps et du code, couches de configuration) et l'arbre résolu, et ne
 * modifie rien. Les couches s'empilent de la plus faible à la plus forte ; la dernière qui fixe un champ l'emporte.
 */
export type OriginKind = 'declaration' | 'code' | 'app' | 'organization' | 'dimension' | 'user';

/** Une contribution à un nœud : qui l'a posée, et quels réglages elle fixe. */
export interface CatalogOrigin {
  /** Nom de la source (clé de proposition, ou `portée:identifiant` d'une couche). */
  source: string;
  kind: OriginKind;
  /** Rang d'une proposition (plus bas = plus faible) ; absent pour les couches. */
  rank?: number;
  /** Réglages fixés (clés du nœud ; `écran:<nom>` pour un réglage par écran). */
  fields: string[];
  /** Parent fixé par cette contribution (`null` : détaché), s'il y en a un. */
  parent?: string | null;
  order?: number;
}

export interface CatalogEntry {
  kind: 'region' | 'element';
  id: string;
  name: string;
  /** Région parente effective (`null` : racine). */
  parent: string | null;
  /** Ancêtres, de la racine au parent. */
  path: string[];
  depth: number;
  order: number;
  /** Région dont l'id contient un segment `groupe.<nom>`. */
  group: boolean;
  /** Masqué par son réglage de visibilité. */
  hidden: boolean;
  /** Écarté de l'arbre affiché par une règle ou une dimension. */
  filtered: boolean;
  /** Contributions, de la plus faible à la plus forte. */
  origins: CatalogOrigin[];
  /** Contribution qui fixe la place (parent) ; `null` : région par défaut ou racine. */
  placedBy: CatalogOrigin | null;
  /** Contribution qui fixe le rang parmi ses voisins ; `null` : ordre d'arrivée. */
  orderedBy: CatalogOrigin | null;
}

export interface Catalog {
  entries: CatalogEntry[];
  /** Éléments déclarés qui attendent une région. */
  orphans: string[];
  /** Couches actives, de la plus faible à la plus forte. */
  layers: string[];
  counts: { regions: number; elements: number; groups: number; filtered: number; orphans: number };
}

/** Une région de groupe : l'id contient un segment `groupe.<nom>`. */
export const isGroupRegionId = (id: string): boolean => /(^|\.)groupe\.[^.]+/.test(id);

/** Nature d'une source d'après son nom (convention du moteur : `jsx:…` écrit en JSX, sinon une app ou un module). */
export function sourceKind(source: string): OriginKind {
  const scope = source.split(':')[0];
  if (scope === 'organization' || scope === 'dimension' || scope === 'user') return scope;
  if (scope === 'jsx' || scope === 'rails' || scope === 'test') return 'code';
  return 'app';
}

const fieldsOf = (node: RegionsNode): string[] => {
  const { responsive, ...general } = node as RegionsNode & { responsive?: Record<string, unknown> };
  return [...Object.keys(general), ...Object.keys(responsive ?? {}).map((screen) => `écran:${screen}`)];
};

/** Les sources de réglages, de la plus faible à la plus forte : propositions (rang, nom), puis couches de la portée. */
function sequence(state: RegionSystemState, order: readonly RegionLayerScope[]) {
  const proposals = Object.entries(state.proposals)
    .sort(([a, x], [b, y]) => x.rank - y.rank || a.localeCompare(b))
    .map(([source, { rank, document }]) => ({ source, kind: sourceKind(source), rank, document }));
  const layers = regionLayerKeys(state.context, order).map((key) => ({
    source: key,
    kind: sourceKind(key),
    rank: undefined as number | undefined,
    document: (state.draft?.key === key ? state.draft.layer : state.records[key]?.document) as
      RegionsDocument | undefined,
  }));
  return state.safeMode ? proposals : [...proposals, ...layers];
}

function originsOf(
  bucket: 'regions' | 'elements',
  id: string,
  steps: ReturnType<typeof sequence>,
  declaration: { source: string; region?: string; order?: number } | undefined,
): CatalogOrigin[] {
  const origins: CatalogOrigin[] = [];
  // Un élément est d'abord **déclaré** (région et rang proposés par son fournisseur) : la plus faible des contributions.
  if (declaration) {
    origins.push({
      source: declaration.source,
      kind: 'declaration',
      fields: ['region', ...(declaration.order !== undefined ? ['order'] : [])],
      parent: declaration.region ?? undefined,
      order: declaration.order,
    });
  }
  for (const step of steps) {
    const node = step.document?.[bucket]?.[id] as
      (RegionsNode & { parent?: string | null; order?: number }) | undefined;
    if (!node) continue;
    origins.push({
      source: step.source,
      kind: step.kind,
      rank: step.rank,
      fields: fieldsOf(node),
      ...('parent' in node ? { parent: node.parent ?? null } : {}),
      ...(typeof node.order === 'number' ? { order: node.order } : {}),
    });
  }
  return origins;
}

/** Construit le catalogue. `all` est l'arbre complet (masqués compris), `visible` celui que l'utilisateur voit. */
export function buildCatalog(
  state: RegionSystemState,
  all: ResolvedRegionTree,
  visible: ResolvedRegionTree,
  order: readonly RegionLayerScope[] = DEFAULT_REGION_LAYER_ORDER,
): Catalog {
  const steps = sequence(state, order);
  const declared = new Map<string, { source: string; region?: string; order?: number; label?: string }>();
  for (const [source, elements] of Object.entries(state.sources)) {
    for (const element of elements)
      declared.set(element.id, { source, region: element.region, order: element.order, label: element.label });
  }

  // L'index garde aussi les nœuds écartés : « visible » = atteignable depuis les racines de l'arbre affiché.
  const shown = new Set<string>();
  const mark = (node: RegionTreeNode) => {
    shown.add(`${node.kind}:${node.id}`);
    node.children.forEach(mark);
  };
  visible.roots.forEach(mark);

  const entries: CatalogEntry[] = [];
  const walk = (node: RegionTreeNode, path: string[]) => {
    const bucket = node.kind === 'region' ? 'regions' : 'elements';
    const declaration = node.kind === 'element' ? declared.get(node.id) : undefined;
    const origins = originsOf(bucket, node.id, steps, declaration);
    const placers = origins.filter((origin) => origin.parent !== undefined);
    const orderers = origins.filter((origin) => origin.order !== undefined);
    entries.push({
      kind: node.kind,
      id: node.id,
      name: node.settings.name ?? declaration?.label ?? node.id,
      parent: node.parent,
      path,
      depth: path.length,
      order: node.order,
      group: node.kind === 'region' && isGroupRegionId(node.id),
      hidden: node.hidden === true,
      filtered: !shown.has(`${node.kind}:${node.id}`),
      origins,
      placedBy: placers.at(-1) ?? null,
      orderedBy: orderers.at(-1) ?? null,
    });
    for (const child of node.children) walk(child, [...path, node.id]);
  };
  for (const root of all.roots) walk(root, []);

  const regions = entries.filter((entry) => entry.kind === 'region');
  return {
    entries,
    orphans: all.orphans,
    layers: regionLayerKeys(state.context, order),
    counts: {
      regions: regions.length,
      elements: entries.length - regions.length,
      groups: regions.filter((entry) => entry.group).length,
      filtered: entries.filter((entry) => entry.filtered).length,
      orphans: all.orphans.length,
    },
  };
}

/** Filtre sur l'id, le nom, la source ou la nature d'une contribution (insensible à la casse). */
export function filterCatalog(entries: readonly CatalogEntry[], query: string): CatalogEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...entries];
  return entries.filter((entry) =>
    [entry.id, entry.name, entry.parent ?? '', ...entry.origins.flatMap((origin) => [origin.source, origin.kind])]
      .join('\n')
      .toLowerCase()
      .includes(needle),
  );
}
