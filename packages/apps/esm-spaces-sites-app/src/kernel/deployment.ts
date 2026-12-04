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

/** Un réglage de déploiement obligatoire ou invalide : la variable, et pourquoi. */
export interface DeploymentProblem {
  variable: string;
  problem: string;
}

export interface DeploymentConfig {
  mode: ContextMode;
  /** Niveaux de contexte actifs, dérivés du mode. */
  levels: { spaces: boolean; sites: boolean };
  /** Espace actif par défaut (vide = premier espace actif). */
  defaultSpaceId: string;
  /** Nom affiché de l'Espace par défaut du système (`EGEN_CTX_DEFAULT_SPACE_NAME`) : OBLIGATOIRE dès que le système est actif. */
  defaultSpaceName: string;
  /** Nom affiché du Site par défaut du système (`EGEN_CTX_DEFAULT_SITE_NAME`) : OBLIGATOIRE en mode `full`. */
  defaultSiteName: string;
  /** Problèmes bloquants du déploiement (nom par défaut absent ou invalide) : voir `assertDeploymentValid`. */
  problems: DeploymentProblem[];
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
export type DeploymentOverrides = Partial<Omit<DeploymentConfig, 'levels' | 'problems'>>;

export const DEFAULT_ADMIN_PRIVILEGE = 'context.admin';
export const DEFAULT_SPACE_PARAM = 'space';

const MODES: readonly ContextMode[] = ['off', 'spaces', 'full'];
const PERSISTENCE_KINDS: readonly PersistenceKind[] = ['memory', 'local', 'http'];
/** Nom de paramètre d'URL admis : évite qu'une valeur de déploiement fabrique une URL absurde. */
/** Longueur maximale d'un nom par défaut et caractères refusés : mêmes règles que `tools/ctx-env.mjs` (test de parité). */
export const NAME_MAX_LENGTH = 80;
/** Caractères de contrôle, « < » et « > » : le nom est injecté dans une page HTML par le pont du shell. */
const hasForbiddenCharacter = (name: string): boolean =>
  Array.from(name).some((char) => {
    const code = char.codePointAt(0) ?? 0;
    return code <= 0x1f || code === 0x7f || char === '<' || char === '>';
  });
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

/** Contrôle de forme d'un nom par défaut ; retourne le motif du refus, ou `null`. */
export function nameProblem(value: string): string | null {
  const name = value.trim();
  if (name === '') return 'absente ou vide';
  if (name.length > NAME_MAX_LENGTH) return `trop longue (${name.length} caractères, maximum ${NAME_MAX_LENGTH})`;
  if (hasForbiddenCharacter(name)) return 'contient un caractère interdit (caractère de contrôle, « < » ou « > »)';
  return null;
}

/** Les noms par défaut sont OBLIGATOIRES dès que le système est actif : espace en `spaces`, espace ET site en `full`. */
function computeProblems(config: Omit<DeploymentConfig, 'problems'>): DeploymentProblem[] {
  const problems: DeploymentProblem[] = [];
  const check = (variable: string, value: string, why: string) => {
    const problem = nameProblem(value);
    if (problem) problems.push({ variable, problem: `${problem} — ${why}` });
  };
  if (config.levels.spaces) {
    check(
      'EGEN_CTX_DEFAULT_SPACE_NAME',
      config.defaultSpaceName,
      `le nom de l'Espace par défaut est obligatoire dès que le mode est « ${config.mode} »`,
    );
  }
  if (config.levels.sites) {
    check(
      'EGEN_CTX_DEFAULT_SITE_NAME',
      config.defaultSiteName,
      'le nom du Site par défaut est obligatoire en mode « full »',
    );
  }
  return problems;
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

  const base = {
    mode,
    levels: { spaces: mode !== 'off', sites: mode === 'full' },
    defaultSpaceId: readWindow('egenCtxDefaultSpace') ?? '',
    defaultSpaceName: readWindow('egenCtxDefaultSpaceName') ?? '',
    defaultSiteName: readWindow('egenCtxDefaultSiteName') ?? '',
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
  return { ...base, problems: computeProblems(base) };
}

/** Applique les surcharges, puis les règles de cohérence (niveaux dérivés du mode, `http` sans URL, etc.). */
function applyOverrides(base: DeploymentConfig, overrides: DeploymentOverrides): DeploymentConfig {
  const merged = { ...base, ...stripUndefined(overrides) };
  const resolved = {
    ...merged,
    levels: { spaces: merged.mode !== 'off', sites: merged.mode === 'full' },
    // L'administration n'existe jamais quand le système est éteint, quelle que soit la surcharge.
    adminEnabled: merged.mode !== 'off' && merged.adminEnabled,
  };
  return { ...resolved, problems: computeProblems(resolved) };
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

/** Erreur de démarrage : le système de contexte est activé sans ses noms par défaut (ou avec un nom invalide). */
export class DeploymentError extends Error {
  readonly problems: DeploymentProblem[];

  constructor(mode: string, problems: DeploymentProblem[]) {
    const lines = problems.map((p, i) => `  ${i + 1}. ${p.variable} : ${p.problem}`);
    super(
      [
        `[ctx] DÉMARRAGE REFUSÉ — le système de contexte est ACTIVÉ (EGEN_CTX_MODE=${mode}) mais sa configuration est invalide :`,
        ...lines,
        'À définir dans le .env du Core (.env.development en développement, variables du serveur en production), puis relancer.',
        'Pour désactiver le système : EGEN_CTX_MODE=off. Documentation : docs/architecture-espace-site/14-espaces-et-sites-par-defaut.md',
      ].join('\n'),
    );
    this.name = 'DeploymentError';
    this.problems = problems;
  }
}

/** Refuse de démarrer (lève `DeploymentError`) si un réglage obligatoire manque ou est invalide. No-op quand le système est éteint. */
export function assertDeploymentValid(deployment: DeploymentConfig): void {
  if (deployment.mode === 'off' || deployment.problems.length === 0) return;
  throw new DeploymentError(deployment.mode, deployment.problems);
}
