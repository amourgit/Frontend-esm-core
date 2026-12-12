import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import { startDimensions } from './runtime';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export const moduleName = '@egen/esm-dimensions-app';

const options = { featureName: 'dimensions', moduleName };

let defined = false;
function define() {
  if (!defined) defineConfigSchema(moduleName, configSchema);
  defined = true;
}

let booted: Promise<void> | undefined;

/** Déclaré par `routes.json` (`boot`) : le shell l'attend avant de monter la moindre page. Idempotent. */
export function bootDimensions() {
  define();
  return (booted ??= startDimensions(moduleName));
}

export function startupApp() {
  void bootDimensions();
}

export const topbarSelectors = getAsyncLifecycle(() => import('./topbar-selectors.component'), options);
export const menuSelectors = getAsyncLifecycle(() => import('./menu-selectors.component'), options);

// Page d'administration (`/dimensions`) et son entrée de menu, qui ne rend rien : seule sa `meta` est lue.
export const root = getAsyncLifecycle(() => import('./root.component'), options);
export const navEntry = getSyncLifecycle(() => null, { ...options, featureName: 'dimensions-nav-entry' });
