import { describe, expect, it } from 'vitest';
import { findKitEntry, groupOf, uiKitFamilies, uiKitGroups, unclassifiedEntries } from './groups';
import { uiKitComponents } from './registry';
import { KIT_SECTIONS } from './taxonomy';

// =============================================================================
//  groups — groupes d'affichage dérivés de la taxonomie (kit/taxonomy.ts)
// =============================================================================

describe('uiKitGroups', () => {
  it('suit la taxonomie : une section visible = un groupe, dans le même ordre', () => {
    expect(uiKitGroups.map((g) => g.id)).toEqual(KIT_SECTIONS.filter((s) => !s.hidden).map((s) => s.id));
  });

  it('expose deux familles : Composants (registry) puis Démos', () => {
    expect(uiKitFamilies.map((f) => f.id)).toEqual(['components', 'demos']);
    expect(uiKitFamilies[0].groups.map((g) => g.id).slice(0, 2)).toEqual(['ui', 'media']);
    expect(uiKitFamilies[1].groups.map((g) => g.id)).toEqual(['examples', 'blocks', 'charts']);
  });

  it('exclut les sections de support (lib, hooks, internal)', () => {
    const ids = uiKitGroups.map((g) => g.id);
    for (const hidden of ['lib', 'hooks', 'internal']) expect(ids).not.toContain(hidden);
  });

  it('range chaque entrée dans le groupe de son dossier, exactement une fois', () => {
    for (const group of uiKitGroups) {
      for (const entry of group.entries) expect(groupOf(entry)).toBe(group.id);
    }
    const shown = uiKitGroups.reduce((sum, g) => sum + g.entries.length, 0);
    const hidden = uiKitComponents.filter((e) => KIT_SECTIONS.find((s) => s.id === groupOf(e))?.hidden);
    expect(shown).toBe(uiKitComponents.length - hidden.length);
  });

  it('aucune entrée hors taxonomie (pas de fourre-tout)', () => {
    expect(unclassifiedEntries.map((e) => `${e.category}/${e.name}`)).toEqual([]);
  });

  it('range grid-menu dans la section grid du registry (et chart dans ui)', () => {
    expect(findKitEntry('grid', 'grid-menu')).toBeDefined();
    expect(findKitEntry('ui', 'chart')).toBeDefined();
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
    const group = uiKitGroups.find((g) => g.entries.length > 0)!;
    const first = group.entries[0];
    expect(findKitEntry(group.id, first.name)).toBe(first);
  });

  it('retourne undefined pour un groupe ou un nom inconnu', () => {
    expect(findKitEntry('inexistant', 'x')).toBeUndefined();
    expect(findKitEntry('ui', 'inexistant')).toBeUndefined();
    expect(findKitEntry(undefined, 'x')).toBeUndefined();
  });
});
