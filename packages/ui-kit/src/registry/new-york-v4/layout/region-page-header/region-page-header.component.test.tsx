/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   le contrat vérifié est l'arbre de régions (data-region-id / data-element-id), pas du texte accessible. */
import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { RegionCardsProvider } from '../region-card';
import { RegionPageHeader } from './region-page-header.component';

const system = configureRegionSystem({ persistence: memoryRegionPersistence() });

afterEach(() => document.body.replaceChildren());

describe('RegionPageHeader', () => {
  it('range identité et actions dans deux blocs, sans que l’un prenne ce qui est à l’autre', async () => {
    const { container } = render(
      <RegionCardsProvider>
        <RegionPageHeader
          id="tdb"
          title="Tableau de bord"
          illustration={<svg aria-hidden />}
          actions={[{ id: 'tdb.nouveau', content: <button>Nouveau</button> }]}
        />
      </RegionCardsProvider>,
    );
    await waitFor(() => expect(container.querySelector('[data-region-id="tdb.actions"]')).toBeInTheDocument());
    expect(container.querySelector('[data-region-id="tdb.identite"] [data-element-id="tdb.titre"]')).toBeInTheDocument();
    expect(container.querySelector('[data-region-id="tdb.actions"] [data-element-id="tdb.nouveau"]')).toBeInTheDocument();
    await system.setContext({ user: 'u1' });
    await system.edit('user');
    expect(system.execute({ type: 'move', kind: 'element', id: 'tdb.nouveau', parent: 'tdb.identite' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
    expect(system.execute({ type: 'move', kind: 'element', id: 'tdb.titre', parent: 'tdb.actions' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
    expect(
      system.execute({ type: 'move', kind: 'element', id: 'tdb.titre', parent: 'tdb.identite', index: 0 }),
    ).toMatchObject({ ok: true });
  });
});
