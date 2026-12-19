/* eslint-disable testing-library/no-unnecessary-act, testing-library/no-node-access */
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { PageBackground } from '@egen/ui-kit/components/layout/page-background';
import { AppLevelBackground, PageLevelBackground } from './page-background-level.component';

const roots: Array<ReturnType<typeof createRoot>> = [];
const mount = async (node: React.ReactNode, into = document.createElement('div')) => {
  const root = createRoot(into);
  roots.push(root);
  await act(async () => root.render(node));
  return { root, host: into };
};

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount());
});

describe('niveaux de fond (éléments de page.fond)', () => {
  it('ne rendent rien tant que personne ne déclare de fond : le fond du système reste visible', async () => {
    const app = await mount(<AppLevelBackground />);
    const page = await mount(<PageLevelBackground />);
    expect(app.host.querySelector('[data-page-background]')).toBeNull();
    expect(page.host.querySelector('[data-page-background]')).toBeNull();
  });

  it('chaque niveau rend la déclaration de son niveau, l’app sous la page, et rend la main en la quittant', async () => {
    const app = await mount(<AppLevelBackground />);
    const page = await mount(<PageLevelBackground />);
    const declared = await mount(
      <>
        <PageBackground level="app" imageSrc="/app.jpg" />
        <PageBackground imageSrc="/page.jpg" />
      </>,
    );
    const image = (host: HTMLElement) => host.querySelector('img')?.getAttribute('src') ?? null;
    expect([image(app.host), image(page.host)]).toEqual(['/app.jpg', '/page.jpg']);

    await act(async () => declared.root.render(<PageBackground level="app" imageSrc="/app.jpg" />));
    expect([image(app.host), image(page.host)]).toEqual(['/app.jpg', null]);
  });
});
