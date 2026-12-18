/* eslint-disable testing-library/no-unnecessary-act, testing-library/no-node-access, testing-library/no-render-in-lifecycle */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// Le setup global remplace esm-react-utils par des mocks : ici on veut le vrai décorateur.
vi.mock('@egen-civitas/esm-react-utils', async () => ({
  ...(await vi.importActual<object>('@egen-civitas/esm-react-utils')),
  useSession: () => ({ authenticated: true, user: { uuid: 'u-1' } }),
}));
vi.mock('react-i18next', async () => vi.importActual('react-i18next'));

import { registerComposition } from '@egen-civitas/esm-extensions';
import { PageBackground } from '../page-background';
import { renderRegionsRoot } from './regions-root.render';

const roots: Array<ReturnType<typeof createRoot>> = [];
const page = async (node: React.ReactNode) => {
  const root = createRoot(document.createElement('div'));
  roots.push(root);
  await act(async () => root.render(node));
  return root;
};

const layer = (level: 'app' | 'page') => document.querySelector(`[data-element-id="page.fond.${level}"]`)!;
const image = (level: 'app' | 'page') => layer(level).querySelector('img')?.getAttribute('src') ?? null;

beforeAll(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  await act(async () => {
    renderRegionsRoot();
    // Volontairement sans `page.fond` : la racine du shell doit la garantir seule.
    registerComposition('test-frame', { regions: { page: {} } });
  });
});

afterAll(async () => {
  for (const root of roots) await act(async () => root.unmount());
  document.getElementById('egen-regions-root')?.remove();
});

describe('fonds de page dans l’arbre de régions', () => {
  it('place les deux niveaux dans page.fond, app sous page', () => {
    const ids = [...document.querySelectorAll('[data-region-id="page.fond"] > [data-element-id]')].map((node) =>
      node.getAttribute('data-element-id'),
    );
    expect(ids).toEqual(['page.fond.app', 'page.fond.page']);
    expect(document.querySelector('[data-page-background]')).toBeNull();
  });

  it('empile app puis page, et restaure l’app en quittant la page', async () => {
    const app = await page(<PageBackground level="app" imageSrc="/app.jpg" />);
    const detail = await page(<PageBackground imageSrc="/page.jpg" />);
    expect([image('app'), image('page')]).toEqual(['/app.jpg', '/page.jpg']);

    // Le défaut de l'app se met à jour : il ne passe pas devant la page.
    await act(async () => app.render(<PageBackground level="app" imageSrc="/app-2.jpg" />));
    expect([image('app'), image('page')]).toEqual(['/app-2.jpg', '/page.jpg']);

    await act(async () => detail.render(null));
    expect([image('app'), image('page')]).toEqual(['/app-2.jpg', null]);
    await act(async () => app.render(null));
    expect(document.querySelector('[data-page-background]')).toBeNull();
  });

  it('au sein d’un niveau, la plus récente gagne et son départ rend la précédente', async () => {
    await page(<PageBackground imageSrc="/a.jpg" />);
    const second = await page(<PageBackground imageSrc="/b.jpg" />);
    expect(image('page')).toBe('/b.jpg');
    await act(async () => second.render(null));
    expect(image('page')).toBe('/a.jpg');
  });
});
