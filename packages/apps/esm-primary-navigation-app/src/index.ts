import './tailwind.tw.css';
import {
  defineConfigSchema,
  getAsyncLifecycle,
  getSyncLifecycle,
  registerRegionPanel,
} from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import { moduleName } from './constants';
import primaryNavRootComponent from './root.component';
import TopBarEditSection from './topbar/edit-section.component';
import { RegionPanel } from './topbar/region-panel.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

const options = {
  featureName: 'primary navigation',
  moduleName,
};

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
  // Un seul panneau pour toutes les régions de toutes les apps.
  registerRegionPanel(RegionPanel);
}

// Page : la TopBar. Squelette neutre : elle ne connaît ni la session ni l'authentification (garde et redirection
// racine : @egen/esm-user-profile-app), ni le logo (@egen/esm-branding-app).
export const root = getSyncLifecycle(primaryNavRootComponent, options);

// La barre ne contient aucun élément : les apps les injectent dans `topbar-slot`, ils arrivent MASQUÉS, et la
// disposition se compose à l'écran avec le moteur de régions du framework (voir README).
export const topbarEditSection = getSyncLifecycle(TopBarEditSection, options);
