import { describe, it, expect } from 'vitest';
import { uiKitComponents } from './registry';

describe('ui-kit registry', () => {
  it('découvre les composants déposés dans components/<catégorie>/<nom>/', () => {
    expect(uiKitComponents.length).toBeGreaterThan(0);
    const names = uiKitComponents.map((e) => e.name);
    expect(names).toContain('data-table');
  });

  it('attribue la catégorie depuis le chemin du fichier', () => {
    const dataTable = uiKitComponents.find((e) => e.name === 'data-table');
    expect(dataTable?.category).toBe('data');
  });

  it('trie par catégorie puis par nom', () => {
    const keys = uiKitComponents.map((e) => `${e.category}/${e.name}`);
    expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b)));
  });

  it('chaque entrée expose un composant renduable et un nom', () => {
    for (const entry of uiKitComponents) {
      expect(typeof entry.name).toBe('string');
      expect(entry.name.length).toBeGreaterThan(0);
      // Fonction classique ou composant exotique (forwardRef/memo → objet $$typeof).
      const component = entry.component as unknown;
      const renderable =
        typeof component === 'function' ||
        (typeof component === 'object' && component !== null && '$$typeof' in component);
      expect(renderable).toBe(true);
    }
  });
});
