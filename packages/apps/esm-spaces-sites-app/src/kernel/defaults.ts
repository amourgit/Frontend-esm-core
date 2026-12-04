import { type DeploymentConfig } from './deployment';
import { WILDCARD, type ContextLayer } from './model';

// =============================================================================
//  ENTITÉS PAR DÉFAUT DU SYSTÈME (docs/architecture-espace-site/14)
//
//  Au déploiement, RIEN n'est configuré : aucune structure propre à une organisation n'existe, ni dans le code ni dans
//  les fichiers du dépôt. Le système fournit seulement deux entités TECHNIQUES, rattachées à toutes les apps tant que
//  l'organisation n'a rien décidé d'autre :
//
//    - l'Espace par défaut (dès que le système de contexte est actif) ;
//    - le Site par défaut   (en mode `full` uniquement).
//
//  Leurs NOMS viennent du déploiement (`EGEN_CTX_DEFAULT_SPACE_NAME`, `EGEN_CTX_DEFAULT_SITE_NAME`, définis dans le .env du
//  Core) : obligatoires dès que le système est actif — sans eux le serveur refuse de démarrer. Le code ne porte donc AUCUN
//  libellé. Ces entités sont de vraies entrées du registre (couche `system`, la plus basse) : on les renomme, les
//  réordonne, les désactive comme les autres, et le « défaut » est un POINTEUR qu'on déplace à chaud.
// =============================================================================

/** Identifiant technique (non métier) de l'Espace par défaut. */
export const DEFAULT_SPACE_ID = 'default';
/** Identifiant technique (non métier) du Site par défaut. */
export const DEFAULT_SITE_ID = 'default';

/** L'Espace par défaut du système, tel qu'il est matérialisé dans la couche `system`. */
export const systemDefaultSpace = (name: string) => ({
  id: DEFAULT_SPACE_ID,
  name,
  order: 0,
  enabled: true,
});

/** Le Site par défaut du système : à la racine, disponible dans tous les Espaces. */
export const systemDefaultSite = (name: string) => ({
  id: DEFAULT_SITE_ID,
  parentId: null,
  spaces: [WILDCARD],
  name,
  order: 0,
  enabled: true,
});

type SystemLayerInput = Pick<DeploymentConfig, 'levels' | 'defaultSpaceId' | 'defaultSpaceName' | 'defaultSiteName'>;

/**
 * La couche `system` pour un déploiement donné.
 *  - mode `off`    : aucune structure (le système n'existe pas) ;
 *  - mode `spaces` : l'Espace par défaut ;
 *  - mode `full`   : l'Espace par défaut et le Site par défaut.
 * `EGEN_CTX_DEFAULT_SPACE` (déploiement) peut désigner un autre Espace par défaut — un Espace défini dans la
 * configuration ; s'il n'existe pas, la validation retombe sur un Espace activé (jamais d'erreur bloquante).
 */
export function systemLayer(deployment: SystemLayerInput): ContextLayer {
  if (!deployment.levels.spaces) return {};
  const layer: ContextLayer = {
    spaces: [systemDefaultSpace(deployment.defaultSpaceName)],
    defaultSpaceId: deployment.defaultSpaceId || DEFAULT_SPACE_ID,
  };
  if (deployment.levels.sites) {
    layer.sites = { items: [systemDefaultSite(deployment.defaultSiteName)] };
    layer.defaultSiteId = DEFAULT_SITE_ID;
  }
  return layer;
}
