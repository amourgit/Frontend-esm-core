import { describe, expect, it } from 'vitest';
import { makeConfig } from '../test-utils/context-fixtures';
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_SITE_LIST_ROUTE,
  DEFAULT_SITE_ROUTE,
  ID_PATTERN,
  isValidId,
  migrateToCurrent,
  normalizeLayer,
  withDefaults,
} from './model';

describe('identifiants (slug)', () => {
  it.each(['a', 'espace-a', 'site_1', 'a1', '0abc', 'x'.repeat(64)])('« %s » est valide', (id) => {
    expect(isValidId(id)).toBe(true);
  });

  it.each(['', 'A', 'Espace', 'a b', '-abc', '_abc', 'a.b', 'é', 'x'.repeat(65), '*'])('« %s » est invalide', (id) => {
    expect(isValidId(id)).toBe(false);
  });

  it.each([undefined, null, 12, {}, ['a']])('refuse la valeur non textuelle %j', (value) => {
    expect(isValidId(value)).toBe(false);
  });

  it('expose le motif', () => {
    expect(ID_PATTERN.test('ok-1')).toBe(true);
  });
});

describe('migrateToCurrent — version du format', () => {
  it('traite l’absence de schemaVersion comme la version 1 et la pose', () => {
    const result = migrateToCurrent({ spaces: [] });
    expect(result).toEqual({ ok: true, config: { spaces: [], schemaVersion: CURRENT_SCHEMA_VERSION } });
  });

  it('est l’identité sur la version courante (sans muter l’entrée)', () => {
    const input = { schemaVersion: 1, defaultSpaceId: 'espace-a' };
    const result = migrateToCurrent(input);
    expect(result).toEqual({ ok: true, config: { schemaVersion: 1, defaultSpaceId: 'espace-a' } });
    expect(input).toEqual({ schemaVersion: 1, defaultSpaceId: 'espace-a' });
  });

  it('refuse une version PLUS RÉCENTE que celle du code (jamais « réparée » au hasard)', () => {
    expect(migrateToCurrent({ schemaVersion: CURRENT_SCHEMA_VERSION + 1 })).toEqual({
      ok: false,
      error: 'SCHEMA_TOO_NEW',
    });
  });

  it.each([0, -1, 1.5, '1', null, NaN])('refuse la version invalide %j', (schemaVersion) => {
    expect(migrateToCurrent({ schemaVersion })).toEqual({ ok: false, error: 'INVALID_VERSION' });
  });

  it.each([null, undefined, 'texte', 42, [], true])('refuse une entrée qui n’est pas un objet : %j', (raw) => {
    expect(migrateToCurrent(raw)).toEqual({ ok: false, error: 'NOT_AN_OBJECT' });
  });

  it('enchaîne les migrations dans l’ordre, de la version déclarée à la version courante', () => {
    const calls: string[] = [];
    const migrations = {
      1: (c: Record<string, unknown>) => (calls.push('1→2'), { ...c, a: 1 }),
      2: (c: Record<string, unknown>) => (calls.push('2→3'), { ...c, b: 2 }),
    };
    expect(migrateToCurrent({ schemaVersion: 1 }, { currentVersion: 3, migrations })).toEqual({
      ok: true,
      config: { schemaVersion: 3, a: 1, b: 2 },
    });
    expect(calls).toEqual(['1→2', '2→3']);
    // Départ en cours de chaîne : seules les migrations restantes s'appliquent.
    calls.length = 0;
    migrateToCurrent({ schemaVersion: 2 }, { currentVersion: 3, migrations });
    expect(calls).toEqual(['2→3']);
  });

  it('échoue proprement si un maillon de la chaîne manque', () => {
    expect(migrateToCurrent({ schemaVersion: 1 }, { currentVersion: 2, migrations: {} })).toEqual({
      ok: false,
      error: 'INVALID_VERSION',
    });
  });
});

describe('normalizeLayer — forme d’une couche', () => {
  it('rend une couche vide pour une entrée vide ou absente, sans problème', () => {
    expect(normalizeLayer(undefined)).toEqual({ layer: {}, issues: [] });
    expect(normalizeLayer(null)).toEqual({ layer: {}, issues: [] });
    expect(normalizeLayer({})).toEqual({ layer: {}, issues: [] });
  });

  it('signale (erreur) une entrée qui n’est pas un objet, sans lever', () => {
    const { layer, issues } = normalizeLayer('n’importe quoi');
    expect(layer).toEqual({});
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ code: 'MALFORMED_FIELD', severity: 'error', target: 'config' });
  });

  it('N’INVENTE RIEN : un champ absent reste absent (la couche n’a pas d’avis)', () => {
    const { layer } = normalizeLayer({ spaces: [{ id: 'espace-a' }] });
    expect(layer.spaces).toEqual([{ id: 'espace-a' }]);
    expect(layer).not.toHaveProperty('defaultSpaceId');
    expect(layer).not.toHaveProperty('sites');
    expect(layer).not.toHaveProperty('selectors');
  });

  it('conserve une configuration complète de test à l’identique', () => {
    const config = makeConfig();
    const { layer, issues } = normalizeLayer(config);
    expect(issues).toEqual([]);
    expect(layer.spaces?.map((s) => s.id)).toEqual(['espace-a', 'espace-b']);
    expect(layer.sites?.items).toHaveLength(5);
    expect(layer.sites?.route).toBe(config.sites.route);
    expect(layer.selectors).toEqual({ showSpaces: true, showSites: true });
  });

  it('écarte les champs de mauvais type (ils restent absents) sans lever', () => {
    const { layer } = normalizeLayer({
      defaultSpaceId: 12,
      spaces: [{ id: 'espace-a', name: 7, order: 'x', enabled: 'oui', privileges: 'p', icon: null }],
      selectors: { showSpaces: 'true' },
    });
    expect(layer.spaces).toEqual([{ id: 'espace-a' }]);
    expect(layer).not.toHaveProperty('defaultSpaceId');
    expect(layer.selectors).toEqual({});
  });

  it('écarte les nombres non finis', () => {
    const { layer } = normalizeLayer({
      spaces: [
        { id: 'a', order: Infinity },
        { id: 'b', order: NaN },
      ],
    });
    expect(layer.spaces).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('ignore les éléments sans identifiant texte et les signale (un élément mal formé n’emporte pas les autres)', () => {
    const { layer, issues } = normalizeLayer({
      spaces: [{ id: 'espace-a' }, null, 'x', { name: 'sans id' }, { id: 5 }],
      sites: { items: [{ id: 'site-1' }, []] },
      assignments: [{ contribution: 'm/e' }, { contribution: '  ' }, {}],
    });
    expect(layer.spaces?.map((s) => s.id)).toEqual(['espace-a']);
    expect(layer.sites?.items?.map((s) => s.id)).toEqual(['site-1']);
    expect(layer.assignments?.map((a) => a.contribution)).toEqual(['m/e']);
    expect(issues.map((i) => i.target)).toEqual([
      'space:#1',
      'space:#2',
      'space:#3',
      'space:#4',
      'site:#1',
      'assignment:#1',
      'assignment:#2',
    ]);
    expect(issues.every((i) => i.code === 'MALFORMED_ITEM')).toBe(true);
  });

  it('signale une liste qui n’est pas un tableau, et la laisse absente', () => {
    const { layer, issues } = normalizeLayer({ spaces: { id: 'a' }, sites: { items: 'x' }, assignments: 3 });
    expect(layer).not.toHaveProperty('spaces');
    expect(layer.sites).toEqual({});
    expect(layer).not.toHaveProperty('assignments');
    expect(issues.map((i) => i.target)).toEqual(['spaces', 'sites.items', 'assignments']);
    expect(issues.every((i) => i.code === 'MALFORMED_FIELD')).toBe(true);
  });

  it('signale un bloc `sites` qui n’est pas un objet', () => {
    const { layer, issues } = normalizeLayer({ sites: [] });
    expect(layer).not.toHaveProperty('sites');
    expect(issues).toHaveLength(1);
  });

  it('ne retient que les valeurs de portée connues', () => {
    const { layer } = normalizeLayer({
      assignments: [
        { contribution: 'a', sitesScope: 'self' },
        { contribution: 'b', sitesScope: 'subtree' },
        { contribution: 'c', sitesScope: 'ailleurs' },
      ],
    });
    expect(layer.assignments?.map((a) => a.sitesScope)).toEqual(['self', 'subtree', undefined]);
  });

  it('distingue `parentId: null` (racine explicite) de l’absence de parentId', () => {
    const { layer } = normalizeLayer({
      sites: { items: [{ id: 'a', parentId: null }, { id: 'b' }, { id: 'c', parentId: 'a' }] },
    });
    expect(layer.sites?.items?.[0]).toHaveProperty('parentId', null);
    expect(layer.sites?.items?.[1]).not.toHaveProperty('parentId');
    expect(layer.sites?.items?.[2]).toHaveProperty('parentId', 'a');
  });

  it('ne retient que les chaînes d’un tableau de chaînes', () => {
    const { layer } = normalizeLayer({ sites: { items: [{ id: 'a', spaces: ['espace-a', 3, null, '*'] }] } });
    expect(layer.sites?.items?.[0].spaces).toEqual(['espace-a', '*']);
  });

  describe('champs inconnus conservés (export sans perte)', () => {
    it('au niveau de la couche, des espaces et des sites', () => {
      const { layer } = normalizeLayer({
        futur: { a: 1 },
        spaces: [{ id: 'a', couleur: 'bleu' }],
        sites: { items: [{ id: 's', badge: 3 }] },
      });
      expect(layer.extra).toEqual({ futur: { a: 1 } });
      expect(layer.spaces?.[0].extra).toEqual({ couleur: 'bleu' });
      expect(layer.sites?.items?.[0].extra).toEqual({ badge: 3 });
    });

    it('ne conserve JAMAIS les clés dangereuses (pollution de prototype)', () => {
      const raw = JSON.parse(
        '{"__proto__":{"polluted":true},"constructor":1,"prototype":2,"ok":1,"spaces":[{"id":"a","__proto__":{"x":1},"constructor":2}]}',
      );
      const { layer } = normalizeLayer(raw);
      expect(layer.extra).toEqual({ ok: 1 });
      expect(layer.spaces?.[0]).toEqual({ id: 'a' });
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });

    it('ne traite pas `meta` (bloc descriptif d’un gabarit) comme un champ inconnu', () => {
      expect(normalizeLayer({ meta: { name: 'gabarit' } }).layer).toEqual({});
    });
  });

  it('ne mute pas l’entrée', () => {
    const raw = makeConfig();
    const snapshot = JSON.parse(JSON.stringify(raw));
    normalizeLayer(raw);
    expect(raw).toEqual(snapshot);
  });
});

describe('withDefaults — configuration complète', () => {
  it('une couche vide donne une configuration sans aucune structure (les entités par défaut viennent du système, pas des défauts)', () => {
    expect(withDefaults({})).toEqual({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      spaces: [],
      defaultSpaceId: '',
      defaultSiteId: '',
      sites: { items: [], route: DEFAULT_SITE_ROUTE, listRoute: DEFAULT_SITE_LIST_ROUTE },
      selectors: { showSpaces: true, showSites: true },
      administration: { spaceId: '' },
      assignments: [],
      extra: {},
    });
  });

  it('applique les défauts aux espaces (activé, ordre 0, textes vides)', () => {
    expect(withDefaults({ spaces: [{ id: 'espace-a' }] }).spaces[0]).toEqual({
      id: 'espace-a',
      name: '',
      nameKey: '',
      subtitle: '',
      icon: '',
      order: 0,
      enabled: true,
      privileges: [],
      origin: 'config',
      extra: {},
    });
  });

  it('applique les défauts aux sites : racine, tous les espaces, activé', () => {
    const [site] = withDefaults({ sites: { items: [{ id: 'site-1' }] } }).sites.items;
    expect(site).toMatchObject({ id: 'site-1', parentId: null, spaces: ['*'], enabled: true, order: 0, name: '' });
  });

  it('traite un parentId vide comme une racine et une liste d’espaces vide comme « tous »', () => {
    const [site] = withDefaults({ sites: { items: [{ id: 'a', parentId: '', spaces: [] }] } }).sites.items;
    expect(site.parentId).toBeNull();
    expect(site.spaces).toEqual(['*']);
  });

  it('respecte ce que la couche définit', () => {
    const config = withDefaults({
      defaultSpaceId: 'espace-b',
      spaces: [{ id: 'espace-b', name: 'Espace B', enabled: false, order: 4 }],
      sites: {
        items: [{ id: 's', parentId: 'p', spaces: ['espace-b'], enabled: false }],
        route: '/r/{siteId}',
        listRoute: '/r',
      },
      selectors: { showSpaces: false },
      administration: { spaceId: 'espace-b' },
      assignments: [{ contribution: 'm/e', spaces: ['espace-b'] }],
    });
    expect(config.defaultSpaceId).toBe('espace-b');
    expect(config.spaces[0]).toMatchObject({ name: 'Espace B', enabled: false, order: 4 });
    expect(config.sites.items[0]).toMatchObject({ parentId: 'p', spaces: ['espace-b'], enabled: false });
    expect(config.sites.route).toBe('/r/{siteId}');
    expect(config.selectors).toEqual({ showSpaces: false, showSites: true });
    expect(config.administration.spaceId).toBe('espace-b');
    expect(config.assignments).toEqual([
      { contribution: 'm/e', spaces: ['espace-b'], enabled: true, origin: 'config' },
    ]);
  });

  it('conserve une route VIDE explicite (« le choix ne navigue pas ») au lieu de la remplacer par le défaut', () => {
    const { sites } = withDefaults({ sites: { route: '', listRoute: '' } });
    expect(sites.route).toBe('');
    expect(sites.listRoute).toBe('');
    expect(withDefaults({}).sites.route).toBe(DEFAULT_SITE_ROUTE);
  });

  it('attribue l’origine « config » par défaut, ou celle posée par la fusion', () => {
    const config = withDefaults({
      spaces: [{ id: 'a' }, { id: 'b', origin: 'preset' }],
      sites: { items: [{ id: 's', origin: 'app:@x/y' }] },
      assignments: [{ contribution: 'm/e', origin: 'admin' }],
    });
    expect(config.spaces.map((s) => s.origin)).toEqual(['config', 'preset']);
    expect(config.sites.items[0].origin).toBe('app:@x/y');
    expect(config.assignments[0].origin).toBe('admin');
  });

  it('ne partage pas de tableaux mutables entre deux appels', () => {
    const first = withDefaults({ spaces: [{ id: 'a' }] });
    first.spaces[0].privileges.push('x');
    expect(withDefaults({ spaces: [{ id: 'a' }] }).spaces[0].privileges).toEqual([]);
  });

  it('un aller-retour normalizeLayer → withDefaults conserve la configuration de test', () => {
    const config = makeConfig();
    const complete = withDefaults(normalizeLayer(config).layer);
    expect(complete.spaces.map((s) => s.id)).toEqual(['espace-a', 'espace-b']);
    expect(complete.sites.items.find((s) => s.id === 'site-2')?.spaces).toEqual(['espace-a']);
    expect(complete.sites.items.find((s) => s.id === 'site-1-1')?.parentId).toBe('site-1');
  });
});
