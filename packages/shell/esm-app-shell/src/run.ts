import { start } from 'single-spa';
import './routing-events.js';
import './events.js';
import { getCsrfHeaders } from '@egen-civitas/esm-api';
import { setupTheme } from '@egen-civitas/esm-theme';
import { type CalendarIdentifier } from '@internationalized/date';
import { type StyleguideConfigObject } from '@egen/ui-kit/internal';
import {
  finishRegisteringAllApps,
  fireEgenEvent,
  getConfig,
  registerDefaultCalendar,
  getPlatform,
  setupApiModule,
  setupHistory,
  setupImportMapOverrides,
  subscribePrecacheStaticDependencies,
} from '@egen-civitas/esm-framework/src/internal';
import { setAuthorizationProvider } from '@egen-civitas/esm-api';
import { setupI18n } from './locale.js';
import { firstRoutingEvent, waitForInitialInterface } from './initial-settle.js';
import { setupCoreConfig } from './core-config.js';
import { publishExternalApps } from './external-apps.js';
import { bindPlatformSession } from './native-session.js';
import { applyDevNoAuthBypass } from './boot/dev-auth.js';
import { registerCoreExtensions, setupApps, setupPlatform } from './boot/apps.js';
import { createConfigLoader } from './boot/configs.js';
import { runBootHooks } from './boot/hooks.js';
import { handleInitFailure } from './boot/fatal-error.js';
import { mountUiSurfaces, showLoadingSpinner } from './boot/ui-surfaces.js';
import {
  precacheGlobalStaticDependencies,
  registerOfflineHandlers,
  setupOffline,
  setupOfflineCssClasses,
} from './boot/offline.js';

// Orchestration du démarrage uniquement : chaque étape vit dans ./boot.

/**
 * Runs the shell by importing the translations and starting single SPA.
 */
async function runShell() {
  return setupI18n()
    .catch((err) => console.error(`Failed to initialize translations`, err))
    .then(async () => {
      const { preferredCalendar } = await getConfig<StyleguideConfigObject>('@egen-civitas/esm-styleguide');

      for (const entry of Object.entries(preferredCalendar)) {
        registerDefaultCalendar(entry[0], entry[1] as CalendarIdentifier);
      }
    })
    .then(() => start());
}

export function run(configUrls: Array<string>) {
  // Doit être appelé en tout premier — avant tout fetch réseau et toute
  // initialisation d'app — pour que le config override et la session fictive
  // soient en place avant que les modules ne les lisent.
  applyDevNoAuthBypass();

  // Natif : le fournisseur d'autorisation (jeton du Host) doit être posé AVANT tout appel réseau, car
  // `setupApiModule()` lance `refetchCurrentUser()` immédiatement. Inerte en Web. Voir native-session.ts.
  bindPlatformSession(getPlatform(), setAuthorizationProvider);

  setupImportMapOverrides();

  const offlineEnabled = window.offlineEnabled;
  const serviceWorkerEnabled = window.serviceWorkerEnabled;
  const closeLoading = showLoadingSpinner();
  // Écoute le premier routing-event single-spa (fin de la navigation initiale) : le listener
  // est posé ici, avant `start()`, pour ne rater aucun événement.
  const initialNavigation = firstRoutingEvent();
  const provideConfigs = createConfigLoader(configUrls);

  // ── Thème EGEN : le backend du Core (même origine) est la source ; localStorage en est le cache ───────────────
  // Le thème de la dernière visite est déjà posé par le script du <head> (première peinture) ; `setupTheme()` le reprend
  // de façon synchrone, interroge le backend (ETag, 304 si inchangé), applique et mémorise la réponse. Les applications ne
  // se montent qu'après `themeReady` (borné : cache présent ≈ 600 ms, première visite ≈ 3 s) ; ne lève jamais.
  // Cible native : la CSP impose `font-src 'self'` et l'artefact doit rester autonome — les polices du thème
  // (Google Fonts par défaut) ne sont pas chargées ; un `resolveHref` auto-hébergé reste possible via `runtime.fonts`.
  const themeReady = setupTheme({
    runtime: { fonts: getPlatform().environment === 'web' ? {} : false },
    // l'accusé d'application est une écriture : il porte l'en-tête anti-CSRF configuré, s'il y en a un
    writeHeaders: () => getCsrfHeaders('POST'),
  });

  return Promise.all([import('@egen/ui-kit/setup'), themeReady]).then(() => {
    mountUiSurfaces();
    subscribePrecacheStaticDependencies(precacheGlobalStaticDependencies);
    setupApiModule();
    setupHistory();
    registerCoreExtensions();
    setupCoreConfig();
    // Applications externes pour tout le Core : chargement en tâche de fond, le démarrage ne l'attend pas.
    void publishExternalApps(window.spaBase);

    const polyfillReady =
      typeof Intl !== 'undefined' && 'DurationFormat' in Intl
        ? Promise.resolve()
        : import(
            /* webpackChunkName: "intl-durationformat-polyfill" */
            '@formatjs/intl-durationformat/lib/polyfill'
          ).then(() => undefined);

    return (
      polyfillReady
        .then(setupPlatform)
        .then(setupApps)
        .then(() => Promise.resolve(finishRegisteringAllApps()))
        .then(offlineEnabled ? setupOfflineCssClasses : undefined)
        .then(offlineEnabled ? registerOfflineHandlers : undefined)
        .then(provideConfigs)
        // Avant le routage : la dimension de l'adresse doit être résolue et autorisée.
        .then(() => runBootHooks())
        .then(runShell)
        // Le splash ne se ferme que lorsque toute l'interface courante est réellement prête :
        // apps single-spa montées (premier routing-event) ET parcels d'extensions montés
        // (topbar, zones, menus…), sinon les contributions apparaîtraient en différé.
        .then(() => waitForInitialInterface(initialNavigation))
        .catch(handleInitFailure)
        .then(closeLoading)
        .then(offlineEnabled || serviceWorkerEnabled ? setupOffline : undefined)
        .then(() => {
          // intentionally not returned so that processing the "started" event doesn't block
          fireEgenEvent('started');
        })
    );
  });
}
