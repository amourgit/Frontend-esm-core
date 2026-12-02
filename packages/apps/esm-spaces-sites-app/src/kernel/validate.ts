import { buildSiteTree } from '../sites/site-tree';
import { makeIssue, type Issue } from './issues';
import {
  DEFAULT_SITE_LIST_ROUTE,
  DEFAULT_SITE_ROUTE,
  WILDCARD,
  isValidId,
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

function validateSites(sites: SiteConfig[], knownSpaces: Set<string>, issues: Issue[]): SiteConfig[] {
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
    const effectiveParent = tree.parentOf.get(site.id) ?? null;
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

/**
 * Valide et corrige une configuration complète. Ne lève jamais : toute anomalie est corrigée et rapportée.
 * Les listes sont des COPIES (l'entrée n'est jamais mutée).
 */
export function validateRuntimeConfig(config: ContextConfig): { config: ContextConfig; issues: Issue[] } {
  const issues: Issue[] = [];

  const spaces = validateSpaces(config.spaces, issues);
  const knownSpaces = new Set(spaces.map((space) => space.id));
  const sites = validateSites(config.sites.items, knownSpaces, issues);

  let defaultSpaceId = config.defaultSpaceId;
  if (defaultSpaceId !== '') {
    const target = spaces.find((space) => space.id === defaultSpaceId);
    if (!target) {
      issues.push(makeIssue('UNKNOWN_DEFAULT_SPACE', 'defaultSpaceId', { space: defaultSpaceId }));
      defaultSpaceId = '';
    } else if (!target.enabled) {
      issues.push(makeIssue('DEFAULT_SPACE_DISABLED', 'defaultSpaceId', { space: defaultSpaceId }));
      defaultSpaceId = '';
    }
  }

  return {
    config: {
      ...config,
      spaces,
      defaultSpaceId,
      sites: {
        items: sites,
        route: validateRoute('route', config.sites.route, DEFAULT_SITE_ROUTE, issues),
        listRoute: validateRoute('listRoute', config.sites.listRoute, DEFAULT_SITE_LIST_ROUTE, issues),
      },
    },
    issues,
  };
}
