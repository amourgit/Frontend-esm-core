import { defineConfigSchema, getConfig } from '@egen-civitas/esm-framework';
import { configSchema } from '../config-schema';
import { initializeSpaces } from '../store/spaces-sites.store';
import { contextFromDeployment, publishContributionContext } from './contribution-context';
import { readDeployment } from './deployment';

/**
 * Démarrage du système de contexte (appelé par `startupApp`).
 *
 * L'interrupteur maître est consulté EN PREMIER : système éteint (`EGEN_CTX_MODE=off`, le défaut), on publie seulement
 * l'état « éteint » dans le store neutre — pour que les lecteurs sachent qu'aucun filtrage n'est à faire — puis on
 * s'arrête : ni schéma de configuration défini, ni configuration lue, ni abonnement. Zéro surcoût.
 */
export function startContextSystem(moduleName: string): void {
  const deployment = readDeployment();
  publishContributionContext(contextFromDeployment(deployment));
  if (deployment.mode === 'off') return;

  defineConfigSchema(moduleName, configSchema);
  // L'Espace actif est connu dès le chargement de l'app, avant même que la TopBar monte les sélecteurs : la navigation
  // n'a pas à attendre pour filtrer ses entrées.
  getConfig(moduleName)
    .then((config) => initializeSpaces(config?.spaces ?? [], config?.defaultSpaceId || deployment.defaultSpaceId))
    .catch((error) => console.warn('[spaces-sites] configuration indisponible au démarrage :', error));
}
