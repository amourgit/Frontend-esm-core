import { getConfig, registerComposition } from '@egen-civitas/esm-framework';
import { adoptTopBarRoots, setRegionsRootOptions } from '@egen/ui-kit/internal';
import { type ConfigSchema } from '../config-schema';
import { moduleName } from '../constants';

/** Nom de la composition du déploiement. Rang 10 : le déploiement surcharge ce que les apps proposent ; l'UI surcharge tout. */
export const DEPLOYMENT_SOURCE = 'deployment:topbar';
export const DEPLOYMENT_RANK = 10;

/**
 * Pose la configuration de la barre dans l'arbre global : disposition de départ du déploiement (`topbar.principal`
 * se range sous `page.haut`, les niveaux `topbar.*` sous `topbar.principal`), raccourci de tri et règles de dates des
 * annonces. Retourne l'annulation.
 */
export function applyTopBarConfig(config: ConfigSchema['topbar']): () => void {
  setRegionsRootOptions({ sortChord: config.sortShortcut, announcements: config.announcements });
  return registerComposition(DEPLOYMENT_SOURCE, adoptTopBarRoots(config.layout), DEPLOYMENT_RANK);
}

/** Lit la configuration du module (chargée de façon asynchrone) puis l'applique. */
export async function loadTopBarConfig(): Promise<void> {
  const config = await getConfig<ConfigSchema>(moduleName);
  applyTopBarConfig(config.topbar);
}
