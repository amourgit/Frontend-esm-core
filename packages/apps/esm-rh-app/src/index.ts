import { defineConfigSchema, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import rootComponent from './root.component';
import RailPanel from './rail-panel.component';
import { featureName, moduleName } from './constants';

// =============================================================================
//  ESM RH APP — Point d'entrée
//  Application « Ressources Humaines » : personnes, emplois, affectations,
//  mandats, supervision et dimensions. Rendue dans le contenu de la SPA
//  (route 'rh') sous la TopBar de @egen/esm-primary-navigation-app.
// =============================================================================

const options = {
  featureName,
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getSyncLifecycle(rootComponent, options);

// Extension de navigation (slot `topbar-nav-slot`) : ne rend rien. Seule sa
// `meta` (déclarée dans routes.json) est lue par la TopBar du niveau 2.
export const navEntry = getSyncLifecycle(() => null, { ...options, featureName: 'rh-nav-entry' });

// Option globale du rail gauche (slot `shell-rail-left-slot`, `meta.global`) :
// toujours visible ; ses sous-options se chargent dans la zone gauche.
export const railPanel = getSyncLifecycle(RailPanel, { ...options, featureName: 'rh-rail' });
