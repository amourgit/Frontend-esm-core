import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useConfig, useExtensionSlotMeta } from '@egen-civitas/esm-framework';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);

import { resetTestStores } from '../test-utils/framework-mock';
import { getSpacesSitesStore, initializeSpaces, setActiveSite, setActiveSpace } from '../store/spaces-sites.store';
import { clearContextMode, setContextMode } from '../test-utils/context-mode';
import { SITES_REGISTRY_SLOT, sitesFromConfig, sitesFromDeclarations, useSiteRegistry } from './site-registry';

const mockUseConfig = vi.mocked(useConfig);
const mockUseExtensionSlotMeta = vi.mocked(useExtensionSlotMeta);

describe('sitesFromDeclarations', () => {
  it('lit `meta.site` de chaque extension et ignore les déclarations invalides', () => {
    const sites = sitesFromDeclarations({
      'site-decl-1': { site: { id: 'site-1', name: 'Site 1' } },
      'site-sans-nom': { site: { id: 'x' } },
      'sans-site': { section: 'autre' },
      'meta-vide': null,
    });

    expect(sites).toEqual([{ id: 'site-1', name: 'Site 1' }]);
  });

  it('accepte aucune déclaration', () => {
    expect(sitesFromDeclarations(undefined)).toEqual([]);
  });
});

describe('sitesFromConfig', () => {
  it('retire les champs vides et les entrées invalides', () => {
    const sites = sitesFromConfig([
      { id: 'a', parentId: '', name: 'A', shortName: '', category: '', description: '', order: 0 },
      { id: 'a1', parentId: 'a', name: 'A1', shortName: 'AA', category: 'Pôle', description: 'Desc', order: 2 },
      { id: '', parentId: '', name: 'Sans id', shortName: '', category: '', description: '', order: 0 },
    ]);

    expect(sites).toEqual([
      { id: 'a', name: 'A' },
      { id: 'a1', parentId: 'a', name: 'A1', shortName: 'AA', category: 'Pôle', description: 'Desc', order: 2 },
    ]);
  });
});

describe('useSiteRegistry', () => {
  beforeEach(() => {
    resetTestStores();
    mockUseConfig.mockReturnValue({ sites: { items: [], route: '', listRoute: '' } });
    mockUseExtensionSlotMeta.mockReturnValue({});
  });

  it('lit le slot de données `sites-registry-slot`', () => {
    renderHook(() => useSiteRegistry());
    expect(mockUseExtensionSlotMeta).toHaveBeenCalledWith(SITES_REGISTRY_SLOT);
    expect(SITES_REGISTRY_SLOT).toBe('sites-registry-slot');
  });

  it('assemble les sites des apps ET ceux de la configuration en un seul arbre, et les publie dans le store', () => {
    mockUseExtensionSlotMeta.mockReturnValue({
      'site-decl-1': { site: { id: 'site-1', name: 'Site 1' } },
      'site-drh': { site: { id: 'drh', name: 'DRH' } },
    });
    mockUseConfig.mockReturnValue({
      sites: {
        items: [
          { id: 'site-1-1', parentId: 'site-1', name: 'Infra', shortName: '', category: '', description: '', order: 0 },
        ],
        route: '',
        listRoute: '',
      },
    });

    const { result } = renderHook(() => useSiteRegistry());

    expect(result.current.sites.map((s) => s.id)).toEqual(['site-1', 'drh', 'site-1-1']);
    expect(result.current.tree.childrenOf.get('site-1')?.map((s) => s.id)).toEqual(['site-1-1']);
    expect(
      getSpacesSitesStore()
        .getState()
        .sites.map((s) => s.id),
    ).toEqual(['site-1', 'drh', 'site-1-1']);
  });

  it("la configuration du déploiement complète une déclaration d'app (même identifiant)", () => {
    mockUseExtensionSlotMeta.mockReturnValue({
      'site-decl-1': { site: { id: 'site-1', name: 'Site 1', shortName: 'Site 1' } },
    });
    mockUseConfig.mockReturnValue({
      sites: {
        items: [
          {
            id: 'site-1',
            parentId: '',
            name: 'Direction numérique',
            shortName: '',
            category: '',
            description: '',
            order: 0,
          },
        ],
        route: '',
        listRoute: '',
      },
    });

    const { result } = renderHook(() => useSiteRegistry());

    expect(result.current.sites).toEqual([{ id: 'site-1', name: 'Direction numérique', shortName: 'Site 1' }]);
  });

  it('signale les anomalies corrigées dans la console', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockUseExtensionSlotMeta.mockReturnValue({ orphelin: { site: { id: 'x', parentId: 'absent', name: 'X' } } });

    renderHook(() => useSiteRegistry());

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[spaces-sites]'));
  });

  it("ne change pas la référence de l'arbre à chaque rendu (pas de boucle de rendu)", () => {
    const declared = { 'site-decl-1': { site: { id: 'site-1', name: 'Site 1' } } };
    mockUseExtensionSlotMeta.mockReturnValue(declared);

    const { result, rerender } = renderHook(() => useSiteRegistry());
    const first = result.current.tree;
    rerender();

    expect(result.current.tree).toBe(first);
  });
});

describe("useSiteRegistry — sites visibles dans l'Espace actif", () => {
  const config = {
    spaces: [
      { id: 'espace-a', name: 'A' },
      { id: 'espace-b', name: 'B' },
    ],
    defaultSpaceId: 'espace-a',
    sites: {
      items: [
        { id: 'partage', name: 'Partagé' },
        { id: 'propre-a', name: 'Propre A', spaces: ['espace-a'] },
        { id: 'enfant-a', name: 'Enfant A', parentId: 'propre-a' },
        { id: 'propre-b', name: 'Propre B', spaces: ['espace-b'] },
      ],
    },
  };
  const rootIds = (view: { result: { current: ReturnType<typeof useSiteRegistry> } }) =>
    (view.result.current.tree.childrenOf.get(null) ?? []).map((site) => site.id).sort();

  beforeEach(() => {
    resetTestStores();
    setContextMode('full');
    mockUseConfig.mockReturnValue(config);
    mockUseExtensionSlotMeta.mockReturnValue({});
    initializeSpaces(
      [
        { id: 'espace-a', name: 'A' },
        { id: 'espace-b', name: 'B' },
      ],
      'espace-a',
    );
  });

  afterEach(() => clearContextMode());

  it("les sélecteurs ne montrent que les sites de l'Espace actif (+ le Site par défaut, partagé)", () => {
    const view = renderHook(() => useSiteRegistry());
    expect(rootIds(view)).toEqual(['default', 'partage', 'propre-a']);
  });

  it("un enfant suit son parent : visible dans l'Espace du parent seulement", () => {
    const view = renderHook(() => useSiteRegistry());
    expect(view.result.current.tree.childrenOf.get('propre-a')?.map((s) => s.id)).toEqual(['enfant-a']);
    act(() => setActiveSpace('espace-b'));
    expect(rootIds(view)).toEqual(['default', 'partage', 'propre-b']);
    expect(view.result.current.tree.childrenOf.get('propre-a')).toBeUndefined();
  });

  it('le registre PUBLIÉ contient tous les sites (les autres apps les lisent), avec leurs Espaces', () => {
    renderHook(() => useSiteRegistry());
    const published = getSpacesSitesStore().getState().sites;
    expect(published.map((s) => s.id).sort()).toEqual(['default', 'enfant-a', 'partage', 'propre-a', 'propre-b']);
    expect(published.find((s) => s.id === 'propre-a')?.spaces).toEqual(['espace-a']);
    expect(published.find((s) => s.id === 'partage')).not.toHaveProperty('spaces');
  });

  it('en mode full un site est toujours actif : le Site par défaut', () => {
    renderHook(() => useSiteRegistry());
    expect(getSpacesSitesStore().getState().siteId).toBe('default');
  });

  it("changer d'Espace : un site actif qui n'y est plus visible est remplacé par le Site par défaut", () => {
    renderHook(() => useSiteRegistry());
    act(() => setActiveSite('propre-a'));
    expect(getSpacesSitesStore().getState().siteId).toBe('propre-a');
    act(() => setActiveSpace('espace-b'));
    expect(getSpacesSitesStore().getState().siteId).toBe('default');
  });

  it('un site actif toujours visible dans le nouvel Espace est conservé', () => {
    renderHook(() => useSiteRegistry());
    act(() => setActiveSite('partage'));
    act(() => setActiveSpace('espace-b'));
    expect(getSpacesSitesStore().getState().siteId).toBe('partage');
  });
});

describe("sitesFromDeclarations — Espaces d'appartenance déclarés par une app", () => {
  it("conserve `spaces` quand c'est un tableau de chaînes non vide", () => {
    expect(sitesFromDeclarations({ a: { site: { id: 's', name: 'S', spaces: ['espace-a', '*'] } } })).toEqual([
      { id: 's', name: 'S', spaces: ['espace-a', '*'] },
    ]);
  });

  it('ignore une valeur invalide : le site reste disponible partout', () => {
    for (const spaces of ['espace-a', 12, {}, [], [1, null], ['']]) {
      const [site] = sitesFromDeclarations({ a: { site: { id: 's', name: 'S', spaces } } });
      expect(site).toEqual({ id: 's', name: 'S' });
    }
  });
});
