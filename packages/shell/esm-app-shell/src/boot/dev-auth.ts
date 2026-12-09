import { egenFetch, provide } from '@egen-civitas/esm-framework/src/internal';
import { initDevAuthBypass, isDevAuthBypassEnabled } from '@egen-civitas/esm-api';

/** Bypass d’authentification de développement. */

// =============================================================================
//  Bypass d'authentification pour tests sans backend
//
//  Activé via window.egenDevNoAuth === true (posé au runtime par
//  `egen develop`) OU process.env.EGEN_DEV_NO_AUTH === 'true' (build-time,
//  DefinePlugin) — voir isDevAuthBypassEnabled() dans
//  @egen-civitas/esm-api/src/dev-auth-bypass.ts pour le détail des deux
//  canaux et pourquoi le premier existe (esm-app-shell est un paquet
//  pré-compilé côté app consommatrice : le build-time seul n'y suffit plus).
//  En production réelle aucun des deux canaux n'est actif, donc ce bloc est
//  inerte.
//
//  La logique est centralisée dans @egen-civitas/esm-api :
//    - initDevAuthBypass() :
//        1. Intercepte window.fetch pour /ws/rest/v1/session → retourne
//           session fictive (empêche getSessionStore() de détruire la
//           session via refetchCurrentUser)
//        2. Injecte la session fictive dans sessionStore (composants React
//           immédiats)
//    - isDevAuthBypassEnabled() : source de vérité unique, réutilisée
//      ci-dessous pour décider aussi de désactiver la redirection 401→/login.
// =============================================================================

export function applyDevNoAuthBypass() {
  // initDevAuthBypass() est no-op si le bypass n'est pas activé.
  initDevAuthBypass();

  if (isDevAuthBypassEnabled()) {
    // Désactiver la redirection 401 → /login dans egenFetch (couche réseau)
    provide(
      {
        '@egen-civitas/esm-api': {
          redirectAuthFailure: {
            enabled: false,
            url: '',
            errors: [],
            resolvePromise: true,
          },
        },
      },
      'egen-dev-no-auth-config',
    );
  }
}
