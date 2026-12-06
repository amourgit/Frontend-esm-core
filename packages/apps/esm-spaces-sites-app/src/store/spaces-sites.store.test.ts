import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);

import { resetTestStores } from '../test-utils/framework-mock';
import {
  getSpacesSitesStore,
  initializeSpaces,
  setContextLevels,
  setSpaces,
  setActiveSite,
  setActiveSpace,
  setSites,
  SPACES_SITES_STORE,
} from './spaces-sites.store';

const spaces = [
  { id: 'espace-a', name: 'Espace A' },
  { id: 'espace-b', name: 'Espace B' },
];
const state = () => getSpacesSitesStore().getState();

describe('store du contexte Espace / Site', () => {
  beforeEach(() => resetTestStores());

  it("s'appelle `egen-spaces-sites` : le contrat que les autres apps lisent sans dépendance de code", () => {
    expect(SPACES_SITES_STORE).toBe('egen-spaces-sites');
    expect(state()).toEqual({
      enabled: false,
      levels: { spaces: false, sites: false },
      version: 1,
      spaces: [],
      spaceId: null,
      defaultSpaceId: null,
      sites: [],
      siteId: null,
      defaultSiteId: null,
    });
  });

  describe('initializeSpaces', () => {
    it("active l'Espace par défaut demandé", () => {
      initializeSpaces(spaces, 'espace-b');
      expect(state().spaceId).toBe('espace-b');
    });

    it("retombe sur le premier Espace si le défaut n'existe pas", () => {
      initializeSpaces(spaces, 'inconnu');
      expect(state().spaceId).toBe('espace-a');
    });

    it("conserve l'Espace déjà actif quand la liste est republiée", () => {
      initializeSpaces(spaces, 'espace-a');
      setActiveSpace('espace-b');
      initializeSpaces(spaces, 'espace-a');
      expect(state().spaceId).toBe('espace-b');
    });

    it('quitte un Espace actif retiré de la configuration', () => {
      initializeSpaces(spaces, 'espace-a');
      setActiveSpace('espace-b');
      initializeSpaces([spaces[0]], 'espace-a');
      expect(state().spaceId).toBe('espace-a');
    });

    it('ignore les Espaces invalides et les doublons', () => {
      initializeSpaces(
        [{ id: '', name: 'x' }, { id: 'a', name: 'A' }, { id: 'a', name: 'Doublon' }, null, { id: 'b' }],
        'a',
      );
      expect(state().spaces).toEqual([{ id: 'a', name: 'A' }]);
    });

    it('sans Espace valide, aucun Espace actif', () => {
      initializeSpaces([], 'espace-a');
      expect(state().spaceId).toBeNull();
    });

    it("est idempotent : sans changement, le store n'est pas notifié", () => {
      initializeSpaces(spaces, 'espace-a');
      const listener = vi.fn();
      getSpacesSitesStore().subscribe(listener);
      initializeSpaces([...spaces.map((s) => ({ ...s }))], 'espace-a');
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('setActiveSpace', () => {
    it("change d'Espace connu, ignore l'inconnu", () => {
      initializeSpaces(spaces, 'espace-a');
      setActiveSpace('espace-b');
      expect(state().spaceId).toBe('espace-b');
      setActiveSpace('nimporte-quoi');
      expect(state().spaceId).toBe('espace-b');
    });
  });

  describe('sites', () => {
    const sites = [
      { id: 'site-1', name: 'Site 1' },
      { id: 'site-1-1', parentId: 'site-1', name: 'Infra' },
    ];

    it('publie le registre et laisse activer un site de n’importe quel niveau', () => {
      setSites(sites);
      setActiveSite('site-1-1');
      expect(state().siteId).toBe('site-1-1');
      setActiveSite(null);
      expect(state().siteId).toBeNull();
    });

    it('ignore un site inconnu', () => {
      setSites(sites);
      setActiveSite('fantome');
      expect(state().siteId).toBeNull();
    });

    it("réinitialise le site actif s'il disparaît du registre, le garde sinon", () => {
      setSites(sites);
      setActiveSite('site-1-1');
      setSites([...sites, { id: 'drh', name: 'DRH' }]);
      expect(state().siteId).toBe('site-1-1');
      setSites([{ id: 'drh', name: 'DRH' }]);
      expect(state().siteId).toBeNull();
    });
  });
});

describe('Espace et Site par défaut (pointeurs du store)', () => {
  beforeEach(() => resetTestStores());

  it("initializeSpaces publie l'Espace par défaut (existant, sinon le premier)", () => {
    initializeSpaces(
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      'b',
    );
    expect(state().defaultSpaceId).toBe('b');
    initializeSpaces(
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      'inconnu',
    );
    expect(state().defaultSpaceId).toBe('a');
  });

  it('en mode complet un site est TOUJOURS actif : à défaut, le Site par défaut', () => {
    setSites(
      [
        { id: 's1', name: 'S1' },
        { id: 'default', name: 'D' },
      ],
      'default',
    );
    expect(state().siteId).toBe('default');
    expect(state().defaultSiteId).toBe('default');
  });

  it("conserve le site actif tant qu'il existe, et retombe sur le Site par défaut quand il disparaît", () => {
    setSites(
      [
        { id: 's1', name: 'S1' },
        { id: 'default', name: 'D' },
      ],
      'default',
    );
    setActiveSite('s1');
    setSites(
      [
        { id: 's1', name: 'S1' },
        { id: 'default', name: 'D' },
      ],
      'default',
    );
    expect(state().siteId).toBe('s1');
    setSites([{ id: 'default', name: 'D' }], 'default');
    expect(state().siteId).toBe('default');
  });

  it("un Site par défaut inconnu du registre n'active rien", () => {
    setSites([{ id: 's1', name: 'S1' }], 'inconnu');
    expect(state().siteId).toBeNull();
    expect(state().defaultSiteId).toBeNull();
  });
});

describe('niveaux actifs et version du store', () => {
  beforeEach(() => resetTestStores());

  it('démarre ÉTEINT : aucun niveau actif, version 1', () => {
    expect(state().enabled).toBe(false);
    expect(state().levels).toEqual({ spaces: false, sites: false });
    expect(state().version).toBe(1);
  });

  it.each([
    [{ spaces: false, sites: false }, false],
    [{ spaces: true, sites: false }, true],
    [{ spaces: true, sites: true }, true],
  ])('setContextLevels(%j) → enabled=%s', (levels, enabled) => {
    setContextLevels(levels);
    expect(state().levels).toEqual(levels);
    expect(state().enabled).toBe(enabled);
  });

  it('est idempotent : republier les mêmes niveaux ne touche pas le store', () => {
    setContextLevels({ spaces: true, sites: true });
    const listener = vi.fn();
    getSpacesSitesStore().subscribe(listener);
    setContextLevels({ spaces: true, sites: true });
    expect(listener).not.toHaveBeenCalled();
  });

  it('ne partage pas de référence avec l’argument', () => {
    const levels = { spaces: true, sites: false };
    setContextLevels(levels);
    levels.sites = true;
    expect(state().levels.sites).toBe(false);
  });
});

describe('setSpaces — remplacement de la liste des Espaces', () => {
  beforeEach(() => resetTestStores());
  const a = { id: 'a', name: 'A' };
  const b = { id: 'b', name: 'B' };
  const c = { id: 'c', name: 'C' };

  it("conserve l'Espace actif et le défaut tant qu'ils existent", () => {
    initializeSpaces([a, b], 'a');
    setActiveSpace('b');
    setSpaces([a, b, c]);
    expect(state().spaceId).toBe('b');
    expect(state().defaultSpaceId).toBe('a');
    expect(state().spaces.map((s) => s.id)).toEqual(['a', 'b', 'c']);
  });

  it("retombe sur l'Espace par défaut quand l'Espace actif disparaît", () => {
    initializeSpaces([a, b, c], 'a');
    setActiveSpace('c');
    setSpaces([a, b]);
    expect(state().spaceId).toBe('a');
  });

  it("change l'Espace par défaut quand on le demande", () => {
    initializeSpaces([a, b], 'a');
    setSpaces([a, b], 'b');
    expect(state().defaultSpaceId).toBe('b');
  });
});
