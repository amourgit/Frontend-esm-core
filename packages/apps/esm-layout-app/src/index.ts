import { getAsyncLifecycle } from '@egen-civitas/esm-framework';

const moduleName = '@egen/esm-layout-app';
const options = (featureName: string) => ({ featureName, moduleName });

// Cette app déclare l'ossature par défaut de la page dans `routes.json` (clé `regions`, rang le plus bas) et
// déclare les niveaux de fond (app, page) et le fond du système dans `page.fond` ; d'autres fonds sont prêts à y être posés.
export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  // Rien à initialiser.
}

export const pageBackgroundAppLevel = getAsyncLifecycle(
  () => import('./backgrounds/page-background-level.component').then((m) => ({ default: m.AppLevelBackground })),
  options('fond-niveau-app'),
);

export const pageBackgroundPageLevel = getAsyncLifecycle(
  () => import('./backgrounds/page-background-level.component').then((m) => ({ default: m.PageLevelBackground })),
  options('fond-niveau-page'),
);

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

export const imageBackground = getAsyncLifecycle(
  () => import('./backgrounds/image-background.component'),
  options('fond-image'),
);

export const noelLogoBackground = getAsyncLifecycle(
  () => import('./backgrounds/noel-logo-background.component'),
  options('fond-noel-logo'),
);
