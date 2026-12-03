import { describe, expect, it } from 'vitest';
import { configSchema } from './config-schema';
import { CURRENT_SCHEMA_VERSION, DEFAULT_SITE_LIST_ROUTE, DEFAULT_SITE_ROUTE, ID_PATTERN } from './kernel/model';

/** Termes interdits dans le code livré (docs/architecture-espace-site/02 §4). */
const FORBIDDEN = /intranet|extranet|personnel|direction|\bdsi\b|\bdrh\b|srv-|workspace/i;

describe('schéma de configuration du contexte — aucune valeur en dur', () => {
  it('ne livre AUCUN espace ni site dans les défauts du schéma (les entités par défaut viennent du système)', () => {
    expect(configSchema.spaces._default).toEqual([]);
    expect(configSchema.defaultSpaceId._default).toBe('');
    expect(configSchema.defaultSiteId._default).toBe('');
    expect(configSchema.sites.items._default).toEqual([]);
    expect(configSchema.administration.spaceId._default).toBe('');
  });

  it('ne contient aucun terme interdit (valeurs par défaut, descriptions, exemples)', () => {
    expect(JSON.stringify(configSchema)).not.toMatch(FORBIDDEN);
  });

  it('reprend les gabarits de route du modèle (source unique)', () => {
    expect(configSchema.sites.route._default).toBe(DEFAULT_SITE_ROUTE);
    expect(configSchema.sites.listRoute._default).toBe(DEFAULT_SITE_LIST_ROUTE);
  });

  it('déclare la version du format courante', () => {
    expect(configSchema.schemaVersion._default).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('décrit chaque champ (descriptions rédigées, jamais vides)', () => {
    const missing: string[] = [];
    const walk = (node: unknown, path: string) => {
      if (typeof node !== 'object' || node === null) return;
      const record = node as Record<string, unknown>;
      if ('_type' in record && !(typeof record._description === 'string' && record._description.trim().length > 10)) {
        missing.push(path);
      }
      for (const [key, value] of Object.entries(record)) {
        if (key !== '_default') walk(value, `${path}.${key}`);
      }
    };
    walk(configSchema, 'configSchema');
    // Les `_elements` de tableaux de chaînes n'ont pas de description propre (la description est portée par le tableau).
    expect(missing.filter((path) => !path.endsWith('._elements'))).toEqual([]);
  });

  it('exige un identifiant pour chaque espace et chaque site (seul champ sans défaut)', () => {
    const spaceElement = configSchema.spaces._elements as Record<string, { _default?: unknown }>;
    const siteElement = configSchema.sites.items._elements as Record<string, { _default?: unknown }>;
    expect('_default' in spaceElement.id).toBe(false);
    expect('_default' in siteElement.id).toBe(false);
    for (const [key, field] of Object.entries(spaceElement)) if (key !== 'id') expect('_default' in field).toBe(true);
    for (const [key, field] of Object.entries(siteElement)) if (key !== 'id') expect('_default' in field).toBe(true);
  });

  it('un site appartient par défaut à tous les espaces, actif, à la racine', () => {
    const site = configSchema.sites.items._elements as Record<string, { _default?: unknown }>;
    expect(site.spaces._default).toEqual(['*']);
    expect(site.enabled._default).toBe(true);
    expect(site.parentId._default).toBe('');
  });

  it('un espace est actif par défaut, sans privilège requis', () => {
    const space = configSchema.spaces._elements as Record<string, { _default?: unknown }>;
    expect(space.enabled._default).toBe(true);
    expect(space.privileges._default).toEqual([]);
  });

  it('le motif d’identifiant du modèle est celui que la documentation du schéma annonce (slug)', () => {
    expect(ID_PATTERN.test('mon-espace')).toBe(true);
  });
});
