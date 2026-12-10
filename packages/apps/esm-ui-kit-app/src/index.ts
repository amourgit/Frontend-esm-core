import { defineConfigSchema, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import rootComponent from './root.component';
import RailPanel from './ui-kit/kit/rail-panel.component';

// =============================================================================
//  ESM UI KIT APP — Point d'entrée
//  Vitrine des composants réutilisables (route 'ui-kit'), ex 'home/showcase' de
//  esm-home-app : primitives @egen-civitas/ui-kit et composants du UI
//  kit applicatif. C'est l'endroit où le client développe, crée et documente
//  ses propres composants réutilisables.
// =============================================================================

const moduleName = '@egen-civitas/esm-ui-kit-app';

const options = {
  featureName: 'ui-kit',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getSyncLifecycle(rootComponent, options);

// Extension de navigation (slot `topbar-nav-slot`) : ne rend rien. Seule sa `meta`
// (déclarée dans routes.json) est lue par la TopBar du niveau 2 — entrée « UI Kit ».
export const navEntry = getSyncLifecycle(() => null, { ...options, featureName: 'ui-kit-nav-entry' });

// Fenêtre d'outils (slot `shell-rail-right-slot`) : panneau de la zone droite
// dédiée — sélecteur de groupes de la vitrine UI Kit. Le rail droit est global
// par nature : le bouton est permanent, quelle que soit l'app active.
export const railPanel = getSyncLifecycle(RailPanel, { ...options, featureName: 'ui-kit-rail' });
