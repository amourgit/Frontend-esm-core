import { describe, expect, it } from 'vitest';
import { displayGroupOf, findKitEntry, uiKitGroups } from './groups';
import { uiKitComponents } from './registry';

// =============================================================================
//  groups — regroupement de la vitrine par taxonomie registry (façon shadcn)
// =============================================================================

describe('uiKitGroups', () => {
  it('expose au moins les groupes registry principaux', () => {
    const ids = uiKitGroups.map((g) => g.id);
    expect(ids).toContain('ui');
    expect(ids).toContain('examples');
    expect(ids).toContain('blocks');
    expect(ids).toContain('charts');
  });

  it('exclut les sections de support du registry (internal, hooks, lib)', () => {
    const ids = uiKitGroups.map((g) => g.id);
    expect(ids).not.toContain('internal');
    expect(ids).not.toContain('hooks');
    expect(ids).not.toContain('lib');
  });

  it('couvre toutes les entrées affichables exactement une fois', () => {
    const total = uiKitGroups.reduce((sum, g) => sum + g.entries.length, 0);
    const displayable = uiKitComponents.filter((e) => !['internal', 'hooks', 'lib'].includes(displayGroupOf(e)));
    expect(total).toBe(displayable.length);
  });

  it('trie les entrées de chaque groupe par nom', () => {
    for (const group of uiKitGroups) {
      const names = group.entries.map((e) => e.name);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    }
  });
});

describe('findKitEntry', () => {
  it('retrouve une entrée par groupe + nom', () => {
    const group = uiKitGroups[0];
    const first = group.entries[0];
    expect(findKitEntry(group.id, first.name)).toBe(first);
  });

  it('retourne undefined pour un groupe ou un nom inconnu', () => {
    expect(findKitEntry('inexistant', 'x')).toBeUndefined();
    expect(findKitEntry(uiKitGroups[0].id, 'inexistant')).toBeUndefined();
    expect(findKitEntry(undefined, 'x')).toBeUndefined();
  });
});
