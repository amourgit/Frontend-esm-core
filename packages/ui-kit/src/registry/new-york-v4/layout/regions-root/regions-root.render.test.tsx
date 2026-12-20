/* eslint-disable testing-library/no-unnecessary-act, jest-dom/prefer-to-have-style */
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Le setup global remplace esm-react-utils par des mocks : ici on veut le vrai décorateur et la vraie session.
vi.mock('@egen-civitas/esm-react-utils', async () => ({
  ...(await vi.importActual<object>('@egen-civitas/esm-react-utils')),
  useSession: () => ({ authenticated: true, user: { uuid: 'u-1' } }),
}));
vi.mock('react-i18next', async () => vi.importActual('react-i18next'));

import { registerComposition } from '@egen-civitas/esm-extensions';
import { renderRegionsRoot } from './regions-root.render';

afterEach(() => document.getElementById('egen-regions-root')?.remove());

describe('racine des régions du shell', () => {
  it('est montée une seule fois, sans boîte propre, et rend les compositions des apps', async () => {
    let host!: HTMLElement;
    await act(async () => {
      host = renderRegionsRoot();
    });
    expect(renderRegionsRoot()).toBe(host);
    expect(host.style.display).toBe('contents');
    expect(document.querySelectorAll('#egen-regions-root')).toHaveLength(1);

    await act(async () => {
      registerComposition('test-frame', {
        regions: {
          page: {},
          'page.principal': { parent: 'page' },
          'page.principal.carte': { parent: 'page.principal' },
        },
      });
    });
    expect(
      host.querySelector(
        '[data-region-id="page"] [data-region-id="page.principal"] [data-region-id="page.principal.carte"]',
      ),
    ).not.toBeNull();
  });

  it('rend les contributions enregistrées par les couches hautes (options de rail du workbench)', async () => {
    // `layout` ne peut pas importer `workspaces` : le workbench enregistre `RailOptionElements` dans
    // `lib/region-contributors`, que cette racine rend sous le fournisseur de régions.
    const Probe = () => <div data-testid="region-contributor" />;
    const { registerRegionContributor } = await import('../../lib/region-contributors');
    registerRegionContributor(Probe);
    let host!: HTMLElement;
    await act(async () => {
      host = renderRegionsRoot();
    });
    expect(host.querySelector('[data-testid="region-contributor"]')).not.toBeNull();
  });
});
