import { isValidId } from './model';

// =============================================================================
//  L'ESPACE ACTIF DANS L'URL (`?space=…`) — docs/architecture-espace-site/04 §6 et 14 §5
//
//  Le contexte actif est une DONNÉE PUBLIQUE (principe P7) : partageable et « bookmarkable ». Le site est déjà lu dans le
//  chemin (`site-route.ts`, `/sites/{id}`) ; l'Espace vit dans un paramètre d'URL, dont le nom est configurable
//  (`EGEN_CTX_SPACE_PARAM`, défaut `space`).
//
//  Règles :
//   - on ÉCRIT avec `history.replaceState`, JAMAIS `pushState` : changer d'Espace n'est pas une navigation (le bouton
//     « Précédent » ne doit pas rejouer chaque bascule) ;
//   - on PRÉSERVE tous les autres paramètres et l'ancre ;
//   - on n'écrit RIEN si l'URL porte déjà la bonne valeur : c'est l'anti-boucle (le store écrit l'URL, l'URL ne doit pas le
//     réécrire) ;
//   - on ne LIT qu'un identifiant valide : une valeur d'URL est une entrée non fiable.
// =============================================================================

export interface UrlSyncOptions {
  /** `EGEN_CTX_URL_SYNC` : faux ⇒ ni lecture ni écriture. */
  enabled: boolean;
  /** `EGEN_CTX_SPACE_PARAM` : nom du paramètre d'URL. */
  param: string;
}

type LocationLike = Pick<Location, 'pathname' | 'search' | 'hash'>;

/** L'Espace désigné par l'URL ; `null` si absent, invalide ou si la synchronisation est coupée. */
export function readSpaceFromUrl(location: Pick<Location, 'search'>, options: UrlSyncOptions): string | null {
  if (!options.enabled) return null;
  const value = new URLSearchParams(location.search).get(options.param);
  return isValidId(value) ? value : null;
}

/**
 * La nouvelle adresse (chemin + paramètres + ancre) qui porte `spaceId`, ou `null` quand l'URL est DÉJÀ correcte
 * (anti-boucle). `spaceId` nul retire le paramètre.
 */
export function urlWithSpace(location: LocationLike, spaceId: string | null, options: UrlSyncOptions): string | null {
  const params = new URLSearchParams(location.search);
  const current = params.get(options.param);
  if ((spaceId ?? null) === current) return null;
  if (spaceId === null) params.delete(options.param);
  else params.set(options.param, spaceId);
  const query = params.toString();
  return `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
}

/** Reflète l'Espace actif dans l'URL (`replaceState`). Retourne `true` si l'URL a été modifiée. */
export function writeSpaceToUrl(
  spaceId: string | null,
  options: UrlSyncOptions,
  env: { location: LocationLike; history: Pick<History, 'replaceState' | 'state'> } = window,
): boolean {
  if (!options.enabled) return false;
  const next = urlWithSpace(env.location, spaceId, options);
  if (next === null) return false;
  env.history.replaceState(env.history.state, '', next);
  return true;
}

/**
 * S'abonne aux changements d'URL : `popstate` (Précédent/Suivant) et l'événement de routage de single-spa (navigation
 * entre apps). Retourne la fonction de désabonnement.
 */
export function subscribeUrl(listener: () => void): () => void {
  window.addEventListener('single-spa:routing-event', listener);
  window.addEventListener('popstate', listener);
  return () => {
    window.removeEventListener('single-spa:routing-event', listener);
    window.removeEventListener('popstate', listener);
  };
}
