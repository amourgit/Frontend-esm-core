import { describe, expect, it } from 'vitest';
import { makeConfig } from '../test-utils/context-fixtures';
import { DEFAULT_SITE_LIST_ROUTE, DEFAULT_SITE_ROUTE, normalizeLayer, withDefaults, type ContextConfig } from './model';
import { findDuplicateIds, validateRuntimeConfig } from './validate';

const build = (raw: unknown): ContextConfig => withDefaults(normalizeLayer(raw).layer);
const codes = (issues: Array<{ code: string }>) => issues.map((i) => i.code);

describe('validateRuntimeConfig — configuration saine', () => {
  it('ne rapporte rien et ne change rien sur la configuration de test', () => {
    const config = build(makeConfig());
    const { config: validated, issues } = validateRuntimeConfig(config);
    expect(issues).toEqual([]);
    expect(validated.spaces.map((s) => s.id)).toEqual(['espace-a', 'espace-b']);
    expect(validated.sites.items.map((s) => s.id)).toEqual(['site-1', 'site-1-1', 'site-1-1-1', 'site-2', 'site-3']);
    expect(validated.sites.items.find((s) => s.id === 'site-2')?.spaces).toEqual(['espace-a']);
  });

  it('accepte la configuration vide (zéro espace, zéro site)', () => {
    const { config, issues } = validateRuntimeConfig(build({}));
    expect(issues).toEqual([]);
    expect(config.spaces).toEqual([]);
    expect(config.sites.items).toEqual([]);
  });

  it('ne mute jamais l’entrée', () => {
    const config = build({
      spaces: [{ id: 'A' }, { id: 'a' }],
      sites: { items: [{ id: 's', parentId: 'inconnu', name: 'S' }] },
    });
    const snapshot = JSON.parse(JSON.stringify(config));
    validateRuntimeConfig(config);
    expect(config).toEqual(snapshot);
  });
});

describe('validateRuntimeConfig — identifiants', () => {
  it('ignore un espace ou un site à l’identifiant invalide, et le signale', () => {
    const { config, issues } = validateRuntimeConfig(
      build({
        spaces: [
          { id: 'Espace A', name: 'x' },
          { id: 'espace-b', name: 'B' },
        ],
        sites: {
          items: [
            { id: 'SITE', name: 'x' },
            { id: 'site-1', name: 'S1' },
          ],
        },
      }),
    );
    expect(config.spaces.map((s) => s.id)).toEqual(['espace-b']);
    expect(config.sites.items.map((s) => s.id)).toEqual(['site-1']);
    expect(issues.filter((i) => i.code === 'INVALID_ID').map((i) => i.target)).toEqual(['space:Espace A', 'site:SITE']);
  });

  it('signale les doublons d’une même couche (la fusion garde le dernier)', () => {
    const layer = normalizeLayer({
      spaces: [{ id: 'a' }, { id: 'b' }, { id: 'a' }, { id: 'a' }],
      sites: { items: [{ id: 's' }, { id: 's' }] },
      assignments: [{ contribution: 'm/e' }, { contribution: 'm/e' }],
    }).layer;
    const issues = findDuplicateIds(layer);
    expect(codes(issues)).toEqual(['DUPLICATE_ID', 'DUPLICATE_ID', 'DUPLICATE_ID']);
    expect(issues.map((i) => i.target)).toEqual(['space:a', 'site:s', 'assignment:m/e']);
  });

  it('ne signale pas de doublon quand les identifiants sont distincts', () => {
    expect(findDuplicateIds(normalizeLayer(makeConfig()).layer)).toEqual([]);
  });
});

describe('validateRuntimeConfig — arbre des sites', () => {
  it('rattache à la racine un site dont le parent est introuvable', () => {
    const { config, issues } = validateRuntimeConfig(
      build({ sites: { items: [{ id: 's', name: 'S', parentId: 'inconnu' }] } }),
    );
    expect(config.sites.items[0].parentId).toBeNull();
    expect(issues).toEqual([
      expect.objectContaining({ code: 'PARENT_NOT_FOUND', target: 'site:s', params: { site: 's', parent: 'inconnu' } }),
    ]);
  });

  it('accepte un parent déclaré par une app (identifiant externe connu) sans le rattacher à la racine', () => {
    const config = build({ sites: { items: [{ id: 's', name: 'S', parentId: 'site-d-app' }] } });
    const { config: validated, issues } = validateRuntimeConfig(config, { externalSiteIds: new Set(['site-d-app']) });
    expect(validated.sites.items[0].parentId).toBe('site-d-app');
    expect(issues).toEqual([]);
  });

  it('fait d’un site son propre parent une racine', () => {
    const { config, issues } = validateRuntimeConfig(
      build({ sites: { items: [{ id: 's', name: 'S', parentId: 's' }] } }),
    );
    expect(config.sites.items[0].parentId).toBeNull();
    expect(codes(issues)).toEqual(['SELF_PARENT']);
  });

  it('rompt un cycle direct (a → b → a) et le signale une seule fois', () => {
    const { config, issues } = validateRuntimeConfig(
      build({
        sites: {
          items: [
            { id: 'a', name: 'A', parentId: 'b' },
            { id: 'b', name: 'B', parentId: 'a' },
          ],
        },
      }),
    );
    const roots = config.sites.items.filter((s) => s.parentId === null);
    expect(roots).toHaveLength(1);
    expect(codes(issues)).toEqual(['CYCLE']);
  });

  it('rompt un cycle long (a → b → c → a)', () => {
    const { config, issues } = validateRuntimeConfig(
      build({
        sites: {
          items: [
            { id: 'a', name: 'A', parentId: 'c' },
            { id: 'b', name: 'B', parentId: 'a' },
            { id: 'c', name: 'C', parentId: 'b' },
          ],
        },
      }),
    );
    expect(config.sites.items.filter((s) => s.parentId === null)).toHaveLength(1);
    expect(codes(issues)).toEqual(['CYCLE']);
  });

  it('conserve un parent valide', () => {
    const { config, issues } = validateRuntimeConfig(build(makeConfig()));
    expect(config.sites.items.find((s) => s.id === 'site-1-1')?.parentId).toBe('site-1');
    expect(issues).toEqual([]);
  });

  it('tient sur une chaîne de 5 000 niveaux (aucune récursion)', () => {
    const items = Array.from({ length: 5000 }, (_, i) => ({
      id: `s-${i}`,
      name: `S${i}`,
      parentId: i === 0 ? '' : `s-${i - 1}`,
    }));
    const { config, issues } = validateRuntimeConfig(build({ sites: { items } }));
    expect(issues).toEqual([]);
    expect(config.sites.items).toHaveLength(5000);
  });
});

describe('validateRuntimeConfig — espace par défaut', () => {
  it('retombe sur « premier espace » (vide) quand il est inconnu, et le signale', () => {
    const { config, issues } = validateRuntimeConfig(
      build({ spaces: [{ id: 'a', name: 'A' }], defaultSpaceId: 'inconnu' }),
    );
    expect(config.defaultSpaceId).toBe('');
    expect(codes(issues)).toEqual(['UNKNOWN_DEFAULT_SPACE']);
  });

  it('retombe aussi quand l’espace par défaut est désactivé', () => {
    const { config, issues } = validateRuntimeConfig(
      build({
        spaces: [
          { id: 'a', name: 'A', enabled: false },
          { id: 'b', name: 'B' },
        ],
        defaultSpaceId: 'a',
      }),
    );
    expect(config.defaultSpaceId).toBe('');
    expect(codes(issues)).toEqual(['DEFAULT_SPACE_DISABLED']);
  });

  it('garde un espace par défaut valide, sans rien signaler ; vide = aucun avis, sans signalement', () => {
    expect(
      validateRuntimeConfig(build({ spaces: [{ id: 'a', name: 'A' }], defaultSpaceId: 'a' })).config.defaultSpaceId,
    ).toBe('a');
    expect(validateRuntimeConfig(build({ spaces: [{ id: 'a', name: 'A' }] })).issues).toEqual([]);
  });
});

describe('validateRuntimeConfig — appartenance des sites aux espaces', () => {
  const withSpaces = (siteSpaces: string[]) =>
    build({
      spaces: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      sites: { items: [{ id: 's', name: 'S', spaces: siteSpaces }] },
    });

  it('retire les références inconnues et le signale', () => {
    const { config, issues } = validateRuntimeConfig(withSpaces(['a', 'inconnu']));
    expect(config.sites.items[0].spaces).toEqual(['a']);
    expect(issues).toEqual([
      expect.objectContaining({ code: 'UNKNOWN_SPACE_REFERENCE', params: { site: 's', space: 'inconnu' } }),
    ]);
  });

  it('revient à « tous » quand plus aucune référence n’est valide, et le signale', () => {
    const { config, issues } = validateRuntimeConfig(withSpaces(['x', 'y']));
    expect(config.sites.items[0].spaces).toEqual(['*']);
    expect(codes(issues)).toEqual(['UNKNOWN_SPACE_REFERENCE', 'UNKNOWN_SPACE_REFERENCE', 'SITE_SPACES_RESET']);
  });

  it('le joker « * » l’emporte, sans signalement', () => {
    const { config, issues } = validateRuntimeConfig(withSpaces(['*', 'inconnu']));
    expect(config.sites.items[0].spaces).toEqual(['*']);
    expect(issues).toEqual([]);
  });

  it('une référence à un espace DÉSACTIVÉ reste valide (il existe)', () => {
    const config = build({
      spaces: [{ id: 'a', name: 'A', enabled: false }],
      sites: { items: [{ id: 's', name: 'S', spaces: ['a'] }] },
    });
    const { config: validated, issues } = validateRuntimeConfig(config);
    expect(validated.sites.items[0].spaces).toEqual(['a']);
    expect(issues).toEqual([]);
  });
});

describe('validateRuntimeConfig — noms', () => {
  it('prend l’identifiant comme nom quand ni `name` ni `nameKey` n’existent, et le signale', () => {
    const { config, issues } = validateRuntimeConfig(build({ spaces: [{ id: 'a' }], sites: { items: [{ id: 's' }] } }));
    expect(config.spaces[0].name).toBe('a');
    expect(config.sites.items[0].name).toBe('s');
    expect(codes(issues)).toEqual(['MISSING_NAME', 'MISSING_NAME']);
  });

  it('ne dit rien quand une clé de traduction tient lieu de nom', () => {
    const { issues } = validateRuntimeConfig(
      build({ spaces: [{ id: 'a', nameKey: 'cle' }], sites: { items: [{ id: 's', nameKey: 'cle' }] } }),
    );
    expect(issues).toEqual([]);
  });
});

describe('validateRuntimeConfig — routes', () => {
  it.each(['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'vbscript:x', '//evil.example/x'])(
    'refuse la route dangereuse « %s » (défaut utilisé, erreur signalée)',
    (route) => {
      const { config, issues } = validateRuntimeConfig(build({ sites: { route, listRoute: route } }));
      expect(config.sites.route).toBe(DEFAULT_SITE_ROUTE);
      expect(config.sites.listRoute).toBe(DEFAULT_SITE_LIST_ROUTE);
      expect(issues.map((i) => [i.code, i.severity, i.target])).toEqual([
        ['UNSAFE_ROUTE', 'error', 'sites.route'],
        ['UNSAFE_ROUTE', 'error', 'sites.listRoute'],
      ]);
    },
  );

  it.each(['${egenSpaBase}/sites/{siteId}', '/sites/{siteId}', 'sites/{siteId}', ''])(
    'accepte la route « %s »',
    (route) => {
      const { config, issues } = validateRuntimeConfig(build({ sites: { route } }));
      expect(config.sites.route).toBe(route);
      expect(issues).toEqual([]);
    },
  );
});

describe('validateRuntimeConfig — ne lève JAMAIS, même sur des entrées absurdes', () => {
  const absurd: unknown[] = [
    null,
    undefined,
    42,
    'texte',
    [],
    [1, 2, 3],
    { spaces: 'x', sites: 5, selectors: [], administration: null, assignments: {} },
    {
      spaces: [null, 3, 'a', [], { id: {} }, { id: 'ok', name: [] }],
      sites: { items: [null, { id: 'a', parentId: 7 }, { id: 'b', parentId: [] }] },
    },
    { spaces: [{ id: 'a', privileges: [1, null, {}] }], defaultSpaceId: { x: 1 } },
    JSON.parse('{"__proto__":{"x":1},"spaces":[{"id":"a","__proto__":{"y":2}}]}'),
    {
      sites: {
        route: 5,
        listRoute: null,
        items: [
          { id: 'a', parentId: 'a' },
          { id: 'a', parentId: 'a' },
        ],
      },
    },
  ];

  it.each(absurd.map((value, index) => [index, value]))('entrée absurde n° %i', (_index, value) => {
    expect(() => validateRuntimeConfig(build(value))).not.toThrow();
    const { config } = validateRuntimeConfig(build(value));
    expect(Array.isArray(config.spaces)).toBe(true);
    expect(Array.isArray(config.sites.items)).toBe(true);
  });

  it('reste déterministe sur 300 configurations pseudo-aléatoires (graine fixe)', () => {
    let seed = 12345;
    const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const pick = <T>(values: T[]): T => values[Math.floor(rand() * values.length)];
    const ids = ['a', 'b', 'c', 'D', '', 'x y', 'site-1', 'site_2', '*'];
    for (let run = 0; run < 300; run++) {
      const raw = {
        spaces: Array.from({ length: Math.floor(rand() * 4) }, () => ({
          id: pick(ids),
          name: pick(['', 'N']),
          enabled: pick([true, false, 'x']),
        })),
        defaultSpaceId: pick(ids),
        sites: {
          route: pick(['', '/r', 'javascript:x', 5]),
          items: Array.from({ length: Math.floor(rand() * 7) }, () => ({
            id: pick(ids),
            parentId: pick(ids),
            spaces: [pick(ids), pick(ids)],
          })),
        },
      };
      expect(() => validateRuntimeConfig(build(raw))).not.toThrow();
      expect(JSON.stringify(validateRuntimeConfig(build(raw)))).toBe(JSON.stringify(validateRuntimeConfig(build(raw))));
    }
  });
});
