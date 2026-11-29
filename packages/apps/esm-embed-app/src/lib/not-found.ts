// =============================================================================
//  Contrat « page introuvable » (docs/integration-apps/17, « Pages introuvables »).
//
//  Une app embarquée ne rend jamais SA 404 : quand elle ne connaît pas une page, elle appelle
//  `egen.navigation.notFound(path?)`. Le Core affiche alors SA page 404 (esm-not-found-app) en REMPLAÇANT l'entrée
//  d'historique courante par l'URL réservée `<base>/not-found?from=<route><chemin>` :
//    - aucune app ne revendique cette route (l'outillage la réserve : `RESERVED_ROUTES` de tools/external-apps.mjs),
//      donc la détection de route inconnue du Core affiche sa 404 ;
//    - « retour » ramène à la dernière bonne page (l'entrée fautive a été remplacée, pas empilée) ;
//    - l'actualisation reste sur la 404 : l'URL dit vrai.
// =============================================================================

/** Route réservée par le Core pour sa page 404 (miroir de `RESERVED_ROUTES` dans tools/external-apps.mjs). */
export const CORE_NOT_FOUND_ROUTE = 'not-found';

/** Base du Shell (`window.getEgenSpaBase`, posée par le Shell ; absente hors Shell). */
type WithSpaBase = Window & { getEgenSpaBase?: () => string };

/** URL de la 404 du Core ; `from` = route de l'app + chemin signalé (déjà assaini par l'hôte), pour le diagnostic. */
export function coreNotFoundUrl(base: string, route: string, path: string | null): string {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}${CORE_NOT_FOUND_ROUTE}?from=${encodeURIComponent(`${route}${path ?? ''}`)}`;
}

/** Affiche la 404 du Core à la place de la page de l'app (remplace l'entrée d'historique, single-spa re-route seul). */
export function redirectToCoreNotFound(route: string, path: string | null, win: Window = window): void {
  const getBase = (win as WithSpaBase).getEgenSpaBase;
  const base = typeof getBase === 'function' ? getBase() : '/';
  win.history.replaceState(win.history.state, '', coreNotFoundUrl(base, route, path));
}
