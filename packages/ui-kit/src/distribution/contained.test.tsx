/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   le contrat vérifié est l'arbre de régions (data-region-id / data-element-id), pas du texte accessible. */
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { Region, configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { RegionCardsProvider } from '../registry/new-york-v4/layout/region-card';
import { Badge, Button } from '../ui';
import { Card } from '../components/ui/card';
import { componentRegions } from './contained';

const system = configureRegionSystem({ persistence: memoryRegionPersistence() });

afterEach(() => document.body.replaceChildren());

describe('composants distribués dans un conteneur de région', () => {
  it('sans regionId, le composant s’affiche tel quel, avec ou sans fournisseur', () => {
    const { container } = render(
      <>
        <Button>hors fournisseur</Button>
        <RegionCardsProvider>
          <Badge>sans id</Badge>
        </RegionCardsProvider>
      </>,
    );
    expect(screen.getByRole('button', { name: 'hors fournisseur' })).toBeInTheDocument();
    expect(screen.getByText('sans id')).toBeInTheDocument();
    expect(container.querySelector('[data-region-id]')).toBeNull();
  });

  it('avec regionId et sans fournisseur, l’instance monte le sien : rien à poser dans l’app', async () => {
    const { container } = render(<Button regionId="solo">autonome</Button>);
    await waitFor(() => expect(container.querySelector('[data-region-id="solo"]')).toBeInTheDocument());
    expect(container.querySelector('[data-region-id="solo"] [data-element-id="solo.contenu"]')).toHaveTextContent(
      'autonome',
    );
    await act(async () => {
      system.propose('org', { regions: { solo: { visibility: { hidden: true } } } }, 5);
    });
    expect(container.querySelector<HTMLElement>('[data-region-id="solo"]')).toHaveStyle({ display: 'none' });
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

  it('rangé sous un parent, le composant s’affiche chez le parent et jamais deux fois', async () => {
    system.propose('shell', { regions: { 'demo.zone': {} } });
    const { container } = render(
      <RegionCardsProvider>
        <section data-testid="origine">
          <Badge regionId="demo.badge">étiquette</Badge>
        </section>
        <Region id="demo.zone" />
      </RegionCardsProvider>,
    );
    const places = () =>
      Array.from(container.querySelectorAll<HTMLElement>('[data-region-id="demo.badge"]')).map(
        (n) => n.parentElement?.dataset.regionId ?? n.parentElement?.dataset.testid,
      );
    await waitFor(() => expect(places()).toEqual(['origine']));
    await act(async () => {
      system.propose('org', { regions: { 'demo.badge': { parent: 'demo.zone' } } }, 5);
    });
    expect(places()).toEqual(['demo.zone']);
    expect(screen.getAllByText('étiquette')).toHaveLength(1);
  });
});
