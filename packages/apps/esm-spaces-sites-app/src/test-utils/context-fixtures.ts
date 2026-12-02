/**
 * Fixtures NEUTRES du système de contexte (Espace / Site), partagées par tous les tests (docs/architecture-espace-site/09).
 *
 * Règle : aucun libellé d'organisation, aucun nom de personne, aucun identifiant copié d'une base réelle. Des
 * identifiants et des noms génériques (« Espace A », « Site 1 »…) pour que les tests ne dépendent d'aucune valeur
 * métier — les valeurs métier ne vivent que dans la configuration d'un déploiement, jamais dans le dépôt.
 */

export interface FixtureSpace {
  id: string;
  name: string;
  subtitle?: string;
  order?: number;
  enabled?: boolean;
}

export interface FixtureSite {
  id: string;
  parentId?: string | null;
  name: string;
  shortName?: string;
  category?: string;
  description?: string;
  order?: number;
  /** Espaces auxquels le site appartient (`['*']` ou absent = tous). */
  spaces?: string[];
  enabled?: boolean;
}

export interface FixtureConfig {
  schemaVersion: number;
  spaces: FixtureSpace[];
  defaultSpaceId: string;
  sites: { items: FixtureSite[]; route: string; listRoute: string };
  selectors: { showSpaces: boolean; showSites: boolean };
}

export const SPACE_A: FixtureSpace = { id: 'espace-a', name: 'Espace A', subtitle: 'Sous-titre A', order: 1 };
export const SPACE_B: FixtureSpace = { id: 'espace-b', name: 'Espace B', subtitle: 'Sous-titre B', order: 2 };

/** Arbre : site-1 ▸ site-1-1 ▸ site-1-1-1 ; site-2 (réservé à l'espace A) ; site-3 (racine, tous espaces). */
export const SITE_1: FixtureSite = { id: 'site-1', parentId: null, name: 'Site 1', shortName: 'S1', order: 1 };
export const SITE_1_1: FixtureSite = { id: 'site-1-1', parentId: 'site-1', name: 'Site 1.1', order: 1 };
export const SITE_1_1_1: FixtureSite = { id: 'site-1-1-1', parentId: 'site-1-1', name: 'Site 1.1.1', order: 1 };
export const SITE_2: FixtureSite = { id: 'site-2', parentId: null, name: 'Site 2', order: 2, spaces: ['espace-a'] };
export const SITE_3: FixtureSite = { id: 'site-3', parentId: null, name: 'Site 3', order: 3 };

export const ALL_SITES: FixtureSite[] = [SITE_1, SITE_1_1, SITE_1_1_1, SITE_2, SITE_3];

/** Gabarits de route neutres (le préfixe `${egenSpaBase}` est celui du schéma de configuration). */
export const SITE_ROUTE = '${egenSpaBase}/sites/{siteId}/applications';
export const SITE_LIST_ROUTE = '${egenSpaBase}/sites';

export function makeSite(partial: Partial<FixtureSite> & Pick<FixtureSite, 'id'>): FixtureSite {
  return { parentId: null, name: partial.id, order: 0, ...partial };
}

export function makeSpace(partial: Partial<FixtureSpace> & Pick<FixtureSpace, 'id'>): FixtureSpace {
  return { name: partial.id, ...partial };
}

/** Configuration complète de test : deux espaces, cinq sites. Chaque appel renvoie des objets NEUFS (jamais partagés). */
export function makeConfig(partial: Partial<FixtureConfig> = {}): FixtureConfig {
  return {
    schemaVersion: 1,
    spaces: [{ ...SPACE_A }, { ...SPACE_B }],
    defaultSpaceId: SPACE_A.id,
    sites: { items: ALL_SITES.map((site) => ({ ...site })), route: SITE_ROUTE, listRoute: SITE_LIST_ROUTE },
    selectors: { showSpaces: true, showSites: true },
    ...partial,
  };
}

/** Configuration vide : aucun espace, aucun site (le défaut du code). */
export function makeEmptyConfig(): FixtureConfig {
  return makeConfig({
    spaces: [],
    defaultSpaceId: '',
    sites: { items: [], route: SITE_ROUTE, listRoute: SITE_LIST_ROUTE },
  });
}
