import {
  CURRENT_SCHEMA_VERSION,
  type AssignmentItem,
  type ContextLayer,
  type Origin,
  type SiteItem,
  type SpaceItem,
} from './model';

// =============================================================================
//  FUSION DES COUCHES DE CONFIGURATION DE STRUCTURE (catégorie B) — fonctions PURES
//
//  De la plus basse à la plus haute (docs/architecture-espace-site/06 §2) :
//
//    système  <  gabarit (preset)  <  configuration runtime (config)  <  couche persistée (persisted)  <  administration (admin)
//
//  La couche SYSTÈME porte l'Espace par défaut et le Site par défaut (`defaults.ts`, règle `14`) : c'est la seule
//  « structure » que le code fournit, et toute couche supérieure peut la renommer, la remplacer ou changer le défaut.
//
//  (Les sites déclarés par les apps ne passent pas ici : ils s'ajoutent au registre, la configuration gagnant à
//  identifiant égal.)  Une couche est PARTIELLE : un champ absent veut dire « pas d'avis ». Le résultat est lui aussi
//  une couche (partielle) : les défauts s'appliquent ensuite, par `withDefaults`.
//
//  Règles :
//   - listes (`spaces`, `sites.items`, `assignments`) : fusion PAR CLÉ (`id` / `contribution`) ; un élément d'une couche
//     plus haute REMPLACE l'élément de même clé EN ENTIER (décision D25), garde sa place d'origine ; les nouveaux
//     s'ajoutent à la fin. On « retire » un élément hérité en le réécrivant avec `enabled: false` — jamais par
//     disparition silencieuse, sinon la couche basse le ferait revenir.
//   - scalaires : la couche la plus haute DÉFINIE gagne. Pour `defaultSpaceId` et `administration.spaceId`, la chaîne
//     vide vaut « non défini » (c'est le défaut du schéma). Pour `sites.route` / `listRoute`, la chaîne vide est une
//     valeur à part entière (« pas de navigation »).
//   - chaque élément fusionné porte l'`origin` de la couche qui l'a défini en dernier.
// =============================================================================

export interface SourceLayer {
  origin: Origin;
  layer: ContextLayer;
}

/** Les quatre sources de structure, de la plus basse à la plus haute. Toutes facultatives. */
export interface StructureSources {
  /** Entités par défaut du système (`defaults.ts`) : la couche la plus basse. */
  system?: ContextLayer | null;
  preset?: ContextLayer | null;
  config?: ContextLayer | null;
  persisted?: ContextLayer | null;
  admin?: ContextLayer | null;
}

/** Impose l'ordre des couches et ignore celles qui sont absentes. */
export function layersFromSources(sources: StructureSources): SourceLayer[] {
  const ordered: Array<[Origin, ContextLayer | null | undefined]> = [
    ['system', sources.system],
    ['preset', sources.preset],
    ['config', sources.config],
    ['persisted', sources.persisted],
    ['admin', sources.admin],
  ];
  return ordered.flatMap(([origin, layer]) => (layer ? [{ origin, layer }] : []));
}

/** Fusion par clé : l'élément d'une couche haute remplace celui de même clé (même position), les nouveaux s'ajoutent. */
function mergeByKey<T extends { origin?: Origin }>(
  base: T[] | undefined,
  incoming: T[] | undefined,
  keyOf: (item: T) => string,
  origin: Origin,
): T[] | undefined {
  if (!base && !incoming) return undefined;
  const result = (base ?? []).map((item) => ({ ...item }));
  const position = new Map(result.map((item, index) => [keyOf(item), index]));
  for (const item of incoming ?? []) {
    const stamped = { ...item, origin };
    const existing = position.get(keyOf(item));
    if (existing === undefined) {
      position.set(keyOf(item), result.length);
      result.push(stamped);
    } else {
      result[existing] = stamped;
    }
  }
  return result;
}

/** Copie d'un élément avec ses tableaux (aucune référence partagée avec l'entrée). */
function cloneSpace(item: SpaceItem): SpaceItem {
  return { ...item, ...(item.privileges ? { privileges: [...item.privileges] } : {}) };
}
function cloneSite(item: SiteItem): SiteItem {
  return { ...item, ...(item.spaces ? { spaces: [...item.spaces] } : {}) };
}
function cloneAssignment(item: AssignmentItem): AssignmentItem {
  return {
    ...item,
    ...(item.spaces ? { spaces: [...item.spaces] } : {}),
    ...(item.sites ? { sites: [...item.sites] } : {}),
  };
}

const nonEmpty = (value: string | undefined): string | undefined => (value ? value : undefined);

/**
 * Fusionne les couches, de la plus basse (première) à la plus haute (dernière). Ne mute jamais ses entrées.
 * Le résultat est une couche partielle (voir `withDefaults` pour la configuration complète).
 */
export function mergeLayers(layers: SourceLayer[]): ContextLayer {
  let spaces: SpaceItem[] | undefined;
  let sites: SiteItem[] | undefined;
  let assignments: AssignmentItem[] | undefined;
  let defaultSpaceId: string | undefined;
  let defaultSiteId: string | undefined;
  let route: string | undefined;
  let listRoute: string | undefined;
  let showSpaces: boolean | undefined;
  let showSites: boolean | undefined;
  let administrationSpaceId: string | undefined;
  let extra: Record<string, unknown> | undefined;

  for (const { origin, layer } of layers) {
    spaces = mergeByKey(spaces, layer.spaces?.map(cloneSpace), (item) => item.id, origin);
    sites = mergeByKey(sites, layer.sites?.items?.map(cloneSite), (item) => item.id, origin);
    assignments = mergeByKey(assignments, layer.assignments?.map(cloneAssignment), (item) => item.contribution, origin);

    defaultSpaceId = nonEmpty(layer.defaultSpaceId) ?? defaultSpaceId;
    defaultSiteId = nonEmpty(layer.defaultSiteId) ?? defaultSiteId;
    route = layer.sites?.route ?? route;
    listRoute = layer.sites?.listRoute ?? listRoute;
    showSpaces = layer.selectors?.showSpaces ?? showSpaces;
    showSites = layer.selectors?.showSites ?? showSites;
    administrationSpaceId = nonEmpty(layer.administration?.spaceId) ?? administrationSpaceId;
    if (layer.extra) extra = { ...extra, ...layer.extra };
  }

  const merged: ContextLayer = { schemaVersion: CURRENT_SCHEMA_VERSION };
  if (spaces) merged.spaces = spaces;
  if (defaultSpaceId !== undefined) merged.defaultSpaceId = defaultSpaceId;
  if (defaultSiteId !== undefined) merged.defaultSiteId = defaultSiteId;
  if (sites || route !== undefined || listRoute !== undefined) {
    merged.sites = {
      ...(sites ? { items: sites } : {}),
      ...(route !== undefined ? { route } : {}),
      ...(listRoute !== undefined ? { listRoute } : {}),
    };
  }
  if (showSpaces !== undefined || showSites !== undefined) {
    merged.selectors = {
      ...(showSpaces !== undefined ? { showSpaces } : {}),
      ...(showSites !== undefined ? { showSites } : {}),
    };
  }
  if (administrationSpaceId !== undefined) merged.administration = { spaceId: administrationSpaceId };
  if (assignments) merged.assignments = assignments;
  if (extra) merged.extra = extra;
  return merged;
}
