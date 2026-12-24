import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureRegionSystem, memoryRegionPersistence, RegionsProvider } from '@egen-civitas/esm-regions';
import { describe, expect, it, vi } from 'vitest';
import type { DirectoryEmployee } from '../data/directory-data';
import { FicheLayout } from './fiche-layout.component';
import type { RhFicheRecords } from './use-records';

// Sections dépendant des ports RH / du son : remplacées par des marqueurs.
vi.mock('../../personnes/person-detail-page.component', () => ({
  default: () => <div data-testid="parcours" />,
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

const employee: DirectoryEmployee = {
  id: 'p1',
  firstName: 'Awa',
  lastName: 'Ngoma',
  fullName: 'Awa Ngoma',
  role: 'Ingénieure',
  department: 'Production',
  site: 'Libreville',
  extension: '123',
  phone: '',
  email: 'awa@egen.ga',
  avatar: '',
  status: 'available',
  statusLabel: 'Disponible',
  skills: [],
  group: 'Production',
};

const records: RhFicheRecords = { conges: [], competences: [], documents: [], documentsLoading: false, error: null };

function mount() {
  // `getRegionSystem()` du composant lit le singleton partagé : on le configure ici
  // et on monte le fournisseur sur la même instance.
  const system = configureRegionSystem({ name: 'fiche-test', persistence: memoryRegionPersistence() });
  void system.setContext({ user: 'u' });
  return render(
    <MemoryRouter>
      <RegionsProvider system={system} elementSlot={null}>
        <FicheLayout employee={employee} personId="p1" employees={[employee]} records={records} />
      </RegionsProvider>
    </MemoryRouter>,
  );
}

describe('FicheLayout — arbre de régions', () => {
  it('déclare la racine rh.fiche et ses sections', () => {
    mount();
    // Sans i18n initialisée, `t()` renvoie la clé : les noms de régions sont ces clés.
    // L'enveloppe `data-region-id` précède ses descendants dans l'ordre du document.
    const expected: Array<[string, string]> = [
      ['rhFicheRegionFiche', 'rh.fiche'],
      ['rhFicheRegionIdentity', 'rh.fiche.hero'],
      ['rhFicheRegionSummary', 'rh.fiche.synthese'],
      ['rhFicheShortcuts', 'rh.fiche.raccourcis'],
      ['rhFicheRegionContent', 'rh.fiche.colonnes'],
      ['rhFicheRegionSidebar', 'rh.fiche.colonne-gauche'],
      ['rhFicheRegionMain', 'rh.fiche.colonne-droite'],
      ['rhFicheTabCareer', 'rh.fiche.parcours'],
      ['navLeaves', 'rh.fiche.conges'],
      ['rhFicheTabSkills', 'rh.fiche.competences'],
      ['navDocuments', 'rh.fiche.documents'],
      ['rhFicheRegionContact', 'rh.fiche.contact'],
      ['rhFicheLeaveBalances', 'rh.fiche.soldes'],
      ['rhFicheTeam', 'rh.fiche.equipe'],
      ['rhFicheActivity', 'rh.fiche.activite'],
      ['rhFicheRegionFooter', 'rh.fiche.pied'],
    ];
    for (const [name, regionId] of expected) {
      expect(screen.getAllByRole('region', { name })[0]).toHaveAttribute('data-region-id', regionId);
    }
  });

  it('rend le contenu des sections dans leurs régions', () => {
    mount();
    expect(screen.getByTestId('hero')).toBeInTheDocument();
    expect(screen.getByTestId('parcours')).toBeInTheDocument();
    expect(screen.getByTestId('contact')).toBeInTheDocument();
    expect(screen.getByTestId('soldes')).toBeInTheDocument();
  });
});
