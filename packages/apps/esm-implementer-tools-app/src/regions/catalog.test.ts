import { describe, expect, it } from 'vitest';
import { createRegionSystem, memoryRegionPersistence, type RegionSystemState } from '@egen-civitas/esm-framework';
import { buildCatalog, filterCatalog, isGroupRegionId, sourceKind } from './catalog';

function build(state?: Partial<RegionSystemState>) {
  const system = createRegionSystem({
    persistence: memoryRegionPersistence(),
    name: `catalog-${Math.random()}`,
    matches: () => false,
  });
  system.propose('layout', {
    regions: {
      page: {},
      'page.rail-gauche': { parent: 'page', order: 10, name: 'Rail gauche' },
      'page.rail-gauche.groupe.haut': { parent: 'page.rail-gauche', order: 10 },
      'page.rail-gauche.groupe.bas': { parent: 'page.rail-gauche', order: 20 },
      'page.cachee': { parent: 'page', order: 30, visibility: { rule: { role: 'admin' } } },
    },
  });
  system.propose(
    '@egen/esm-annuaire-app',
    { elements: { 'rail.option.a': { parent: 'page.rail-gauche.groupe.haut', order: 20 } } },
    10,
  );
  system.setElements(
    [{ id: 'rail.option.a', label: 'Annuaire', region: 'page.rail-gauche.groupe.haut', order: 20 }],
    'rails',
  );
  system.setElements(
    [{ id: 'rail.option.b', label: 'Recherche', region: 'page.rail-gauche.groupe.haut', order: 30 }],
    'rails-b',
  );
  const merged = { ...system.store.getState(), ...state } as RegionSystemState;
  return buildCatalog(merged, system.resolve({ includeHidden: true }, merged), system.resolve({}, merged));
}

const find = (catalog: ReturnType<typeof build>, id: string) => catalog.entries.find((entry) => entry.id === id)!;

describe('catalogue des régions', () => {
  it('liste régions, groupes et options avec leur chemin et leur nature', () => {
    const catalog = build();
    expect(catalog.entries.map((e) => e.id)).toEqual(
      expect.arrayContaining(['page', 'page.rail-gauche', 'page.rail-gauche.groupe.haut', 'rail.option.a']),
    );
    expect(find(catalog, 'page.rail-gauche.groupe.haut')).toMatchObject({
      kind: 'region',
      group: true,
      parent: 'page.rail-gauche',
      path: ['page', 'page.rail-gauche'],
      depth: 2,
    });
    expect(find(catalog, 'rail.option.a')).toMatchObject({ kind: 'element', name: 'Annuaire', group: false });
    expect(catalog.counts.groups).toBe(2);
    expect(catalog.counts.elements).toBe(2);
  });

  it('indique qui a posé chaque nœud : la proposition la plus forte qui fixe le parent', () => {
    const entry = find(build(), 'rail.option.a');
    expect(entry.origins.map((o) => o.kind)).toEqual(['declaration', 'app']);
    expect(entry.placedBy).toMatchObject({
      source: '@egen/esm-annuaire-app',
      kind: 'app',
      parent: 'page.rail-gauche.groupe.haut',
    });
    expect(entry.orderedBy).toMatchObject({ source: '@egen/esm-annuaire-app', order: 20 });
  });

  it('un élément seulement déclaré est placé par sa déclaration', () => {
    const entry = find(build(), 'rail.option.b');
    expect(entry.placedBy).toMatchObject({ kind: 'declaration', source: 'rails-b' });
  });

  it('une couche de configuration l’emporte sur les propositions et est nommée', () => {
    const catalog = build({
      context: { user: 'kim' },
      records: {
        'user:kim': {
          version: 1,
          at: '2026-12-21',
          document: {
            regions: {},
            screens: {},
            elements: { 'rail.option.a': { parent: 'page.rail-gauche.groupe.bas' } },
          },
        },
      },
    });
    const entry = find(catalog, 'rail.option.a');
    expect(entry.placedBy).toMatchObject({ source: 'user:kim', kind: 'user', parent: 'page.rail-gauche.groupe.bas' });
    expect(entry.origins.at(-1)!.fields).toEqual(['parent']);
    expect(catalog.layers).toEqual(['user:kim']);
  });

  it('une région à règle non satisfaite est signalée comme écartée', () => {
    const catalog = build();
    expect(find(catalog, 'page.cachee').filtered).toBe(true);
    expect(find(catalog, 'page.rail-gauche').filtered).toBe(false);
    expect(catalog.counts.filtered).toBeGreaterThanOrEqual(1);
  });

  it('filtre par id, nom ou source', () => {
    const { entries } = build();
    expect(filterCatalog(entries, 'annuaire').map((e) => e.id)).toContain('rail.option.a');
    expect(filterCatalog(entries, 'groupe.bas').map((e) => e.id)).toContain('page.rail-gauche.groupe.bas');
    expect(filterCatalog(entries, '').length).toBe(entries.length);
  });

  it('reconnaît les groupes et la nature des sources', () => {
    expect(isGroupRegionId('page.zone-gauche.groupe.compartiments')).toBe(true);
    expect(isGroupRegionId('page.groupes')).toBe(false);
    expect(sourceKind('organization:acme')).toBe('organization');
    expect(sourceKind('dimension:site-1')).toBe('dimension');
    expect(sourceKind('jsx:item:x')).toBe('code');
    expect(sourceKind('@egen/esm-home-app')).toBe('app');
  });
});
