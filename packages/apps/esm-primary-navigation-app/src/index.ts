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
import { loadTopBarConfig } from './topbar/apply-config';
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
  // La disposition de départ du déploiement et les réglages de la barre rejoignent l'arbre global dès que lus.
  void loadTopBarConfig();
}

// Page de service : elle ne rend rien (la barre est la région `page.haut`, rendue par la racine du shell). Elle charge
// le bundle dès le départ pour exécuter `startupApp`.
export const root = getSyncLifecycle(primaryNavRootComponent, options);

// La barre ne contient aucun élément : les apps les déclarent (`region-slot`, `meta.region`), ils arrivent MASQUÉS, et la
// disposition se compose à l'écran avec le moteur de régions du framework (voir README).
export const topbarEditSection = getSyncLifecycle(TopBarEditSection, options);
