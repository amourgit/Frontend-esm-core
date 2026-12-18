import { defineConfigSchema, getAsyncLifecycle, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import DividerComponent from './launcher/divider.component';
import LauncherComponent from './launcher/launcher.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

const moduleName = '@egen/esm-launcher-app';

const options = {
  featureName: 'launcher',
  moduleName,
};

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

// Lanceur et séparateur : extensions posées dans l'arbre de régions (`region-slot`) (masquée tant qu'on ne la place pas à l'écran).
// Le contenu du panneau vient du slot `app-menu-slot`, alimenté par les apps.
export const launcher = getSyncLifecycle(LauncherComponent, options);
export const divider = getSyncLifecycle(DividerComponent, options);

// Page « Toutes les applications » (route `apps`) : chargée à la demande (rendu 3D).
export const applications = getAsyncLifecycle(() => import('./applications/applications.component'), {
  ...options,
  featureName: 'launcher-applications',
});
