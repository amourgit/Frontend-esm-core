import { coreSubpath } from '@egen-civitas/esm-embed-host';
import type { ApprovedGrants, EmbedExtensionDecl, EmbedManifest } from '@egen-civitas/esm-embed-protocol';

/** Une app embarquée publiée par serve-prod dans `<spa>/embed-apps.json` (docs/integration-apps/12). */
export interface EmbedEntry {
  name: string;
  version: string;
  route: string;
  manifest: EmbedManifest;
  /** Plafond approuvé par l'opérateur : les grants effectifs = demandé ∩ approuvé (`effectiveGrants`). */
  approved: ApprovedGrants;
  limits: Record<string, number>;
  /** Configuration publique de l'app (capacité `config`), fixée par l'opérateur. */
  config: Record<string, unknown>;
  /** Contributions de l'app aux slots du Core APPROUVÉES par l'opérateur (calculées par serve-prod). */
  contributions: EmbedExtensionDecl[];
}

/** Intent approuvé par l'opérateur (`intents` de external-apps.json), résolu par serve-prod vers l'app qui le fournit. */
export interface EmbedIntent {
  app: string;
  route: string;
  /** Chemin interne de l'app (`provides[].path`, ex. `/dossiers/:id`). */
  path: string;
  /** Paramètres de requête acceptés par le fournisseur (`provides[].query`) ; liste fermée, vide par défaut. */
  query: string[];
}

export interface EmbedConfig {
  version: 1;
  apps: EmbedEntry[];
  /** Table d'intents ; absente d'un ancien `embed-apps.json` (alors `navigation.intent` n'est pas servie). */
  intents?: Record<string, EmbedIntent>;
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Garde les intents de forme valide ; une entrée tronquée est ignorée (jamais de résolution à moitié). */
function parseIntents(raw: Record<string, unknown>): Record<string, EmbedIntent> {
  const out: Record<string, EmbedIntent> = {};
  for (const [slug, v] of Object.entries(raw)) {
    if (isObj(v) && typeof v.app === 'string' && typeof v.route === 'string' && typeof v.path === 'string') out[slug] = { app: v.app, route: v.route, path: v.path, query: Array.isArray(v.query) ? v.query.filter((q): q is string => typeof q === 'string') : [] };
  }
  return out;
}

/** Valide la forme minimale de chaque entrée : le serveur est de confiance, mais un fichier tronqué ne doit pas faire planter la page. */
export function parseEmbedConfig(raw: unknown): EmbedConfig {
  if (!isObj(raw) || raw.version !== 1 || !Array.isArray(raw.apps)) throw new Error('embed-apps.json : format inattendu');
  const apps = raw.apps.filter(
    (a): a is EmbedEntry =>
      isObj(a) && typeof a.name === 'string' && typeof a.route === 'string' && isObj(a.manifest) && typeof (a.manifest as Record<string, unknown>).url === 'string' && isObj(a.manifest.capabilities) && isObj(a.approved),
  );
  return {
    version: 1,
    ...(isObj(raw.intents) ? { intents: parseIntents(raw.intents) } : {}),
    apps: apps.map((a) => ({
      ...a,
      limits: isObj(a.limits) ? (a.limits as Record<string, number>) : {},
      config: isObj(a.config) ? (a.config as Record<string, unknown>) : {},
      contributions: Array.isArray(a.contributions) ? (a.contributions as EmbedExtensionDecl[]) : [],
    })),
  };
}

export async function loadEmbedConfig(spaBase: string, fetchImpl: typeof fetch = fetch): Promise<EmbedConfig> {
  // `embed-apps.json` est un fichier du déploiement : racine du SPA, et non base de la dimension active.
  const base = spaBase.replace(/\/?$/, '/');
  const deployment = typeof window !== 'undefined' && window.spaBase ? window.spaBase.replace(/\/?$/, '/') : base;
  const root = base.startsWith(deployment) ? deployment : base;
  const res = await fetchImpl(`${root}embed-apps.json`, { cache: 'no-store', credentials: 'same-origin' });
  if (!res.ok) throw new Error(`embed-apps.json : HTTP ${res.status}`);
  return parseEmbedConfig(await res.json());
}

/** Configuration partagée par la page, les vues d'extension et le panneau de rail (un seul aller-retour réseau). */
let cached: { base: string; promise: Promise<EmbedConfig> } | undefined;
export function getEmbedConfig(spaBase: string, fetchImpl?: typeof fetch): Promise<EmbedConfig> {
  if (!cached || cached.base !== spaBase) {
    const promise = loadEmbedConfig(spaBase, fetchImpl);
    cached = { base: spaBase, promise };
    promise.catch(() => {
      if (cached?.promise === promise) cached = undefined; // un échec n'est pas mis en cache
    });
  }
  return cached.promise;
}
export function resetEmbedConfigCache(): void {
  cached = undefined;
}

/** L'app embarquée dont la route correspond à l'URL courante du Core. */
export function findEntry(config: EmbedConfig, pathname: string, spaBase: string): EmbedEntry | undefined {
  return config.apps.find((a) => coreSubpath(pathname, spaBase, a.route) !== null);
}

export function findEntryByName(config: EmbedConfig, name: string): EmbedEntry | undefined {
  return config.apps.find((a) => a.name === name);
}
