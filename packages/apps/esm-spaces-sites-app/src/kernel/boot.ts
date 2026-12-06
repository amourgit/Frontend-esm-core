import { defineConfigSchema, getConfig } from '@egen-civitas/esm-framework';
import { configSchema } from '../config-schema';
import { initializeSpaces, setContextLevels } from '../store/spaces-sites.store';
import { contextFromDeployment, publishContributionContext, startContextPublisher } from './contribution-context';
import { assertDeploymentValid, readDeployment } from './deployment';
import { setIssues } from './diagnostics';
import { applyInitialSpace, startSpaceSync } from './space-sync';
import { toStoreSpaces } from './store-mappers';
import { resolveStructure } from './structure';

/**
 * Démarrage du système de contexte (appelé par `startupApp`).
 *
 * L'interrupteur maître est consulté EN PREMIER : système éteint (`EGEN_CTX_MODE=off`, le défaut), on publie seulement
 * l'état « éteint » dans le store neutre — pour que les lecteurs sachent qu'aucun filtrage n'est à faire — puis on
 * s'arrête : ni schéma de configuration défini, ni configuration lue, ni abonnement. Zéro surcoût.
 *
 * Système actif : la structure est résolue par `resolveStructure` (système < gabarit < configuration < …), donc l'Espace
 * par défaut existe TOUJOURS, même sans aucune configuration (docs/architecture-espace-site/14).
 */
export function startContextSystem(moduleName: string): void {
  const deployment = readDeployment();
  publishContributionContext(contextFromDeployment(deployment));
  setContextLevels(deployment.levels);
  if (deployment.mode === 'off') return;

  // Activé sans ses noms par défaut (ou nom invalide) : on REFUSE de démarrer, avec la liste exacte des variables en cause.
  // (Le serveur a déjà refusé en amont ; ceci protège un déploiement lancé par un autre chemin.)
  assertDeploymentValid(deployment);

  defineConfigSchema(moduleName, configSchema);
  // Le store neutre suit le store principal (Espace/Site actifs, défauts, ancêtres) : lecteurs sans dépendance de code.
  startContextPublisher();

  // Dès le chargement de l'app, avant même que la TopBar monte les sélecteurs : la navigation n'a pas à attendre
  // pour savoir dans quel Espace elle se trouve et quel est l'Espace par défaut.
  let syncStarted = false;
  const apply = (raw: unknown) => {
    const { config: structure, issues } = resolveStructure({ configRaw: raw }, deployment);
    setIssues('config', issues);
    initializeSpaces(toStoreSpaces(structure.spaces), structure.defaultSpaceId);
    // L'Espace actif : URL > courant > mémoire > défaut ; reflété dans l'URL et la mémoire (jamais « aucun »).
    applyInitialSpace(deployment);
    // La synchronisation ne démarre QU'APRÈS la résolution initiale : sinon la pose de l'Espace par défaut dans le store
    // écraserait l'Espace désigné par l'URL avant même qu'on la lise.
    syncStarted ||= (startSpaceSync(deployment), true);
  };

  // La configuration est lue une fois ; si elle est illisible, la structure du système suffit (l'Espace par défaut existe
  // quand même). On n'active PAS l'Espace par défaut avant d'avoir lu la configuration : celle-ci peut en désigner un autre.
  getConfig(moduleName)
    .then(apply)
    .catch((error) => {
      console.warn('[spaces-sites] configuration indisponible au démarrage :', error);
      apply(undefined);
    });
}
