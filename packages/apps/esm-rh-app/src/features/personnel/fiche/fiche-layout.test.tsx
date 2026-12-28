import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureRegionSystem, memoryRegionPersistence, RegionsProvider } from '@egen-civitas/esm-regions';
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
    // Les sections hors onglets sont toujours montées.
    const expected: Array<[string, string]> = [
      ['rhFicheRegionFiche', 'rh.fiche'],
      ['rhFicheRegionIdentity', 'rh.fiche.hero'],
      ['rhFicheRegionSummary', 'rh.fiche.synthese'],
      ['rhFicheShortcuts', 'rh.fiche.raccourcis'],
      ['rhFicheRegionContent', 'rh.fiche.colonnes'],
      ['rhFicheRegionSidebar', 'rh.fiche.colonne-gauche'],
      ['rhFicheRegionMain', 'rh.fiche.colonne-droite'],
      ['rhFicheRegionContact', 'rh.fiche.contact'],
      ['rhFicheLeaveBalances', 'rh.fiche.soldes'],
      ['rhFicheTeam', 'rh.fiche.equipe'],
      ['rhFicheSphere', 'rh.fiche.sphere'],
      ['rhFicheActivity', 'rh.fiche.activite'],
      ['rhFicheRegionFooter', 'rh.fiche.pied'],
    ];
    // L'enveloppe `data-region-id` précède ses descendants dans l'ordre du document.
    for (const [name, regionId] of expected) {
      expect(screen.getAllByRole('region', { name })[0]).toHaveAttribute('data-region-id', regionId);
    }
    // Cinq sections de la colonne principale sont des onglets ; seul l'onglet
    // actif est monté, les autres ne le sont qu'au clic.
    expect(screen.getAllByRole('tab')).toHaveLength(7);
    expect(screen.getAllByRole('region', { name: 'rhPersonnesInformation' })[0]).toHaveAttribute(
      'data-region-id',
      'rh.fiche.informations',
    );
    expect(screen.queryByRole('region', { name: 'rhPersonnesEmployments' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'navLeaves' })).not.toBeInTheDocument();
  });

  it('monte le contenu de chaque section dans son onglet', () => {
    mount();
    expect(screen.getByTestId('hero')).toBeInTheDocument();
    expect(screen.getByTestId('informations')).toBeInTheDocument();
    expect(screen.queryByTestId('relations')).not.toBeInTheDocument();

    // « Relations de travail » : la section informations est démontée, relations montée.
    // Radix active un onglet au `mousedown` (pas au `click`).
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'rhPersonnesEmployments' }));
    expect(screen.getByTestId('relations')).toBeInTheDocument();
    expect(screen.queryByTestId('informations')).not.toBeInTheDocument();

    // Chaque onglet monte sa région au clic.
    const tabs: Array<[string, string]> = [
      ['rhPersonnesInformation', 'rh.fiche.informations'],
      ['rhPersonnesEmployments', 'rh.fiche.relations'],
      ['navLeaves', 'rh.fiche.conges'],
      ['rhFicheTabSkills', 'rh.fiche.competences'],
      ['navDocuments', 'rh.fiche.documents'],
      ['navTraining', 'rh.fiche.formations'],
      ['rhCommonActions', 'rh.fiche.actions'],
    ];
    for (const [tabName] of tabs) {
      fireEvent.mouseDown(screen.getByRole('tab', { name: tabName }));
      expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    }
    // Retour sur le premier onglet : son contenu est de nouveau monté.
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'rhPersonnesInformation' }));
    expect(screen.getByTestId('informations')).toBeInTheDocument();
  });
});
