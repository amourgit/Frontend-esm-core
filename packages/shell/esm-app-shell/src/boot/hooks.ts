import { importDynamic } from '@egen-civitas/esm-framework/src/internal';

/**
 * Apps à initialiser AVANT le routage : `routes.json` déclare `"boot": "nomDUnExport"`. L'export est attendu ; tant que
 * sa promesse reste en attente, aucune page n'est montée (ex. adresse de dimension refusée ou en redirection).
 * Un échec arrête le démarrage (écran d'erreur) : on ne continue jamais sans le contrôle demandé.
 */
export async function runBootHooks(modules = window.installedModules) {
  for (const [moduleName, routes] of modules) {
    const hook = (routes as { boot?: unknown } | null)?.boot;
    if (typeof hook !== 'string') continue;
    const app = await importDynamic<Record<string, () => unknown>>(moduleName);
    await app[hook]();
  }
}
