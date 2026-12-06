import { getGlobalStore } from '@egen-civitas/esm-framework';
import { isEqual } from 'lodash-es';
import { getSpacesSitesStore, type SpacesSitesState } from '../store/spaces-sites.store';
import { type DeploymentConfig } from './deployment';
import { ancestorsOf } from './registry';

// =============================================================================
//  STORE NEUTRE `egen-contribution-context`
//
//  La vue MINIMALE du contexte actif, lisible par n'importe quelle app sans dépendance de code
//  (`getGlobalStore('egen-contribution-context')`) et consommée par la fonction pure de visibilité du framework.
//  Le noyau de contexte en est l'UNIQUE écrivain (voir docs/architecture-espace-site/04, §3.4).
//
//  Le store `egen-spaces-sites` (existant) reste l'état complet (listes d'espaces et de sites) : le framework ne doit
//  pas connaître sa forme.
//
//  Phase 1 : seul l'état « éteint / niveaux actifs » est publié ; les valeurs actives (espace, site, ancêtres) et les
//  affectations arrivent aux phases 2 et 4. En phase 3, ce fichier importera le type et la constante depuis le
//  framework et supprimera sa copie locale.
// =============================================================================

export const CONTRIBUTION_CONTEXT_STORE = 'egen-contribution-context';

/** Affectation : axes qui REMPLACENT ceux déclarés par l'app pour une contribution donnée (phase 4). */
export interface ContributionOverride {
  spaces?: string[];
  sites?: string[];
  sitesScope?: 'self' | 'subtree';
}

export interface ContributionContext {
  /** Le système de contexte est-il actif ? (`EGEN_CTX_MODE` différent de `off`) */
  enabled: boolean;
  /** Niveaux actifs selon le mode : permet `meta.requires`. */
  levels: { spaces: boolean; sites: boolean };
  /** Valeur active par axe ; `null` = « aucun » (tout est visible sur cet axe). */
  active: { spaces: string | null; sites: string | null };
  /** Éléments par défaut : y sont rattachées les contributions non déclarées (docs 14 §4) ; `null` si le niveau est éteint. */
  defaults: { spaces: string | null; sites: string | null };
  /** Chaîne d'ancêtres du site actif, du plus proche au plus lointain, site actif inclus. */
  ancestors: { sites: string[] };
  /** Affectations actives : clé de contribution → axes qui remplacent ceux déclarés par l'app. */
  overrides: Record<string, ContributionOverride>;
  /** Version du contrat (évolutions compatibles). */
  version: 1;
}

/** L'état « système éteint » : les contributions s'affichent comme si le système n'existait pas. */
export const DISABLED_CONTEXT: ContributionContext = {
  enabled: false,
  levels: { spaces: false, sites: false },
  active: { spaces: null, sites: null },
  defaults: { spaces: null, sites: null },
  ancestors: { sites: [] },
  overrides: {},
  version: 1,
};

export const getContributionContextStore = () =>
  getGlobalStore<ContributionContext>(CONTRIBUTION_CONTEXT_STORE, DISABLED_CONTEXT);

/** L'état de contexte qui découle du seul déploiement (aucun espace ni site actif encore). */
export function contextFromDeployment(deployment: DeploymentConfig): ContributionContext {
  return {
    ...DISABLED_CONTEXT,
    enabled: deployment.mode !== 'off',
    levels: { ...deployment.levels },
  };
}

/** Les ancêtres du site actif, mémoïsés sur (registre, site actif) : le calcul n'est refait que si l'un des deux change. */
let ancestorsMemo: { sites: SpacesSitesState['sites']; siteId: string | null; chain: string[] } | null = null;
function memoizedAncestors(sites: SpacesSitesState['sites'], siteId: string | null): string[] {
  if (ancestorsMemo && ancestorsMemo.sites === sites && ancestorsMemo.siteId === siteId) return ancestorsMemo.chain;
  const chain = ancestorsOf(sites, siteId);
  ancestorsMemo = { sites, siteId, chain };
  return chain;
}

/**
 * Le contexte de contribution qui découle de l'état du store principal : niveaux actifs, Espace et Site ACTIFS, éléments
 * PAR DÉFAUT et chaîne d'ancêtres du site actif. Un niveau éteint n'a ni valeur active, ni défaut, ni ancêtre.
 * Les affectations (`overrides`) sont conservées telles quelles (elles viennent de la configuration, phase 4).
 */
export function deriveContributionContext(state: SpacesSitesState, previous: ContributionContext): ContributionContext {
  const { spaces: spacesOn, sites: sitesOn } = state.levels;
  return {
    enabled: state.enabled,
    levels: { spaces: spacesOn, sites: sitesOn },
    active: { spaces: spacesOn ? state.spaceId : null, sites: sitesOn ? state.siteId : null },
    defaults: { spaces: spacesOn ? state.defaultSpaceId : null, sites: sitesOn ? state.defaultSiteId : null },
    ancestors: { sites: sitesOn ? memoizedAncestors(state.sites, state.siteId) : [] },
    overrides: previous.overrides,
    version: 1,
  };
}

/**
 * Tient le store neutre À JOUR : à chaque changement du store principal (Espace actif, site actif, registre, défauts),
 * le contexte de contribution est recalculé et republié — seulement s'il a réellement changé (idempotent).
 * Retourne la fonction d'arrêt. Le noyau en est l'UNIQUE écrivain.
 */
export function startContextPublisher(): () => void {
  const source = getSpacesSitesStore();
  const sync = (state: SpacesSitesState) =>
    publishContributionContext(deriveContributionContext(state, getContributionContextStore().getState()));
  sync(source.getState());
  // L'état est relu dans l'écouteur (on n'en dépend pas de ses arguments : ils varient selon l'implémentation du store).
  return source.subscribe(() => sync(source.getState()));
}

/**
 * Publie le contexte. Idempotent : si rien n'a changé, le store n'est pas touché (aucun rendu inutile chez les lecteurs).
 * Retourne `true` quand le store a été modifié.
 */
export function publishContributionContext(next: ContributionContext): boolean {
  const store = getContributionContextStore();
  if (isEqual(store.getState(), next)) return false;
  store.setState(next);
  return true;
}
