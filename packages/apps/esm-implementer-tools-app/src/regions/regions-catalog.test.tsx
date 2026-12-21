import '@testing-library/jest-dom/vitest';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { configureRegionSystem, getRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-framework';
import { RegionsCatalog } from './regions-catalog.component';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback?: string) => fallback ?? _key }),
}));

function setup() {
  const system = configureRegionSystem({ persistence: memoryRegionPersistence(), name: `catalog-ui-${Math.random()}` });
  system.propose('layout', {
    regions: {
      page: {},
      'page.rail-gauche': { parent: 'page', order: 10, name: 'Rail gauche' },
      'page.rail-gauche.groupe.haut': { parent: 'page.rail-gauche', order: 10 },
    },
  });
  system.propose(
    '@egen/esm-annuaire-app',
    { elements: { 'rail.option.a': { parent: 'page.rail-gauche.groupe.haut', order: 5 } } },
    10,
  );
  system.setElements(
    [{ id: 'rail.option.a', label: 'Annuaire', region: 'page.rail-gauche.groupe.haut', order: 5 }],
    'rails',
  );
  return system;
}

describe('RegionsCatalog', () => {
  beforeEach(() => {
    setup();
  });
  afterEach(() => vi.restoreAllMocks());

  it('liste les régions, les groupes et les options avec leur compte', () => {
    render(<RegionsCatalog />);
    expect(screen.getByTestId('region-row-page.rail-gauche.groupe.haut')).toHaveTextContent('groupe');
    expect(screen.getByTestId('region-row-rail.option.a')).toHaveTextContent('Annuaire');
    expect(screen.getByTestId('region-row-rail.option.a')).toHaveTextContent('app · @egen/esm-annuaire-app');
    expect(screen.getByTestId('regions-summary')).toHaveTextContent('3 régions');
  });

  it('déplie les contributions d’un nœud : qui l’a posé et quels réglages', () => {
    render(<RegionsCatalog />);
    fireEvent.click(within(screen.getByTestId('region-row-rail.option.a')).getByRole('button'));
    const details = screen.getByTestId('region-details-rail.option.a');
    expect(details).toHaveTextContent('déclaration · rails');
    expect(details).toHaveTextContent('app · @egen/esm-annuaire-app');
    expect(details).toHaveTextContent('→ page.rail-gauche.groupe.haut');
  });

  it('filtre par app ou par identifiant', () => {
    render(<RegionsCatalog />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'annuaire' } });
    expect(screen.getByTestId('region-row-rail.option.a')).toBeInTheDocument();
    expect(screen.queryByTestId('region-row-page.rail-gauche')).not.toBeInTheDocument();
  });

  it('se met à jour quand une app propose une région', () => {
    const system = getRegionSystem();
    render(<RegionsCatalog />);
    expect(screen.queryByTestId('region-row-page.nouvelle')).not.toBeInTheDocument();
    act(() => {
      system.propose('@egen/esm-autre-app', { regions: { 'page.nouvelle': { parent: 'page' } } });
    });
    expect(screen.getByTestId('region-row-page.nouvelle')).toBeInTheDocument();
  });
});
