import { buildSiteTree } from '../sites/site-tree';
import { systemDefaultSite, systemDefaultSpace } from './defaults';
import { makeIssue, type Issue } from './issues';
import {
  DEFAULT_SITE_LIST_ROUTE,
  DEFAULT_SITE_ROUTE,
  WILDCARD,
  isValidId,
  withDefaults,
  type ContextConfig,
  type ContextLayer,
  type SiteConfig,
  type SpaceConfig,
} from './model';

// =============================================================================
//  VALIDATION TOLÉRANTE — fonctions PURES, qui ne lèvent JAMAIS d'exception
//
//  S'applique à la configuration COMPLÈTE (après fusion et défauts). Chaque anomalie est CORRIGÉE de la façon la moins
//  destructrice possible et rapportée dans un `Issue` (docs/architecture-espace-site/06 §6). Les messages sont des clés de
//  traduction : l'administration les affiche dans l'onglet « Diagnostic ».
// =============================================================================

/** Schémas dangereux refusés dans les routes de configuration. */
const UNSAFE_ROUTE = /^\s*(javascript|data|vbscript):/i;
const isUnsafeRoute = (route: string): boolean => UNSAFE_ROUTE.test(route) || route.trim().startsWith('//');

/** Identifiants en double DANS UNE MÊME couche (la fusion garde le dernier : on le signale, elle ne dit rien). */
export function findDuplicateIds(layer: ContextLayer): Issue[] {
  const issues: Issue[] = [];
  const check = (kind: string, keys: string[]) => {
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const key of keys) {
      if (seen.has(key) && !reported.has(key)) {
        issues.push(makeIssue('DUPLICATE_ID', `${kind}:${key}`, { kind, id: key }));
        reported.add(key);
      }
      seen.add(key);
    }
  };
  check(
    'space',
    (layer.spaces ?? []).map((s) => s.id),
  );
  check(
    'site',
    (layer.sites?.items ?? []).map((s) => s.id),
  );
  check(
    'assignment',
    (layer.assignments ?? []).map((a) => a.contribution),
  );
  return issues;
}

function validateSpaces(spaces: SpaceConfig[], issues: Issue[]): SpaceConfig[] {
  const kept: SpaceConfig[] = [];
  for (const space of spaces) {
    if (!isValidId(space.id)) {
      issues.push(makeIssue('INVALID_ID', `space:${String(space.id)}`, { kind: 'space', id: String(space.id) }));
      continue;
    }
    if (space.name === '' && space.nameKey === '') {
      issues.push(makeIssue('MISSING_NAME', `space:${space.id}`, { kind: 'space', id: space.id }));
      kept.push({ ...space, name: space.id });
    } else {
      kept.push(space);
    }
  }
  return kept;
}

/** Références d'espaces d'un site : inconnues retirées ; plus aucune valide : retour à « tous ». */
function validateSiteSpaces(site: SiteConfig, knownSpaces: Set<string>, issues: Issue[]): string[] {
  if (site.spaces.includes(WILDCARD)) return [WILDCARD];
  const valid = site.spaces.filter((id) => knownSpaces.has(id));
  for (const id of site.spaces) {
    if (!knownSpaces.has(id))
      issues.push(makeIssue('UNKNOWN_SPACE_REFERENCE', `site:${site.id}`, { site: site.id, space: id }));
  }
  if (valid.length === 0) {
    issues.push(makeIssue('SITE_SPACES_RESET', `site:${site.id}`, { site: site.id }));
    return [WILDCARD];
  }
  return valid;
}

function validateSites(
  sites: SiteConfig[],
  knownSpaces: Set<string>,
  issues: Issue[],
  externalSiteIds: ReadonlySet<string> = new Set(),
): SiteConfig[] {
  const valid: SiteConfig[] = [];
  for (const site of sites) {
    if (!isValidId(site.id)) {
      issues.push(makeIssue('INVALID_ID', `site:${String(site.id)}`, { kind: 'site', id: String(site.id) }));
      continue;
    }
    valid.push(site);
  }

  // Arbre : on réutilise la correction existante (`site-tree.ts`) et on COMPARE les parents avant/après pour dire
  // pourquoi un site est devenu racine, de façon structurée.
  const tree = buildSiteTree(
    valid.map((site) => ({ id: site.id, name: site.name || site.id, parentId: site.parentId ?? undefined })),
  );
  const ids = new Set(valid.map((site) => site.id));

  return valid.map((site) => {
    const declaredParent = site.parentId;
    // Un parent déclaré par une app est valide : le registre (qui voit les deux sources) rattachera le site.
    const external = declaredParent !== null && !ids.has(declaredParent) && externalSiteIds.has(declaredParent);
    const effectiveParent = external ? declaredParent : (tree.parentOf.get(site.id) ?? null);
    if (declaredParent && declaredParent !== effectiveParent) {
      const code = declaredParent === site.id ? 'SELF_PARENT' : !ids.has(declaredParent) ? 'PARENT_NOT_FOUND' : 'CYCLE';
      issues.push(makeIssue(code, `site:${site.id}`, { site: site.id, parent: declaredParent }));
    }
    const needsName = site.name === '' && site.nameKey === '';
    if (needsName) issues.push(makeIssue('MISSING_NAME', `site:${site.id}`, { kind: 'site', id: site.id }));
    return {
      ...site,
      name: needsName ? site.id : site.name,
      parentId: effectiveParent,
      spaces: validateSiteSpaces(site, knownSpaces, issues),
    };
  });
}

function validateRoute(name: 'route' | 'listRoute', value: string, fallback: string, issues: Issue[]): string {
  if (!isUnsafeRoute(value)) return value;
  issues.push(makeIssue('UNSAFE_ROUTE', `sites.${name}`, { field: `sites.${name}` }, 'error'));
  return fallback;
}

/** Niveaux de contexte actifs : quand ils sont fournis, les INVARIANTS des entités par défaut sont garantis (`14` §3.2). */
export interface ValidationOptions {
  levels?: { spaces: boolean; sites: boolean };
  /**
   * Identifiants de sites déclarés par les apps (via `sites-registry-slot`) : un site de la configuration peut avoir
   * un tel site pour parent, ce n'est pas un « parent introuvable ».
   */
  externalSiteIds?: ReadonlySet<string>;
  /** Noms des entités par défaut (déploiement), pour réactiver l'entité système quand plus rien n'est activé. */
  defaultNames?: { space: string; site: string };
}

/** Premier élément activé, par `order` puis par position (stable) : l'élément de repli quand le défaut est inutilisable. */
function firstEnabled<T extends { enabled: boolean; order: number }>(items: T[]): T | undefined {
  return items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.enabled)
    .sort((a, b) => a.item.order - b.item.order || a.index - b.index)[0]?.item;
}

/** Réactive (ou ajoute) l'entité système quand plus aucun élément n'est activé : il en faut toujours au moins un. */
function ensureEnabled<T extends { id: string; enabled: boolean }>(items: T[], system: T): T[] {
  const existing = items.find((item) => item.id === system.id);
  if (existing) return items.map((item) => (item.id === system.id ? { ...item, enabled: true } : item));
  return [...items, system];
}

/** Le pointeur « défaut » doit désigner un élément existant et activé ; sinon repli sur le premier activé. Jamais vide. */
function resolveDefaultPointer<T extends { id: string; enabled: boolean; order: number }>(
  pointer: string,
  items: T[],
  kind: 'space' | 'site',
  issues: Issue[],
): string {
  const target = items.find((item) => item.id === pointer);
  if (pointer !== '' && !target) {
    issues.push(
      makeIssue(
        kind === 'space' ? 'UNKNOWN_DEFAULT_SPACE' : 'UNKNOWN_DEFAULT_SITE',
        kind === 'space' ? 'defaultSpaceId' : 'defaultSiteId',
        { [kind]: pointer },
      ),
    );
  } else if (target && !target.enabled) {
    issues.push(
      makeIssue(
        kind === 'space' ? 'DEFAULT_SPACE_DISABLED' : 'DEFAULT_SITE_DISABLED',
        kind === 'space' ? 'defaultSpaceId' : 'defaultSiteId',
        { [kind]: pointer },
      ),
    );
  } else if (target) {
    return pointer;
  }
  return firstEnabled(items)?.id ?? '';
}

/**
 * Valide et corrige une configuration complète. Ne lève jamais : toute anomalie est corrigée et rapportée.
 * Les listes sont des COPIES (l'entrée n'est jamais mutée).
 *
 * Avec `options.levels`, garantit les invariants des entités par défaut (`docs/architecture-espace-site/14` §3.2) :
 * au moins un Espace activé (un Site en mode `full`) et des pointeurs `defaultSpaceId` / `defaultSiteId` jamais vides.
 */
export function validateRuntimeConfig(
  config: ContextConfig,
  options: ValidationOptions = {},
): { config: ContextConfig; issues: Issue[] } {
  const issues: Issue[] = [];
  const { levels } = options;

  let spaces = validateSpaces(config.spaces, issues);
  if (levels?.spaces && !spaces.some((space) => space.enabled)) {
    issues.push(makeIssue('NO_ENABLED_SPACE', 'spaces', {}));
    spaces = ensureEnabled(
      spaces,
      withDefaults({
        spaces: [{ ...systemDefaultSpace(options.defaultNames?.space ?? ''), origin: 'system' as const }],
      }).spaces[0],
    );
  }
  const knownSpaces = new Set(spaces.map((space) => space.id));
  let sites = validateSites(config.sites.items, knownSpaces, issues, options.externalSiteIds);
  if (levels?.sites && !sites.some((site) => site.enabled)) {
    issues.push(makeIssue('NO_ENABLED_SITE', 'sites', {}));
    sites = ensureEnabled(
      sites,
      withDefaults({
        sites: { items: [{ ...systemDefaultSite(options.defaultNames?.site ?? ''), origin: 'system' as const }] },
      }).sites.items[0],
    );
  }

  let defaultSpaceId = config.defaultSpaceId;
  if (levels?.spaces) {
    defaultSpaceId = resolveDefaultPointer(defaultSpaceId, spaces, 'space', issues);
  } else if (defaultSpaceId !== '') {
    const target = spaces.find((space) => space.id === defaultSpaceId);
    if (!target) {
      issues.push(makeIssue('UNKNOWN_DEFAULT_SPACE', 'defaultSpaceId', { space: defaultSpaceId }));
      defaultSpaceId = '';
    } else if (!target.enabled) {
      issues.push(makeIssue('DEFAULT_SPACE_DISABLED', 'defaultSpaceId', { space: defaultSpaceId }));
      defaultSpaceId = '';
    }
  }
  const defaultSiteId = levels?.sites ? resolveDefaultPointer(config.defaultSiteId, sites, 'site', issues) : '';

  return {
    config: {
      ...config,
      spaces,
      defaultSpaceId,
      defaultSiteId,
      sites: {
        items: sites,
        route: validateRoute('route', config.sites.route, DEFAULT_SITE_ROUTE, issues),
        listRoute: validateRoute('listRoute', config.sites.listRoute, DEFAULT_SITE_LIST_ROUTE, issues),
      },
    },
    issues,
  };
}
