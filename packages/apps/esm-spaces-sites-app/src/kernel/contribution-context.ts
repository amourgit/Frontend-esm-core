import { getGlobalStore } from '@egen-civitas/esm-framework';
import { isEqual } from 'lodash-es';
import { type DeploymentConfig } from './deployment';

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

/** Le même contexte, avec les éléments par défaut de la structure résolue (un niveau éteint n'a pas de défaut). */
export function withDefaultsFrom(
  context: ContributionContext,
  structure: { defaultSpaceId: string; defaultSiteId: string },
): ContributionContext {
  return {
    ...context,
    defaults: {
      spaces: context.levels.spaces ? structure.defaultSpaceId || null : null,
      sites: context.levels.sites ? structure.defaultSiteId || null : null,
    },
  };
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
