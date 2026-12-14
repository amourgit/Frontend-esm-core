import { type ExternalAppInfo, getExternalAppsStore } from '@egen/core-contracts';

// Publie dans le store partagé les applications externes du déploiement (`<spa>/embed-apps.json`, écrit par
// serve-prod depuis external-apps.json). Les apps du Core lisent le store : aucune ne relit ce fichier pour les lister.

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

/** Ne retient que les informations publiques ; une entrée incomplète est ignorée. */
export function parseExternalApps(raw: unknown): ExternalAppInfo[] {
  if (!isObject(raw) || !Array.isArray(raw.apps)) return [];
  return raw.apps.flatMap((app): ExternalAppInfo[] => {
    if (!isObject(app) || !isObject(app.manifest)) return [];
    const { manifest } = app;
    const name = text(app.name);
    const route = text(app.route);
    if (!name || !route) return [];
    const contributions = Array.isArray(app.contributions) ? app.contributions : [];
    return [
      {
        name,
        route,
        title: text(manifest.title) ?? name,
        version: text(app.version) ?? '',
        description: text(manifest.description),
        publisher: isObject(manifest.publisher) ? text(manifest.publisher.name) : undefined,
        technology: text(manifest.technology),
        icon: isObject(manifest.placement) ? text(manifest.placement.icon) : undefined,
        hasNavEntry: contributions.some((c) => isObject(c) && c.slot === 'topbar-nav-slot'),
      },
    ];
  });
}

/** Non bloquant et sans échec : en développement (fichier absent) la liste est simplement vide. */
export async function publishExternalApps(spaBase: string, fetchImpl: typeof fetch = fetch): Promise<void> {
  const store = getExternalAppsStore();
  try {
    const response = await fetchImpl(`${spaBase.replace(/\/?$/, '/')}embed-apps.json`, {
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (response.status === 404) return store.setState({ status: 'ready', apps: [] });
    if (!response.ok) throw new Error(`embed-apps.json : HTTP ${response.status}`);
    store.setState({ status: 'ready', apps: parseExternalApps(await response.json()) });
  } catch (error) {
    console.warn('[egen] Liste des applications externes indisponible :', error);
    store.setState({ status: 'error', apps: [] });
  }
}
