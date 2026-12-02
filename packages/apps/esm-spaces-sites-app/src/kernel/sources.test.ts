import { describe, expect, it } from 'vitest';
import { makeConfig } from '../test-utils/context-fixtures';
import { DEFAULT_SITE_ROUTE, normalizeLayer, withDefaults, type ContextLayer } from './model';
import { layersFromSources, mergeLayers } from './sources';

const layer = (raw: unknown): ContextLayer => normalizeLayer(raw).layer;
const ids = (items: Array<{ id: string }> | undefined) => items?.map((i) => i.id);

describe('layersFromSources — ordre imposé', () => {
  it('range les couches de la plus basse à la plus haute : gabarit, config, persistée, administration', () => {
    const l = layersFromSources({ admin: {}, persisted: {}, config: {}, preset: {} });
    expect(l.map((x) => x.origin)).toEqual(['preset', 'config', 'persisted', 'admin']);
  });

  it('ignore les couches absentes (undefined ou null)', () => {
    const l = layersFromSources({ preset: null, config: { defaultSpaceId: 'a' }, persisted: undefined });
    expect(l.map((x) => x.origin)).toEqual(['config']);
  });

  it('ne produit rien sans source', () => {
    expect(layersFromSources({})).toEqual([]);
  });
});

describe('mergeLayers — espaces et sites (fusion par identifiant)', () => {
  it('aucune couche : une couche vide, à la version courante', () => {
    expect(mergeLayers([])).toEqual({ schemaVersion: 1 });
  });

  it('une seule couche : ses éléments, estampillés de son origine', () => {
    const merged = mergeLayers([{ origin: 'preset', layer: layer({ spaces: [{ id: 'a', name: 'A' }] }) }]);
    expect(merged.spaces).toEqual([{ id: 'a', name: 'A', origin: 'preset' }]);
  });

  it('une couche haute REMPLACE l’élément de même identifiant (en entier) et garde sa place', () => {
    const merged = mergeLayers([
      {
        origin: 'preset',
        layer: layer({
          spaces: [
            { id: 'a', name: 'A', subtitle: 'sous-titre' },
            { id: 'b', name: 'B' },
          ],
        }),
      },
      { origin: 'config', layer: layer({ spaces: [{ id: 'a', name: 'A renommé' }] }) },
    ]);
    expect(ids(merged.spaces)).toEqual(['a', 'b']);
    // Remplacement ENTIER (D25) : le sous-titre du gabarit n'est pas conservé.
    expect(merged.spaces?.[0]).toEqual({ id: 'a', name: 'A renommé', origin: 'config' });
    expect(merged.spaces?.[1].origin).toBe('preset');
  });

  it('ajoute à la fin les éléments nouveaux d’une couche haute', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ spaces: [{ id: 'a' }] }) },
      { origin: 'admin', layer: layer({ spaces: [{ id: 'c' }, { id: 'd' }] }) },
    ]);
    expect(ids(merged.spaces)).toEqual(['a', 'c', 'd']);
    expect(merged.spaces?.map((s) => s.origin)).toEqual(['preset', 'admin', 'admin']);
  });

  it('DÉSACTIVE un élément hérité quand une couche haute le réécrit avec enabled:false (il ne revient pas)', () => {
    const merged = mergeLayers([
      {
        origin: 'preset',
        layer: layer({
          spaces: [
            { id: 'a', name: 'A' },
            { id: 'b', name: 'B' },
          ],
        }),
      },
      { origin: 'admin', layer: layer({ spaces: [{ id: 'a', name: 'A', enabled: false }] }) },
    ]);
    const complete = withDefaults(merged);
    expect(complete.spaces.find((s) => s.id === 'a')?.enabled).toBe(false);
    expect(complete.spaces.find((s) => s.id === 'b')?.enabled).toBe(true);
  });

  it('une couche qui ne mentionne pas un élément ne le fait pas disparaître', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ spaces: [{ id: 'a' }, { id: 'b' }] }) },
      { origin: 'config', layer: layer({ spaces: [{ id: 'b', name: 'B' }] }) },
    ]);
    expect(ids(merged.spaces)).toEqual(['a', 'b']);
  });

  it('applique les mêmes règles aux sites', () => {
    const merged = mergeLayers([
      {
        origin: 'preset',
        layer: layer({
          sites: {
            items: [
              { id: 's1', name: 'S1' },
              { id: 's2', name: 'S2' },
            ],
          },
        }),
      },
      {
        origin: 'config',
        layer: layer({ sites: { items: [{ id: 's2', name: 'S2 bis', parentId: 's1' }, { id: 's3' }] } }),
      },
    ]);
    expect(ids(merged.sites?.items)).toEqual(['s1', 's2', 's3']);
    expect(merged.sites?.items?.[1]).toEqual({ id: 's2', name: 'S2 bis', parentId: 's1', origin: 'config' });
    expect(merged.sites?.items?.map((s) => s.origin)).toEqual(['preset', 'config', 'config']);
  });

  it('applique les mêmes règles aux affectations, par clé de contribution', () => {
    const merged = mergeLayers([
      {
        origin: 'config',
        layer: layer({ assignments: [{ contribution: 'm/a', spaces: ['x'] }, { contribution: 'm/b' }] }),
      },
      { origin: 'admin', layer: layer({ assignments: [{ contribution: 'm/a', spaces: ['y'] }] }) },
    ]);
    expect(merged.assignments?.map((a) => a.contribution)).toEqual(['m/a', 'm/b']);
    expect(merged.assignments?.[0]).toEqual({ contribution: 'm/a', spaces: ['y'], origin: 'admin' });
  });

  it('l’origine est celle de la couche qui a défini l’élément EN DERNIER (quatre couches)', () => {
    const merged = mergeLayers(
      layersFromSources({
        preset: layer({ spaces: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }] }),
        config: layer({ spaces: [{ id: 'b' }, { id: 'c' }, { id: 'd' }] }),
        persisted: layer({ spaces: [{ id: 'c' }, { id: 'd' }] }),
        admin: layer({ spaces: [{ id: 'd' }] }),
      }),
    );
    expect(merged.spaces?.map((s) => [s.id, s.origin])).toEqual([
      ['a', 'preset'],
      ['b', 'config'],
      ['c', 'persisted'],
      ['d', 'admin'],
    ]);
  });
});

describe('mergeLayers — scalaires', () => {
  it('la couche la plus haute DÉFINIE gagne', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ defaultSpaceId: 'a', selectors: { showSpaces: true, showSites: true } }) },
      { origin: 'config', layer: layer({ defaultSpaceId: 'b', selectors: { showSites: false } }) },
    ]);
    expect(merged.defaultSpaceId).toBe('b');
    expect(merged.selectors).toEqual({ showSpaces: true, showSites: false });
  });

  it('la chaîne vide vaut « non défini » pour defaultSpaceId et administration.spaceId (défaut du schéma)', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ defaultSpaceId: 'a', administration: { spaceId: 'adm' } }) },
      { origin: 'config', layer: layer({ defaultSpaceId: '', administration: { spaceId: '' } }) },
    ]);
    expect(merged.defaultSpaceId).toBe('a');
    expect(merged.administration).toEqual({ spaceId: 'adm' });
  });

  it('la chaîne vide est une valeur à part entière pour les routes (« pas de navigation »)', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ sites: { route: '/r/{siteId}', listRoute: '/r' } }) },
      { origin: 'config', layer: layer({ sites: { route: '' } }) },
    ]);
    expect(merged.sites?.route).toBe('');
    expect(merged.sites?.listRoute).toBe('/r');
  });

  it('une couche vide n’efface rien', () => {
    const base = layer(makeConfig());
    const merged = mergeLayers([
      { origin: 'config', layer: base },
      { origin: 'admin', layer: {} },
    ]);
    expect(merged.spaces).toHaveLength(2);
    expect(merged.sites?.items).toHaveLength(5);
    expect(merged.defaultSpaceId).toBe('espace-a');
  });

  it('fusionne superficiellement les champs inconnus (la couche haute gagne)', () => {
    const merged = mergeLayers([
      { origin: 'preset', layer: layer({ futur: { a: 1 }, autre: 1 }) },
      { origin: 'config', layer: layer({ futur: { b: 2 } }) },
    ]);
    expect(merged.extra).toEqual({ futur: { b: 2 }, autre: 1 });
  });

  it('pose toujours la version courante du format', () => {
    expect(mergeLayers([{ origin: 'config', layer: { schemaVersion: 1 } }]).schemaVersion).toBe(1);
  });
});

describe('mergeLayers — pureté', () => {
  it('ne mute jamais les couches d’entrée (elles sont réutilisées par l’administration)', () => {
    const preset = layer({ spaces: [{ id: 'a', privileges: ['p'] }], sites: { items: [{ id: 's', spaces: ['a'] }] } });
    const admin = layer({
      spaces: [{ id: 'a', name: 'Nouveau' }],
      assignments: [{ contribution: 'm/e', spaces: ['a'] }],
    });
    const snapshot = JSON.parse(JSON.stringify([preset, admin]));
    mergeLayers([
      { origin: 'preset', layer: preset },
      { origin: 'admin', layer: admin },
    ]);
    expect([preset, admin]).toEqual(snapshot);
  });

  it('ne partage aucun tableau avec ses entrées', () => {
    const preset = layer({ spaces: [{ id: 'a', privileges: ['p'] }], sites: { items: [{ id: 's', spaces: ['a'] }] } });
    const merged = mergeLayers([{ origin: 'preset', layer: preset }]);
    merged.spaces?.[0].privileges?.push('x');
    merged.sites?.items?.[0].spaces?.push('z');
    expect(preset.spaces?.[0].privileges).toEqual(['p']);
    expect(preset.sites?.items?.[0].spaces).toEqual(['a']);
  });

  it('est déterministe : mêmes couches, même résultat', () => {
    const layers = layersFromSources({ preset: layer(makeConfig()), admin: layer({ defaultSpaceId: 'espace-b' }) });
    expect(mergeLayers(layers)).toEqual(mergeLayers(layers));
  });
});

describe('fusion + défauts : configuration complète', () => {
  it('quatre couches vides donnent la configuration vide (aucune valeur métier)', () => {
    const complete = withDefaults(mergeLayers(layersFromSources({ preset: {}, config: {}, persisted: {}, admin: {} })));
    expect(complete.spaces).toEqual([]);
    expect(complete.sites.items).toEqual([]);
    expect(complete.defaultSpaceId).toBe('');
    expect(complete.sites.route).toBe(DEFAULT_SITE_ROUTE);
  });
});
