import { describe, expect, it } from 'vitest';
import { normalizeLayer, withDefaults } from './model';
import { toSiteNodes, toStoreSpaces } from './store-mappers';

const config = (raw: unknown) => withDefaults(normalizeLayer(raw).layer);

describe('toStoreSpaces — les Espaces activés, au format du store', () => {
  it('ne garde que les Espaces activés, triés par ordre puis par position', () => {
    const { spaces } = config({
      spaces: [
        { id: 'c', name: 'C', order: 2 },
        { id: 'a', name: 'A', order: 1 },
        { id: 'x', name: 'X', enabled: false },
        { id: 'b', name: 'B', order: 1 },
      ],
    });
    expect(toStoreSpaces(spaces).map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });

  it('le nom retombe sur l’identifiant ; la clé de traduction et le sous-titre sont conservés seulement s’ils existent', () => {
    const { spaces } = config({
      spaces: [
        { id: 'a', nameKey: 'ctx.x' },
        { id: 'b', name: 'B', subtitle: 'S' },
      ],
    });
    expect(toStoreSpaces(spaces)).toEqual([
      { id: 'a', name: 'a', nameKey: 'ctx.x' },
      { id: 'b', name: 'B', subtitle: 'S' },
    ]);
  });
});

describe('toSiteNodes — les sites activés, au format du registre', () => {
  it('omet les champs vides et ne garde que les sites activés', () => {
    const { sites } = config({
      sites: {
        items: [
          { id: 'racine', name: 'Racine', order: 2 },
          { id: 'enfant', name: 'Enfant', parentId: 'racine', shortName: 'E', category: 'c', description: 'd' },
          { id: 'cache', name: 'Caché', enabled: false },
        ],
      },
    });
    expect(toSiteNodes(sites.items)).toEqual([
      { id: 'racine', name: 'Racine', order: 2 },
      { id: 'enfant', name: 'Enfant', parentId: 'racine', shortName: 'E', category: 'c', description: 'd' },
    ]);
  });
});

describe('nom affichable (clé de traduction résolue pour les autres apps)', () => {
  const label = (e: { id: string; name?: string; nameKey?: string }) => (e.nameKey ? `[${e.nameKey}]` : e.name || e.id);

  it('les Espaces publient le nom résolu dans le store (les autres apps ne traduisent pas)', () => {
    const { spaces } = config({
      spaces: [
        { id: 'default', nameKey: 'ctx.defaults.space.name' },
        { id: 'a', name: 'A' },
      ],
    });
    expect(toStoreSpaces(spaces, label).map((s) => s.name)).toEqual(['[ctx.defaults.space.name]', 'A']);
  });

  it('les sites aussi', () => {
    const { sites } = config({ sites: { items: [{ id: 'default', nameKey: 'ctx.defaults.site.name' }] } });
    expect(toSiteNodes(sites.items, label)[0].name).toBe('[ctx.defaults.site.name]');
  });
});
