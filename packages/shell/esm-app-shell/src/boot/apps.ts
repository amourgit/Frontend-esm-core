import {
  type ExtensionDefinition,
  getCurrentPageMap,
  getCurrentRouteMap,
  invertAliases,
  registerApp,
  registerPlatformCapabilities,
  setupRouteMapOverrides,
  tryRegisterExtension,
} from '@egen-civitas/esm-framework/src/internal';
import { appName, getCoreExtensions } from '../ui/index.js';
import { HostIncompatibleError, isHostIncompatible } from '../host-incompatible.js';

/** Capacités de plateforme, enregistrement des apps et des extensions du shell. */

/**
 * Rend les capacités de plateforme consultables AVANT l'enregistrement des apps (filtrage `requiredCapabilities`).
 * Un Host manquant ou incompatible ne bloque pas le démarrage ici (l'écran d'incompatibilité relève de C5) :
 * aucune capacité n'est alors supposée, donc les apps qui en exigent sont simplement écartées.
 */
export function setupPlatform() {
  return registerPlatformCapabilities().catch((error) => {
    console.error('[egen] Les capacités de plateforme ne sont pas disponibles :', error);
    // Host natif manquant ou incompatible : on n'enregistre AUCUNE app, le démarrage s'arrête sur un écran bloquant.
    if (isHostIncompatible(error)) {
      throw error instanceof HostIncompatibleError ? error : new HostIncompatibleError(error.message);
    }
  });
}

export async function setupApps() {
  await setupRouteMapOverrides();
  const routes = await getCurrentRouteMap();

  // Alias de l'import map (alias -> nom du paquet) : une app est enregistrée dans le système de configuration sous son
  // nom de paquet ET sous ses alias (son espace de noms de traduction/configuration). Une table illisible ne doit pas
  // empêcher le démarrage : les apps sont alors enregistrées sous leur seul nom de paquet, comme avant.
  let aliasesByApp = new Map<string, Array<string>>();
  try {
    aliasesByApp = invertAliases((await getCurrentPageMap()).aliases);
  } catch (error) {
    console.warn("[egen] Table d'alias de l'import map illisible, alias ignorés :", error);
  }

  const modules: typeof window.installedModules = [];
  for (const [module, appRoutes] of Object.entries(routes)) {
    modules.push([module, appRoutes]);
    registerApp(module, appRoutes, aliasesByApp.get(module));
  }

  Object.defineProperty(window, 'installedModules', {
    value: modules,
    writable: false,
    configurable: false,
  });
}

/**
 * Registers the extensions coming from the app shell itself.
 */
export function registerCoreExtensions() {
  const extensions = getCoreExtensions();
  for (const extension of extensions) {
    // FIXME This "core extensions" concept should likely be retired
    tryRegisterExtension(appName, extension as unknown as ExtensionDefinition);
  }
}
