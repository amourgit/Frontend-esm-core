import { type DimensionSystemOptions } from '@egen-civitas/esm-dimensions';

/**
 * La PLATEFORME (barre, rails, session, réglages, outils) existe dans toutes les dimensions : sans elle, une dimension
 * est vide et l'on ne peut plus en sortir. Tout le reste est du contenu, propre à chaque dimension et placé par
 * l'administration (une app absente de cette liste, externe comprise, est du contenu).
 */
export const PLATFORM_MODULES: ReadonlySet<string> = new Set(
  [
    'appearance',
    'branding',
    'clock',
    'devtools',
    'dimensions',
    'embed',
    'footer',
    'help-menu',
    'history-action',
    'home',
    'implementer-tools',
    'language',
    'launcher',
    'layout',
    'login',
    'logs',
    'navigation',
    'not-found',
    'notifications',
    'offline-tools',
    'primary-navigation',
    'quick-access',
    'search',
    'settings',
    'side-panel',
    'user-profile',
  ].map((name) => `@egen/esm-${name}-app`),
);

/**
 * Apps dont le contenu dépend de la dimension. Toute app du Core est soit ici, soit plateforme : le test
 * `platform.test.ts` refuse une app non classée, pour qu'une nouvelle app ne disparaisse pas silencieusement des
 * dimensions autres que celle par défaut.
 */
export const BUSINESS_MODULES: ReadonlySet<string> = new Set(
  ['informations', 'rh', 'ui-kit'].map((name) => `@egen/esm-${name}-app`),
);

/** Un placement décidé par l'administration (app ou contribution) prime toujours. */
export const isVisible: NonNullable<DimensionSystemOptions['isVisible']> = (contribution, context, standard) => {
  const { moduleName, name } = contribution;
  const assigned = context.assignments[`${moduleName}/${name}`] ?? context.assignments[moduleName];
  return (!assigned && PLATFORM_MODULES.has(moduleName)) || standard();
};
