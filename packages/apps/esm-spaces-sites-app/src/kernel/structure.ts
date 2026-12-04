import { systemLayer } from './defaults';
import { type DeploymentConfig } from './deployment';
import { type Issue } from './issues';
import { normalizeLayer, withDefaults, type ContextConfig, type ContextLayer } from './model';
import { layersFromSources, mergeLayers, type StructureSources } from './sources';
import { validateRuntimeConfig, type ValidationOptions } from './validate';

/**
 * UN SEUL chemin pour obtenir la structure du contexte (Espaces, Sites, défauts), utilisé par le démarrage, par les
 * sélecteurs et par le registre de sites :
 *
 *   couches (système < gabarit < config < persistée < administration)  →  fusion  →  défauts  →  validation (invariants)
 *
 * Les entités par défaut du système (`defaults.ts`) sont toujours la couche la plus basse : un déploiement sans aucune
 * configuration a donc son Espace par défaut (mode `spaces`) et son Site par défaut (mode `full`). En mode `off`, la
 * structure est vide : le système n'existe pas.
 */
export function resolveStructure(
  sources: Omit<StructureSources, 'system'> & { configRaw?: unknown },
  deployment: Pick<DeploymentConfig, 'levels' | 'defaultSpaceId' | 'defaultSpaceName' | 'defaultSiteName'>,
  options: Pick<ValidationOptions, 'externalSiteIds'> = {},
): { config: ContextConfig; issues: Issue[] } {
  const { configRaw, ...layers } = sources;
  const shapeIssues: Issue[] = [];
  let config: ContextLayer | null | undefined = layers.config;
  if (configRaw !== undefined) {
    const normalized = normalizeLayer(configRaw);
    shapeIssues.push(...normalized.issues);
    config = normalized.layer;
  }
  const merged = mergeLayers(layersFromSources({ ...layers, config, system: systemLayer(deployment) }));
  const { config: validated, issues } = validateRuntimeConfig(withDefaults(merged), {
    levels: deployment.levels,
    externalSiteIds: options.externalSiteIds,
    defaultNames: { space: deployment.defaultSpaceName, site: deployment.defaultSiteName },
  });
  return { config: validated, issues: [...shapeIssues, ...issues] };
}
