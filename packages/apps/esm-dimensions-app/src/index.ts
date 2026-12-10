import { defineConfigSchema, getAsyncLifecycle } from '@egen-civitas/esm-framework';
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
