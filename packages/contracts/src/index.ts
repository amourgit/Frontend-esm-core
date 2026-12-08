/**
 * Contrats des stores partagés entre apps du Core.
 *
 * `getGlobalStore` fige l'état initial du PREMIER appelant : si deux apps redéclarent un store, l'ordre de chargement
 * décide de sa forme. Un store partagé est donc déclaré ici, une seule fois, et nulle part ailleurs.
 * Ce paquet ne contient aucune logique métier : les actions restent dans l'app propriétaire (seule à écrire).
 */
import { getGlobalStore } from '@egen-civitas/esm-framework';

// Espaces et sites — écrivain : esm-spaces-sites-app.

export const SPACES_SITES_STORE = 'egen-spaces-sites';

export interface Space {
  id: string;
  name: string;
  nameKey?: string;
  subtitle?: string;
}

export interface SiteNode {
  id: string;
  parentId?: string | null;
  name: string;
  nameKey?: string;
  shortName?: string;
  category?: string;
  description?: string;
  order?: number;
  spaces?: string[];
}

export interface SpacesSitesState {
  enabled: boolean;
  levels: { spaces: boolean; sites: boolean };
  version: 1;
  spaces: Space[];
  spaceId: string | null;
  defaultSpaceId: string | null;
  sites: SiteNode[];
  siteId: string | null;
  defaultSiteId: string | null;
}

export const INITIAL_SPACES_SITES_STATE: SpacesSitesState = {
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

export const getSpacesSitesStore = () =>
  getGlobalStore<SpacesSitesState>(SPACES_SITES_STORE, INITIAL_SPACES_SITES_STATE);

// Contexte du fil d'Ariane — écrivain : l'app de la page affichée ; lecteur : esm-navigation-app.

export const BREADCRUMB_CONTEXT_STORE = 'egen-breadcrumb-context';

export interface BreadcrumbContextCrumb {
  key: string;
  label: string;
  imageUrl?: string;
  copyText?: string;
  copyTitle?: string;
}

export interface BreadcrumbContextState {
  pathname: string | null;
  crumbs: BreadcrumbContextCrumb[];
  entryTitle?: string | null;
}

export const EMPTY_BREADCRUMB_CONTEXT: BreadcrumbContextState = { pathname: null, crumbs: [], entryTitle: null };

export const getBreadcrumbContextStore = () =>
  getGlobalStore<BreadcrumbContextState>(BREADCRUMB_CONTEXT_STORE, EMPTY_BREADCRUMB_CONTEXT);
