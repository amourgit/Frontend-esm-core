import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import { startDimensions } from './runtime';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export const moduleName = '@egen/esm-dimensions-app';

const options = { featureName: 'dimensions', moduleName };

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
  void startDimensions(moduleName);
}

export const topbarSelectors = getAsyncLifecycle(() => import('./topbar-selectors.component'), options);
export const menuSelectors = getAsyncLifecycle(() => import('./menu-selectors.component'), options);

// Page d'administration (`/dimensions`) et son entrée de menu, qui ne rend rien : seule sa `meta` est lue.
export const root = getAsyncLifecycle(() => import('./root.component'), options);
export const navEntry = getSyncLifecycle(() => null, { ...options, featureName: 'dimensions-nav-entry' });
