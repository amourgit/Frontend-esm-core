import { describe, expect, it } from 'vitest';
import { ALL_SITES, SPACE_A, SPACE_B, makeConfig, makeEmptyConfig, makeSite, makeSpace } from './context-fixtures';

/** Termes interdits dans les données de test (docs/architecture-espace-site/02 §4). */
const FORBIDDEN = /intranet|extranet|personnel|direction|\bdsi\b|\bdrh\b|srv-/i;

describe('fixtures neutres du contexte', () => {
  it('ne contiennent aucun terme interdit (aucune valeur d’organisation)', () => {
    expect(JSON.stringify(makeConfig())).not.toMatch(FORBIDDEN);
  });

  it('forment un arbre cohérent : chaque parent existe', () => {
    const ids = new Set(ALL_SITES.map((s) => s.id));
    for (const site of ALL_SITES) {
      if (site.parentId) expect(ids.has(site.parentId)).toBe(true);
    }
  });

  it('ont des identifiants uniques et conformes (slug a-z0-9-)', () => {
    const all = [SPACE_A, SPACE_B, ...ALL_SITES].map((x) => x.id);
    expect(new Set(all).size).toBe(all.length);
    for (const id of all) expect(id).toMatch(/^[a-z0-9][a-z0-9_-]{0,63}$/);
  });

  it('renvoient des objets neufs à chaque appel (aucun état partagé entre tests)', () => {
    const first = makeConfig();
    first.spaces[0].name = 'modifié';
    first.sites.items[0].name = 'modifié';
    expect(makeConfig().spaces[0].name).toBe(SPACE_A.name);
    expect(makeConfig().sites.items[0].name).toBe('Site 1');
  });

  it('permettent de surcharger une partie', () => {
    expect(makeConfig({ defaultSpaceId: 'espace-b' }).defaultSpaceId).toBe('espace-b');
    expect(makeSite({ id: 'x' })).toMatchObject({ id: 'x', name: 'x', parentId: null });
    expect(makeSpace({ id: 'y', name: 'Y' })).toMatchObject({ id: 'y', name: 'Y' });
  });

  it('fournissent la configuration vide (le défaut du code : zéro espace, zéro site)', () => {
    const empty = makeEmptyConfig();
    expect(empty.spaces).toEqual([]);
    expect(empty.sites.items).toEqual([]);
    expect(empty.defaultSpaceId).toBe('');
  });
});
