import { makeIssue, type Issue } from './issues';

// =============================================================================
//  MODÈLE DE DONNÉES DU CONTEXTE (Espace / Site) — fonctions PURES
//
//  Aucun React, aucun framework, aucune valeur métier (docs/architecture-espace-site/04 §3 et 06).
//
//  Deux formes :
//   - une COUCHE (`ContextLayer`) : ce qu'une source de configuration (gabarit, config runtime, persistance,
//     administration) fournit. PARTIELLE : un champ absent veut dire « cette couche n'a pas d'avis », pas « valeur par
//     défaut ». C'est indispensable à la fusion (la couche la plus haute DÉFINIE gagne) ;
//   - une CONFIGURATION COMPLÈTE (`ContextConfig`) : le résultat de la fusion, défauts appliqués.
//
//  `normalizeLayer` contrôle la FORME (types) sans inventer de contenu ; `withDefaults` applique les défauts APRÈS la
//  fusion. La validation métier (doublons, cycles, parents) est dans `validate.ts`.
// =============================================================================

export const CURRENT_SCHEMA_VERSION = 1;

/** Gabarits de route par défaut du site actif (reprennent ceux du schéma de configuration). */
export const DEFAULT_SITE_ROUTE = '${egenSpaBase}/sites/{siteId}/applications';
export const DEFAULT_SITE_LIST_ROUTE = '${egenSpaBase}/sites';

/** Identifiant stable (slug) d'un espace ou d'un site : 1 à 64 caractères, `a-z0-9`, `-` et `_` (jamais en tête). */
export const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const isValidId = (value: unknown): value is string => typeof value === 'string' && ID_PATTERN.test(value);

/** Valeur joker : « tous ». */
export const WILDCARD = '*';

export type SitesScope = 'self' | 'subtree';

/** D'où vient un élément fusionné (traçabilité, droit de modification). */
export type Origin = 'system' | 'preset' | 'config' | 'persisted' | 'admin' | `app:${string}`;

// ── Éléments d'une couche (partiels) ─────────────────────────────────────────

export interface SpaceItem {
  id: string;
  name?: string;
  nameKey?: string;
  subtitle?: string;
  icon?: string;
  order?: number;
  enabled?: boolean;
  privileges?: string[];
  /** Posé par la fusion : la couche qui a défini l'élément en dernier. */
  origin?: Origin;
  /** Champs inconnus conservés pour ne pas être perdus à l'export. */
  extra?: Record<string, unknown>;
}

export interface SiteItem {
  id: string;
  parentId?: string | null;
  /** Espaces d'appartenance ; `['*']` ou absent = tous. */
  spaces?: string[];
  name?: string;
  nameKey?: string;
  shortName?: string;
  category?: string;
  description?: string;
  icon?: string;
  order?: number;
  enabled?: boolean;
  /** Posé par la fusion : la couche qui a défini l'élément en dernier. */
  origin?: Origin;
  extra?: Record<string, unknown>;
}

/** Affectation : remplace, pour une contribution, les axes déclarés par l'app (phase 4). */
export interface AssignmentItem {
  contribution: string;
  spaces?: string[];
  sites?: string[];
  sitesScope?: SitesScope;
  enabled?: boolean;
  /** Posé par la fusion : la couche qui a défini l'élément en dernier. */
  origin?: Origin;
}

export interface ContextLayer {
  schemaVersion?: number;
  spaces?: SpaceItem[];
  defaultSpaceId?: string;
  /** Site par défaut (mode `full`). */
  defaultSiteId?: string;
  sites?: { items?: SiteItem[]; route?: string; listRoute?: string };
  selectors?: { showSpaces?: boolean; showSites?: boolean };
  administration?: { spaceId?: string };
  assignments?: AssignmentItem[];
  extra?: Record<string, unknown>;
}

// ── Configuration complète (après fusion et défauts) ─────────────────────────

export interface SpaceConfig {
  id: string;
  name: string;
  nameKey: string;
  subtitle: string;
  icon: string;
  order: number;
  enabled: boolean;
  privileges: string[];
  origin: Origin;
  extra: Record<string, unknown>;
}

export interface SiteConfig {
  id: string;
  parentId: string | null;
  spaces: string[];
  name: string;
  nameKey: string;
  shortName: string;
  category: string;
  description: string;
  icon: string;
  order: number;
  enabled: boolean;
  origin: Origin;
  extra: Record<string, unknown>;
}

export interface AssignmentConfig {
  contribution: string;
  spaces?: string[];
  sites?: string[];
  sitesScope?: SitesScope;
  enabled: boolean;
  origin: Origin;
}

export interface ContextConfig {
  schemaVersion: number;
  spaces: SpaceConfig[];
  defaultSpaceId: string;
  defaultSiteId: string;
  sites: { items: SiteConfig[]; route: string; listRoute: string };
  selectors: { showSpaces: boolean; showSites: boolean };
  administration: { spaceId: string };
  assignments: AssignmentConfig[];
  extra: Record<string, unknown>;
}

// ── Migration de version ─────────────────────────────────────────────────────

export type MigrationResult =
  | { ok: true; config: Record<string, unknown> }
  | { ok: false; error: 'NOT_AN_OBJECT' | 'INVALID_VERSION' | 'SCHEMA_TOO_NEW' };

/**
 * Migrations successives, une fonction PURE par saut de version : `MIGRATIONS[n]` fait passer de la version `n` à `n+1`.
 * Vide tant que le format n'a qu'une version. Toute évolution INCOMPATIBLE du format ajoute ici un saut, avec test.
 */
export const MIGRATIONS: Record<number, (config: Record<string, unknown>) => Record<string, unknown>> = {};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Amène une configuration brute à la version courante du format.
 * Absence de `schemaVersion` = version 1. Une version PLUS RÉCENTE que celle que le code comprend est refusée
 * (`SCHEMA_TOO_NEW`) : on ne « répare » jamais au hasard un format que l'on ne connaît pas.
 */
export function migrateToCurrent(
  raw: unknown,
  /** Surchargeables pour tester la chaîne de migrations avec une version courante fictive. */
  options: { currentVersion?: number; migrations?: typeof MIGRATIONS } = {},
): MigrationResult {
  const currentVersion = options.currentVersion ?? CURRENT_SCHEMA_VERSION;
  const migrations = options.migrations ?? MIGRATIONS;
  if (!isPlainObject(raw)) return { ok: false, error: 'NOT_AN_OBJECT' };
  const declared = raw.schemaVersion === undefined ? 1 : raw.schemaVersion;
  if (typeof declared !== 'number' || !Number.isInteger(declared) || declared < 1) {
    return { ok: false, error: 'INVALID_VERSION' };
  }
  if (declared > currentVersion) return { ok: false, error: 'SCHEMA_TOO_NEW' };

  let config: Record<string, unknown> = { ...raw };
  for (let version = declared; version < currentVersion; version++) {
    const migrate = migrations[version];
    if (!migrate) return { ok: false, error: 'INVALID_VERSION' };
    config = migrate(config);
  }
  return { ok: true, config: { ...config, schemaVersion: currentVersion } };
}

// ── Normalisation de FORME d'une couche ──────────────────────────────────────

/** Clés dangereuses : jamais copiées (pollution de prototype via un JSON importé). */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function pickExtra(source: Record<string, unknown>, known: readonly string[]): Record<string, unknown> | undefined {
  const entries = Object.entries(source).filter(([key]) => !known.includes(key) && !DANGEROUS_KEYS.has(key));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

const asString = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
const asBoolean = (value: unknown): boolean | undefined => (typeof value === 'boolean' ? value : undefined);
const asNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;
const asStringArray = (value: unknown): string[] | undefined =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined;

/** Retire les champs `undefined` : une couche ne doit porter que ce qu'elle définit réellement. */
function defined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

const SPACE_KEYS = ['id', 'name', 'nameKey', 'subtitle', 'icon', 'order', 'enabled', 'privileges'] as const;
const SITE_KEYS = [
  'id',
  'parentId',
  'spaces',
  'name',
  'nameKey',
  'shortName',
  'category',
  'description',
  'icon',
  'order',
  'enabled',
] as const;
const LAYER_KEYS = [
  'schemaVersion',
  'spaces',
  'defaultSpaceId',
  'defaultSiteId',
  'sites',
  'selectors',
  'administration',
  'assignments',
  'meta',
] as const;

function normalizeSpace(raw: unknown, index: number, issues: Issue[]): SpaceItem | null {
  if (!isPlainObject(raw) || typeof raw.id !== 'string') {
    issues.push(makeIssue('MALFORMED_ITEM', `space:#${index}`, { kind: 'space', index }));
    return null;
  }
  return defined({
    id: raw.id,
    name: asString(raw.name),
    nameKey: asString(raw.nameKey),
    subtitle: asString(raw.subtitle),
    icon: asString(raw.icon),
    order: asNumber(raw.order),
    enabled: asBoolean(raw.enabled),
    privileges: asStringArray(raw.privileges),
    extra: pickExtra(raw, SPACE_KEYS),
  });
}

function normalizeSite(raw: unknown, index: number, issues: Issue[]): SiteItem | null {
  if (!isPlainObject(raw) || typeof raw.id !== 'string') {
    issues.push(makeIssue('MALFORMED_ITEM', `site:#${index}`, { kind: 'site', index }));
    return null;
  }
  const parentId = raw.parentId === null ? null : asString(raw.parentId);
  return defined({
    id: raw.id,
    parentId,
    spaces: asStringArray(raw.spaces),
    name: asString(raw.name),
    nameKey: asString(raw.nameKey),
    shortName: asString(raw.shortName),
    category: asString(raw.category),
    description: asString(raw.description),
    icon: asString(raw.icon),
    order: asNumber(raw.order),
    enabled: asBoolean(raw.enabled),
    extra: pickExtra(raw, SITE_KEYS),
  });
}

function normalizeAssignment(raw: unknown, index: number, issues: Issue[]): AssignmentItem | null {
  if (!isPlainObject(raw) || typeof raw.contribution !== 'string' || raw.contribution.trim() === '') {
    issues.push(makeIssue('MALFORMED_ITEM', `assignment:#${index}`, { kind: 'assignment', index }));
    return null;
  }
  const scope = raw.sitesScope === 'self' || raw.sitesScope === 'subtree' ? raw.sitesScope : undefined;
  return defined({
    contribution: raw.contribution,
    spaces: asStringArray(raw.spaces),
    sites: asStringArray(raw.sites),
    sitesScope: scope,
    enabled: asBoolean(raw.enabled),
  });
}

function normalizeList<T>(
  raw: unknown,
  target: string,
  normalizeItem: (item: unknown, index: number, issues: Issue[]) => T | null,
  issues: Issue[],
): T[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) {
    issues.push(makeIssue('MALFORMED_FIELD', target, { field: target }));
    return undefined;
  }
  return raw.map((item, index) => normalizeItem(item, index, issues)).filter((item): item is T => item !== null);
}

/**
 * Contrôle la FORME d'une couche brute (types des champs) et la rend utilisable par la fusion. N'invente aucun
 * contenu : un champ absent ou de mauvais type reste ABSENT (la couche n'a pas d'avis). Ne lève jamais d'exception.
 * Les champs inconnus sont conservés dans `extra` (jamais les clés dangereuses).
 */
export function normalizeLayer(raw: unknown): { layer: ContextLayer; issues: Issue[] } {
  const issues: Issue[] = [];
  if (!isPlainObject(raw)) {
    if (raw !== undefined && raw !== null)
      issues.push(makeIssue('MALFORMED_FIELD', 'config', { field: 'config' }, 'error'));
    return { layer: {}, issues };
  }

  const sitesRaw = isPlainObject(raw.sites) ? raw.sites : undefined;
  if (raw.sites !== undefined && !sitesRaw) issues.push(makeIssue('MALFORMED_FIELD', 'sites', { field: 'sites' }));
  const selectorsRaw = isPlainObject(raw.selectors) ? raw.selectors : undefined;
  const administrationRaw = isPlainObject(raw.administration) ? raw.administration : undefined;

  const layer: ContextLayer = defined({
    schemaVersion: asNumber(raw.schemaVersion),
    spaces: normalizeList(raw.spaces, 'spaces', normalizeSpace, issues),
    defaultSpaceId: asString(raw.defaultSpaceId),
    defaultSiteId: asString(raw.defaultSiteId),
    sites: sitesRaw
      ? defined({
          items: normalizeList(sitesRaw.items, 'sites.items', normalizeSite, issues),
          route: asString(sitesRaw.route),
          listRoute: asString(sitesRaw.listRoute),
        })
      : undefined,
    selectors: selectorsRaw
      ? defined({ showSpaces: asBoolean(selectorsRaw.showSpaces), showSites: asBoolean(selectorsRaw.showSites) })
      : undefined,
    administration: administrationRaw ? defined({ spaceId: asString(administrationRaw.spaceId) }) : undefined,
    assignments: normalizeList(raw.assignments, 'assignments', normalizeAssignment, issues),
    extra: pickExtra(raw, LAYER_KEYS),
  });
  return { layer, issues };
}

// ── Défauts (appliqués APRÈS la fusion) ──────────────────────────────────────

/** Configuration complète à partir d'une couche (typiquement le résultat de la fusion). Aucune valeur métier. */
export function withDefaults(layer: ContextLayer): ContextConfig {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    spaces: (layer.spaces ?? []).map((space) => ({
      id: space.id,
      name: space.name ?? '',
      nameKey: space.nameKey ?? '',
      subtitle: space.subtitle ?? '',
      icon: space.icon ?? '',
      order: space.order ?? 0,
      enabled: space.enabled ?? true,
      privileges: space.privileges ?? [],
      origin: space.origin ?? 'config',
      extra: space.extra ?? {},
    })),
    defaultSpaceId: layer.defaultSpaceId ?? '',
    defaultSiteId: layer.defaultSiteId ?? '',
    sites: {
      items: (layer.sites?.items ?? []).map((site) => ({
        id: site.id,
        parentId: site.parentId ? site.parentId : null,
        spaces: site.spaces && site.spaces.length > 0 ? site.spaces : [WILDCARD],
        name: site.name ?? '',
        nameKey: site.nameKey ?? '',
        shortName: site.shortName ?? '',
        category: site.category ?? '',
        description: site.description ?? '',
        icon: site.icon ?? '',
        order: site.order ?? 0,
        enabled: site.enabled ?? true,
        origin: site.origin ?? 'config',
        extra: site.extra ?? {},
      })),
      route: layer.sites?.route ?? DEFAULT_SITE_ROUTE,
      listRoute: layer.sites?.listRoute ?? DEFAULT_SITE_LIST_ROUTE,
    },
    selectors: {
      showSpaces: layer.selectors?.showSpaces ?? true,
      showSites: layer.selectors?.showSites ?? true,
    },
    administration: { spaceId: layer.administration?.spaceId ?? '' },
    assignments: (layer.assignments ?? []).map((assignment) => ({
      ...assignment,
      enabled: assignment.enabled ?? true,
      origin: assignment.origin ?? 'config',
    })),
    extra: layer.extra ?? {},
  };
}
