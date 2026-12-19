import { beforeEach, describe, expect, it } from 'vitest';
import { adoptTopBarRoots, migrateLegacyTopBarLayers } from './legacy-topbar-layers';

describe('adoptTopBarRoots', () => {
  it('range `topbar.principal` sous `page.haut` et les niveaux `topbar.*` sous `topbar.principal`', () => {
    const doc = {
      regions: {
        'topbar.principal': { name: 'TopBar' },
        'topbar.a': { name: 'A' },
        'topbar.b': { parent: 'topbar.a' },
        'topbar.c': { parent: null },
        'autre.x': {},
      },
      elements: { clock: { parent: 'topbar.a' } },
    };
    const out = adoptTopBarRoots(doc);
    expect(out.regions['topbar.principal']).toEqual({ name: 'TopBar', parent: 'page.haut' });
    expect(out.regions['topbar.a']).toEqual({ name: 'A', parent: 'topbar.principal' });
    expect(out.regions['topbar.b']).toEqual({ parent: 'topbar.a' });
    expect(out.regions['topbar.c']).toEqual({ parent: null });
    expect(out.regions['autre.x']).toEqual({});
    expect(out.elements).toBe(doc.elements);
  });

  it('laisse intact ce qui n’est pas un document', () => {
    expect(adoptTopBarRoots(null)).toBeNull();
    expect(adoptTopBarRoots({ regions: 3 })).toEqual({ regions: 3 });
  });
});

describe('migrateLegacyTopBarLayers', () => {
  beforeEach(() => window.localStorage.clear());
  const records = (name: string) => [
    { version: 2, document: { regions: { [name]: {} } }, at: 'b' },
    { version: 1, document: { regions: {} }, at: 'a' },
  ];

  it('reprend les couches et leur historique sous le nouveau préfixe, puis supprime les anciennes', () => {
    window.localStorage.setItem('egen:topbar-regions:user:u1', JSON.stringify(records('topbar.mine')));
    expect(migrateLegacyTopBarLayers()).toBe(1);
    expect(window.localStorage.getItem('egen:topbar-regions:user:u1')).toBeNull();
    const moved = JSON.parse(window.localStorage.getItem('egen:regions:user:u1')!);
    expect(moved).toHaveLength(2);
    expect(moved[0].version).toBe(2);
    expect(moved[0].document.regions['topbar.mine'].parent).toBe('topbar.principal');
  });

  it('ne remplace jamais une couche déjà présente dans le nouveau stockage', () => {
    window.localStorage.setItem('egen:regions:user:u1', '[{"version":9,"document":{}}]');
    window.localStorage.setItem('egen:topbar-regions:user:u1', JSON.stringify(records('topbar.mine')));
    expect(migrateLegacyTopBarLayers()).toBe(0);
    expect(window.localStorage.getItem('egen:regions:user:u1')).toBe('[{"version":9,"document":{}}]');
    expect(window.localStorage.getItem('egen:topbar-regions:user:u1')).toBeNull();
  });

  it('garde une couche illisible au lieu de la perdre, et ne s’arrête pas', () => {
    window.localStorage.setItem('egen:topbar-regions:bad', '{pas du json');
    window.localStorage.setItem('egen:topbar-regions:ok', JSON.stringify(records('topbar.z')));
    expect(migrateLegacyTopBarLayers()).toBe(1);
    expect(window.localStorage.getItem('egen:topbar-regions:bad')).toBe('{pas du json');
  });

  it('est idempotente', () => {
    window.localStorage.setItem('egen:topbar-regions:k', JSON.stringify(records('topbar.z')));
    expect(migrateLegacyTopBarLayers()).toBe(1);
    expect(migrateLegacyTopBarLayers()).toBe(0);
  });
});
