/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureRegionSystem, memoryRegionPersistence } from '@egen-civitas/esm-regions';
import { ComponentContext } from '@egen-civitas/esm-react-utils';
import { describe, expect, it, vi } from 'vitest';
import type { DirectoryEmployee } from '../data/directory-data';
import { FicheLayout } from './fiche-layout.component';
import type { RhFicheRecords } from './use-records';

// Sections dépendant des ports RH / du son : remplacées par des marqueurs.
vi.mock('../../personnes/person-detail-page.component', () => ({
  default: ({ sections }: { sections?: { information?: boolean; employment?: boolean } }) => (
    <div data-testid={sections?.employment ? 'relations' : 'informations'} />
  ),
}));
vi.mock('./collaborateur-contact-info-card.component', () => ({
  CollaborateurContactInfoCard: () => <div data-testid="contact" />,
}));
vi.mock('./fiche-hero.component', () => ({
  FicheHero: () => <div data-testid="hero" />,
}));
vi.mock('./fiche-soldes.component', () => ({
  FicheSoldes: () => <div data-testid="soldes" />,
}));

vi.mock('./fiche-formations.component', () => ({
  FicheFormations: () => <div data-testid="formations" />,
}));
vi.mock('./fiche-actions.component', () => ({
  FicheActions: () => <div data-testid="actions" />,
}));
vi.mock('./fiche-sphere.component', () => ({
  FicheSphere: () => <div data-testid="sphere" />,
}));
vi.mock('./fiche-presence.component', () => ({
  FichePresence: () => <div data-testid="presence" />,
}));

const employee: DirectoryEmployee = {
  id: 'p1',
  firstName: 'Awa',
  lastName: 'Ngoma',
  fullName: 'Awa Ngoma',
  role: 'Ingénieure',
  department: 'Production',
  dimension: 'Libreville',
  extension: '123',
  phone: '',
  email: 'awa@egen.ga',
  avatar: '',
  status: 'available',
  statusLabel: 'Disponible',
  outOfService: false,
  category: 'EMPLOYEE',
  skills: [],
  group: 'Production',
};

const records: RhFicheRecords = { conges: [], competences: [], documents: [], documentsLoading: false, error: null };

function mount() {
  // La mise en page lit le singleton partagé et fournit elle-même ses régions.
  const system = configureRegionSystem({ name: 'fiche-test', persistence: memoryRegionPersistence() });
  void system.setContext({ user: 'u' });
  return render(
    <MemoryRouter>
      <ComponentContext.Provider value={{ moduleName: '@egen/esm-rh-app', featureName: 'rh', extension: undefined }}>
        <FicheLayout employee={employee} personId="p1" employees={[employee]} records={records} />
      </ComponentContext.Provider>
    </MemoryRouter>,
  );
}

const element = (id: string) => document.querySelector(`[data-element-id="${id}"]`);

describe('FicheLayout — sur la mise en page commune', () => {
  it('range chaque bloc dans sa colonne', () => {
    mount();
    const blocks = {
      gauche: ['synthese', 'sphere', 'raccourcis', 'contact', 'soldes', 'equipe', 'presence', 'activite', 'pied'],
      principale: ['identite', 'onglets'],
    };
    for (const [column, keys] of Object.entries(blocks)) {
      const region = document.querySelector(`[data-region-id="rh.fiche.${column}"]`);
      for (const key of keys) expect(region?.contains(element(`rh.fiche.${column}.${key}`))).toBe(true);
    }
    expect(screen.getByTestId('hero')).toBeInTheDocument();
  });

  it('monte le contenu de l’onglet choisi seulement', () => {
    mount();
    expect(screen.getAllByRole('tab')).toHaveLength(7);
    expect(screen.getByTestId('informations')).toBeInTheDocument();
    // Radix active un onglet au `mousedown` (pas au `click`).
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'rhPersonnesEmployments' }));
    expect(screen.getByTestId('relations')).toBeInTheDocument();
    // Le DOM simulé garde le contenu d'un panneau fermé (Radix attend une fin d'animation qui n'arrive pas) :
    // on juge sur le panneau affiché.
    const active = document.querySelector<HTMLElement>('[data-slot="tabs-content"][data-state="active"]')!;
    expect(within(active).getByTestId('relations')).toBeInTheDocument();
    expect(within(active).queryByTestId('informations')).not.toBeInTheDocument();
  });
});
