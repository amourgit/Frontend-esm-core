import { describe, expect, it, vi } from 'vitest';

const getGlobalStore = vi.fn((name: string, initialState: unknown) => ({ name, initialState }));
vi.mock('@egen-civitas/esm-framework', () => ({ getGlobalStore }));

const contracts = await import('./index');

describe('contrats des stores partagés', () => {
  it('donne à Espaces/Sites sa forme complète, quel que soit le premier appelant', () => {
    contracts.getSpacesSitesStore();
    expect(getGlobalStore).toHaveBeenLastCalledWith(
      contracts.SPACES_SITES_STORE,
      expect.objectContaining({ enabled: false, levels: { spaces: false, sites: false }, defaultSiteId: null }),
    );
  });

  it('donne au fil d’Ariane un état vide complet', () => {
    contracts.getBreadcrumbContextStore();
    expect(getGlobalStore).toHaveBeenLastCalledWith(contracts.BREADCRUMB_CONTEXT_STORE, {
      pathname: null,
      crumbs: [],
      entryTitle: null,
    });
  });
});
