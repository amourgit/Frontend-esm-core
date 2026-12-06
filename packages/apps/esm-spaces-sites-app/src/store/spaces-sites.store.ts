import { getGlobalStore, useStore } from '@egen-civitas/esm-framework';
import { isEqual } from 'lodash-es';

// =============================================================================
//  CONTEXTE ACTIF : ESPACE + SITE
//
//  Un store global du framework (`egen-spaces-sites`) : n'importe quelle app peut le lire SANS dépendance de code
//  (`getGlobalStore('egen-spaces-sites')`), comme la TopBar le fait pour sa navigation et son fil d'Ariane. Seule cette
//  app l'écrit.
//
//    spaces   : les Espaces disponibles (config du déploiement)
//    spaceId  : l'Espace actif
//    sites    : le registre des sites, À PLAT (chaque site référence son parent par `parentId` : profondeur illimitée)
//    siteId   : le site actif (n'importe quel niveau de l'arbre), ou `null` = « tous les sites »
// =============================================================================

export const SPACES_SITES_STORE = 'egen-spaces-sites';

export interface Space {
  id: string;
  name: string;
  /** Clé de traduction du nom (prime sur `name` quand elle est renseignée : voir `useEntityLabel`). */
  nameKey?: string;
  subtitle?: string;
}

export interface SiteNode {
  id: string;
  /** Parent dans l'arbre ; absent, `null` ou vide : site racine. */
  parentId?: string | null;
  name: string;
  /** Clé de traduction du nom (prime sur `name` quand elle est renseignée). */
  nameKey?: string;
  shortName?: string;
  category?: string;
  description?: string;
  /** Ordre parmi les sites du même parent (défaut 0) ; à égalité : par nom. */
  order?: number;
  /** Espaces auxquels le site appartient ; absent, vide ou `['*']` : tous. Les enfants héritent de leur parent. */
  spaces?: string[];
}

export interface SpacesSitesState {
  /** Le système de contexte est-il actif ? (`EGEN_CTX_MODE` différent de `off`) : éteint, rien n'est publié dans ce store. */
  enabled: boolean;
  /** Niveaux actifs selon le mode : `sites` n'est vrai qu'en mode `full`. */
  levels: { spaces: boolean; sites: boolean };
  /** Version du contrat de ce store (évolutions compatibles). */
  version: 1;
  spaces: Space[];
  spaceId: string | null;
  /** Espace par défaut : y sont rattachées les contributions non déclarées (docs 14). */
  defaultSpaceId: string | null;
  sites: SiteNode[];
  siteId: string | null;
  /** Site par défaut (mode `full`) : il est actif tant qu'aucun autre site n'est choisi. */
  defaultSiteId: string | null;
}

const INITIAL_STATE: SpacesSitesState = {
  enabled: false,
  levels: { spaces: false, sites: false },
  version: 1,
  spaces: [],
  spaceId: null,
  defaultSpaceId: null,
  sites: [],
  siteId: null,
  defaultSiteId: null,
};

export const getSpacesSitesStore = () => getGlobalStore<SpacesSitesState>(SPACES_SITES_STORE, INITIAL_STATE);

export function useSpacesSites(): SpacesSitesState {
  return useStore(getSpacesSitesStore());
}

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

export function isValidSpace(value: unknown): value is Space {
  const space = value as Space;
  return !!space && isNonEmptyString(space.id) && isNonEmptyString(space.name);
}

/**
 * Déclare les Espaces et choisit l'Espace actif : celui déjà actif s'il existe encore, sinon `defaultSpaceId`, sinon le
 * premier. Idempotent : sans changement, le store n'est pas touché (aucun rendu inutile).
 */
export function initializeSpaces(spaces: unknown[], defaultSpaceId?: string): void {
  const store = getSpacesSitesStore();
  const seen = new Set<string>();
  const valid = spaces.filter(isValidSpace).filter((space) => !seen.has(space.id) && !!seen.add(space.id));
  const { spaceId } = store.getState();
  const defaultId = valid.find((s) => s.id === defaultSpaceId)?.id ?? valid[0]?.id ?? null;
  const next = valid.find((s) => s.id === spaceId)?.id ?? defaultId;

  const state = store.getState();
  if (isEqual(state.spaces, valid) && state.spaceId === next && state.defaultSpaceId === defaultId) return;
  store.setState({ spaces: valid, spaceId: next, defaultSpaceId: defaultId });
}

/** Change d'Espace. Un identifiant inconnu ou déjà actif est ignoré. */
export function setActiveSpace(id: string): void {
  const store = getSpacesSitesStore();
  const { spaces, spaceId } = store.getState();
  if (id === spaceId || !spaces.some((s) => s.id === id)) return;
  store.setState({ spaceId: id });
}

/**
 * Publie le registre des sites. Le site actif est conservé tant qu'il existe ; sinon on retombe sur le Site par défaut
 * (`defaultSiteId`, s'il existe dans le registre) — en mode `full` un site est toujours actif —, sinon `null`.
 */
export function setSites(sites: SiteNode[], defaultSiteId?: string | null): void {
  const store = getSpacesSitesStore();
  const state = store.getState();
  const defaultId =
    defaultSiteId !== undefined
      ? sites.some((s) => s.id === defaultSiteId)
        ? defaultSiteId
        : null
      : state.defaultSiteId;
  const keep = state.siteId && sites.some((s) => s.id === state.siteId) ? state.siteId : null;
  const siteId = keep ?? defaultId;
  if (isEqual(state.sites, sites) && state.siteId === siteId && state.defaultSiteId === defaultId) return;
  store.setState({ sites, siteId, defaultSiteId: defaultId });
}

/** Change de site actif (n'importe quel niveau) ; `null` = tous les sites. Un site inconnu est ignoré. */
export function setActiveSite(id: string | null): void {
  const store = getSpacesSitesStore();
  const { sites, siteId } = store.getState();
  if (id === siteId || (id !== null && !sites.some((s) => s.id === id))) return;
  store.setState({ siteId: id });
}

/** Remet le store à zéro (tests). */
export function resetSpacesSitesStore(): void {
  getSpacesSitesStore().setState(INITIAL_STATE);
}

/** Publie le mode du système de contexte (niveaux actifs). Idempotent. */
export function setContextLevels(levels: { spaces: boolean; sites: boolean }): void {
  const store = getSpacesSitesStore();
  const state = store.getState();
  const next = { spaces: levels.spaces, sites: levels.sites };
  const enabled = next.spaces;
  if (state.enabled === enabled && isEqual(state.levels, next)) return;
  store.setState({ enabled, levels: next });
}

/**
 * Remplace la liste des Espaces (ex. après une modification d'administration). L'Espace actif est conservé tant qu'il
 * existe encore ; l'Espace par défaut courant aussi, sauf si `defaultSpaceId` en désigne un autre.
 */
export function setSpaces(spaces: Space[], defaultSpaceId?: string | null): void {
  const state = getSpacesSitesStore().getState();
  initializeSpaces(spaces, defaultSpaceId === undefined ? state.defaultSpaceId : defaultSpaceId);
}
