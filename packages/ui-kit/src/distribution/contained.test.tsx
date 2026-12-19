/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   le contrat vérifié est l'arbre de régions (data-region-id / data-element-id), pas du texte accessible. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { RegionCardsProvider } from '../registry/new-york-v4/layout/region-card';
import { Badge, Button } from '../ui';
import { Card } from '../components/ui/card';
import { componentRegions } from './contained';

const system = configureRegionSystem({ persistence: memoryRegionPersistence() });

afterEach(() => document.body.replaceChildren());

describe('composants distribués dans un conteneur de région', () => {
  it('sans regionId, ou hors fournisseur, le composant s’affiche tel quel', () => {
    const { container } = render(
      <>
        <Button regionId="solo">hors fournisseur</Button>
        <RegionCardsProvider>
          <Badge>sans id</Badge>
        </RegionCardsProvider>
      </>,
    );
    expect(screen.getByRole('button', { name: 'hors fournisseur' })).toBeInTheDocument();
    expect(screen.getByText('sans id')).toBeInTheDocument();
    expect(container.querySelector('[data-region-id]')).toBeNull();
  });

  it('avec regionId : région conteneur + élément, tailles `auto` issues de la configuration', async () => {
    const { container } = render(
      <RegionCardsProvider>
        <Card regionId="demo.carte">contenu</Card>
      </RegionCardsProvider>,
    );
    await waitFor(() => expect(container.querySelector('[data-region-id="demo.carte"]')).toBeInTheDocument());
    const region = container.querySelector<HTMLElement>('[data-region-id="demo.carte"]')!;
    const item = region.querySelector<HTMLElement>('[data-element-id="demo.carte.contenu"]')!;
    expect(item).toHaveTextContent('contenu');
    expect(region).toHaveStyle({ width: 'auto', height: 'auto' });
    expect(item).toHaveStyle({ width: 'auto' });
    expect(componentRegions('card').region.size).toEqual({ width: 'auto', height: 'auto' });
  });

  it('masquer la région masque le composant, sans toucher à sa structure', async () => {
    const { container } = render(
      <RegionCardsProvider>
        <Button regionId="demo.bouton">Valider</Button>
      </RegionCardsProvider>,
    );
    await waitFor(() => expect(container.querySelector('[data-region-id="demo.bouton"]')).toBeInTheDocument());
    await act(async () => {
      system.propose('org', { regions: { 'demo.bouton': { visibility: { hidden: true } } } }, 5);
    });
    expect(container.querySelector<HTMLElement>('[data-region-id="demo.bouton"]')).toHaveStyle({ display: 'none' });
  });
});
