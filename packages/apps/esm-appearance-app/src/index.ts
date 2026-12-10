import { getSyncLifecycle } from '@egen-civitas/esm-framework';
import FullscreenToggleComponent from './appearance/fullscreen-toggle.component';
import ThemeToggleComponent from './appearance/theme-toggle.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

// Le thème de base et la surcharge utilisateur (localStorage) sont appliqués
// au démarrage par le shell via `@egen-civitas/ui-kit/setup` (`applyBootTheme`) :
// ils couvrent toutes les routes, y compris les pages publiques où cette app
// — réduite ici à ses extensions de personnalisation — n'est pas montée.

export const moduleName = '@egen-civitas/esm-appearance-app';

const options = {
  featureName: 'appearance',
  moduleName,
};

// Bascule clair/sombre et plein écran : extensions du slot neutre `topbar-slot` (placement dans `meta.topbar`, routes.json).
export const themeToggle = getSyncLifecycle(ThemeToggleComponent, options);
export const fullscreenToggle = getSyncLifecycle(FullscreenToggleComponent, options);
