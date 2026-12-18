import { getSyncLifecycle } from '@egen-civitas/esm-framework';
import FullscreenToggleComponent from './appearance/fullscreen-toggle.component';
import ThemeToggleComponent from './appearance/theme-toggle.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

// Le thème de base et la surcharge utilisateur (localStorage) sont appliqués
// au démarrage par le shell via `@egen/ui-kit/setup` (`applyBootTheme`) :
// ils couvrent toutes les routes, y compris les pages publiques où cette app
// — réduite ici à ses extensions de personnalisation — n'est pas montée.

export const moduleName = '@egen/esm-appearance-app';

const options = {
  featureName: 'appearance',
  moduleName,
};

// Bascule clair/sombre et plein écran : extensions posées dans l'arbre de régions (`region-slot`) (masquée tant qu'on ne la place pas à l'écran).
export const themeToggle = getSyncLifecycle(ThemeToggleComponent, options);
export const fullscreenToggle = getSyncLifecycle(FullscreenToggleComponent, options);
