// Chargement d'un document de thème depuis une URL sans backend.
//
// Le navigateur impose CORS : le serveur distant doit envoyer
// `Access-Control-Allow-Origin` pour que la réponse soit lisible. Stratégie :
//   1. fetch direct — fonctionne pour les CDN compatibles CORS
//      (raw.githubusercontent.com, cdn.jsdelivr.net, unpkg.com…) ;
//   2. proxies CORS publics en fallback — la requête passe par un tiers
//      (l'URL demandée est visible par le proxy, à réserver aux documents
//      de thème non sensibles) ;
//   3. erreur explicite — l'utilisateur peut alors coller le contenu ou
//      importer le fichier.

const CORS_PROXIES: ReadonlyArray<(url: string) => string> = [
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
  (url) => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
];

export class ThemeFetchError extends Error {
  constructor(url: string) {
    super(`Impossible de charger le thème depuis ${url} (CORS ou réseau).`);
    this.name = 'ThemeFetchError';
  }
}

const fetchJson = async (target: string): Promise<unknown | null> => {
  try {
    const res = await fetch(target);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};

/**
 * Récupère un document JSON de thème depuis une URL.
 * @throws {ThemeFetchError} si toutes les sources (directe + proxies) échouent.
 */
export async function fetchThemeJson(url: string): Promise<unknown> {
  const direct = await fetchJson(url);
  if (direct !== null) return direct;

  for (const wrap of CORS_PROXIES) {
    const proxied = await fetchJson(wrap(url));
    if (proxied !== null) return proxied;
  }

  throw new ThemeFetchError(url);
}
