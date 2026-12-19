import { getAsyncLifecycle } from '@egen-civitas/esm-framework';

const moduleName = '@egen/esm-layout-app';
const options = (featureName: string) => ({ featureName, moduleName });

// Cette app déclare l'ossature par défaut de la page dans `routes.json` (clé `regions`, rang le plus bas) et
// propose des fonds prêts à poser dans `page.fond`. Aucun n'est placé d'office : le défaut reste `--background`.
export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  // Rien à initialiser.
}

export const meshGradientBackground = getAsyncLifecycle(
  () => import('./backgrounds/mesh-gradient-background.component'),
  options('fond-mesh-gradient'),
);

export const glassTilesBackground = getAsyncLifecycle(
  () => import('./backgrounds/glass-tiles-background.component'),
  options('fond-glass-tiles'),
);

export const particleAgentBackground = getAsyncLifecycle(
  () => import('./backgrounds/particle-agent-background.component'),
  options('fond-particle-agent'),
);
