/**
 * Réglages de DÉPLOIEMENT du système de contexte (Espace / Site) — catégorie A du dossier de conception
 * (docs/architecture-espace-site/05 et 06).
 *
 * C'est l'UNIQUE endroit du code qui lit `window.egenCtx*` (les variables `EGEN_CTX_*` relayées par le pont du
 * shell, de `egen develop` et de `tools/serve-prod.mjs`). Un test d'architecture le verrouille : si un autre fichier
 * lit ces globals, l'interrupteur maître devient contournable.
 *
 * Ces réglages sont AUTORITAIRES : ni la configuration de structure ni l'interface d'administration ne peuvent les
 * contredire. Le module est pur (aucun React, aucune dépendance du framework) et ne plante jamais : une valeur
 * invalide retombe sur le défaut sûr, avec un avertissement affiché UNE seule fois.
 */

/** Interrupteur maître : `off` (défaut) éteint tout, `spaces` = Espaces seuls, `full` = Espaces + Sites. */
export type ContextMode = 'off' | 'spaces' | 'full';

/** Adaptateur de persistance des changements d'administration. */
export type PersistenceKind = 'memory' | 'local' | 'http';

export interface DeploymentConfig {
  mode: ContextMode;
  /** Niveaux de contexte actifs, dérivés du mode. */
  levels: { spaces: boolean; sites: boolean };
  /** Espace actif par défaut (vide = premier espace actif). */
  defaultSpaceId: string;
  /** Nom d'un gabarit d'amorçage intégré (vide = aucun). */
  preset: string;
  /** URL d'un gabarit d'amorçage externe (vide = aucun). */
  bootstrapUrl: string;
  /** L'administration du contexte est-elle disponible ? (toujours faux quand le mode est `off`) */
  adminEnabled: boolean;
  /** Privilège exigé pour l'administration. */
  adminPrivilege: string;
  /** Structure verrouillée : toute écriture d'administration est refusée. */
  locked: boolean;
  persist: PersistenceKind;
  /** Point d'accès de l'adaptateur `http` (vide = aucun). */
  persistUrl: string;
  /** Mémoriser l'Espace actif entre deux visites. */
  remember: boolean;
  /** Refléter l'Espace actif dans l'URL. */
  urlSync: boolean;
  /** Nom du paramètre d'URL de l'Espace actif. */
  spaceParam: string;
  /** Préfixer les clés de stockage par le tenant actif. */
  tenantScoped: boolean;
}

/** Valeurs prioritaires sur `window` (tests, intégrations). Les niveaux sont toujours dérivés du mode. */
export type DeploymentOverrides = Partial<Omit<DeploymentConfig, 'levels'>>;

export const DEFAULT_ADMIN_PRIVILEGE = 'context.admin';
export const DEFAULT_SPACE_PARAM = 'space';

const MODES: readonly ContextMode[] = ['off', 'spaces', 'full'];
const PERSISTENCE_KINDS: readonly PersistenceKind[] = ['memory', 'local', 'http'];
/** Nom de paramètre d'URL admis : évite qu'une valeur de déploiement fabrique une URL absurde. */
const SPACE_PARAM_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;

const warned = new Set<string>();
let cache: DeploymentConfig | null = null;

/** Avertit une seule fois par message (la lecture est appelée très souvent). */
function warnOnce(message: string): void {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[ctx] ${message}`);
}

/** Lit une clé du pont sur `window` : `undefined` si absente, vide ou hors navigateur. */
function readWindow(key: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const raw = (window as unknown as Record<string, unknown>)[key];
  if (raw === undefined || raw === null) return undefined;
  const value = String(raw).trim();
  return value === '' ? undefined : value;
}

/** Booléen de configuration : `false`, `0`, `no` et `off` (casse indifférente) sont faux, tout le reste est vrai. */
function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return !['false', '0', 'no', 'off'].includes(value.toLowerCase());
}

function parseEnum<T extends string>(name: string, value: string | undefined, allowed: readonly T[], fallback: T): T {
  if (value === undefined) return fallback;
  const normalized = value.toLowerCase();
  if ((allowed as readonly string[]).includes(normalized)) return normalized as T;
  warnOnce(`${name}="${value}" est inconnue (valeurs admises : ${allowed.join(', ')}) — "${fallback}" utilisé.`);
  return fallback;
}

function readFromWindow(): DeploymentConfig {
  const mode = parseEnum('EGEN_CTX_MODE', readWindow('egenCtxMode'), MODES, 'off');

  const rawSpaceParam = readWindow('egenCtxSpaceParam');
  let spaceParam = DEFAULT_SPACE_PARAM;
  if (rawSpaceParam !== undefined) {
    if (SPACE_PARAM_PATTERN.test(rawSpaceParam)) {
      spaceParam = rawSpaceParam;
    } else {
      warnOnce(
        `EGEN_CTX_SPACE_PARAM="${rawSpaceParam}" n'est pas un nom de paramètre valide — "${DEFAULT_SPACE_PARAM}" utilisé.`,
      );
    }
  }

  return {
    mode,
    levels: { spaces: mode !== 'off', sites: mode === 'full' },
    defaultSpaceId: readWindow('egenCtxDefaultSpace') ?? '',
    preset: readWindow('egenCtxPreset') ?? '',
    bootstrapUrl: readWindow('egenCtxBootstrapUrl') ?? '',
    adminEnabled: mode !== 'off' && parseBoolean(readWindow('egenCtxAdmin'), true),
    adminPrivilege: readWindow('egenCtxAdminPrivilege') ?? DEFAULT_ADMIN_PRIVILEGE,
    locked: parseBoolean(readWindow('egenCtxLock'), false),
    persist: parseEnum('EGEN_CTX_PERSIST', readWindow('egenCtxPersist'), PERSISTENCE_KINDS, 'memory'),
    persistUrl: readWindow('egenCtxPersistUrl') ?? '',
    remember: parseBoolean(readWindow('egenCtxRemember'), true),
    urlSync: parseBoolean(readWindow('egenCtxUrlSync'), true),
    spaceParam,
    tenantScoped: parseBoolean(readWindow('egenCtxTenantScoped'), false),
  };
}

/** Applique les surcharges, puis les règles de cohérence (niveaux dérivés du mode, `http` sans URL, etc.). */
function applyOverrides(base: DeploymentConfig, overrides: DeploymentOverrides): DeploymentConfig {
  const merged = { ...base, ...stripUndefined(overrides) };
  return {
    ...merged,
    levels: { spaces: merged.mode !== 'off', sites: merged.mode === 'full' },
    // L'administration n'existe jamais quand le système est éteint, quelle que soit la surcharge.
    adminEnabled: merged.mode !== 'off' && merged.adminEnabled,
  };
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** `http` sans URL ne peut pas fonctionner : repli sur `memory`, signalé une fois. */
function ensureConsistency(config: DeploymentConfig): DeploymentConfig {
  if (config.persist === 'http' && config.persistUrl === '') {
    warnOnce('EGEN_CTX_PERSIST="http" demande EGEN_CTX_PERSIST_URL, absente — "memory" utilisé.');
    return { ...config, persist: 'memory' };
  }
  return config;
}

/**
 * Réglages de déploiement effectifs. Sans argument, le résultat est mémoïsé (la lecture est idempotente) ;
 * avec des `overrides`, il est recalculé et jamais mis en cache.
 */
export function readDeployment(overrides?: DeploymentOverrides): DeploymentConfig {
  if (overrides === undefined) {
    cache ??= ensureConsistency(readFromWindow());
    return cache;
  }
  return ensureConsistency(applyOverrides(readFromWindow(), overrides));
}

/** Le système de contexte est-il actif ? (`EGEN_CTX_MODE` différent de `off`) */
export function isContextEnabled(): boolean {
  return readDeployment().mode !== 'off';
}

/** Réinitialise le cache et la mémoire des avertissements (tests uniquement). */
export function resetDeploymentCache(): void {
  cache = null;
  warned.clear();
}
