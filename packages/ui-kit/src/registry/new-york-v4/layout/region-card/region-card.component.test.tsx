/* eslint-disable testing-library/no-node-access, testing-library/no-container --
   le contrat vérifié est l'arbre de régions (data-region-id / data-element-id), pas du texte accessible. */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { RegionCard, RegionCardsProvider } from './region-card.component';

const system = configureRegionSystem({ persistence: memoryRegionPersistence() });

afterEach(() => document.body.replaceChildren());

const card = () => (
  <RegionCardsProvider>
    <RegionCard id="form" title="Profil" actions={[{ id: 'form.save', content: <button>Enregistrer</button> }]}>
      <input aria-label="nom" />
    </RegionCard>
    <RegionCard id="autre" title="Autre">
      <span>autre</span>
    </RegionCard>
  </RegionCardsProvider>
);

describe('RegionCard', () => {
  it('range titre, contenu et actions dans des régions de la carte', async () => {
    const { container } = render(card());
    await waitFor(() => expect(container.querySelector('[data-region-id="form.actions"]')).toBeInTheDocument());
    const root = container.querySelector('[data-region-id="form"]')!;
    expect(root.querySelector('[data-region-id="form.entete"] [data-element-id="form.titre"]')).toBeInTheDocument();
    expect(root.querySelector('[data-region-id="form.contenu"] [data-element-id="form.corps"]')).toBeInTheDocument();
    expect(root.querySelector('[data-region-id="form.actions"] [data-element-id="form.save"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeInTheDocument();
  });

  it('« Enregistrer » ne sort pas de sa zone d’actions ni de la carte, mais se réordonne dedans', async () => {
    const { container } = render(card());
    await waitFor(() => expect(container.querySelector('[data-region-id="form.actions"]')).toBeInTheDocument());
    await system.setContext({ user: 'u1' });
    await system.edit('user');
    expect(system.execute({ type: 'move', kind: 'element', id: 'form.save', parent: 'form.contenu' })).toEqual({
      ok: false,
      error: 'BLOCKED',
    });
    expect(system.execute({ type: 'move', kind: 'element', id: 'form.save', parent: 'autre.actions' })).toMatchObject({
      ok: false,
    });
    expect(system.execute({ type: 'move', kind: 'element', id: 'form.corps', parent: 'form.entete' })).toMatchObject({
      ok: true,
    });
  });
});
