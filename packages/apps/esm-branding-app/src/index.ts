import { defineConfigSchema, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import BrandLogoComponent from './brand-logo/brand-logo.component';
import LoadingScreenComponent from './loading-screen/loading-screen.component';
import SocialLinksComponent from './social-links/social-links.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

const moduleName = '@egen/esm-branding-app';

const options = {
  featureName: 'branding',
  moduleName,
};

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

// Logo de l'entreprise : extension posée dans l'arbre de régions (`region-slot`) . Son emplacement se choisit à l'écran ; le logo reste
// l'affaire de cette app et de la configuration du déploiement, jamais de la TopBar.
export const brandLogo = getSyncLifecycle(BrandLogoComponent, options);

// Écran de chargement glass : extension du slot `loading-screen-slot` du shell (routes.json). Le shell conserve
// son pictogramme SVG en repli tant qu'aucune app ne contribue au slot.
export const loadingScreen = getSyncLifecycle(LoadingScreenComponent, options);

// Réseaux sociaux de l'entreprise : extension du slot `staggered-menu-slot` en zone `bottom` (routes.json) —
// section en pied du panneau latéral, sous les liens de navigation et le bloc social du panneau.
export const socialLinks = getSyncLifecycle(SocialLinksComponent, options);
