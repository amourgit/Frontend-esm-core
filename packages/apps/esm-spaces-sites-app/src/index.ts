import { getAsyncLifecycle, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { startContextSystem } from './kernel/boot';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export const moduleName = '@egen-civitas/esm-spaces-sites-app';

const options = {
  featureName: 'spaces and sites',
  moduleName,
};

export function startupApp() {
  // L'interrupteur maître (EGEN_CTX_MODE) est consulté dans `startContextSystem` : éteint, rien n'est défini ni lu.
  startContextSystem(moduleName);
}

// Sélecteurs d'Espace et de Site : extension du slot neutre `topbar-slot` (placement dans `meta.topbar`, routes.json).
export const contextSelectors = getAsyncLifecycle(
  () => import('./context-selectors/context-selectors.component'),
  options,
);

// Choix de l'Espace dans le panneau latéral (sur mobile, le sélecteur de la TopBar est masqué).
export const spaceMenu = getAsyncLifecycle(() => import('./spaces/space-menu.component'), options);
