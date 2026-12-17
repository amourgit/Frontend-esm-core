import type {} from '@egen-civitas/esm-framework';
// Cette app n'a aucun composant : elle ne fait que déclarer l'ossature par défaut de la page dans `routes.json`
// (clé `regions`, rang le plus bas). Rien à monter, rien à exposer d'autre que le point d'entrée du bundle.
export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  // Rien à initialiser.
}
