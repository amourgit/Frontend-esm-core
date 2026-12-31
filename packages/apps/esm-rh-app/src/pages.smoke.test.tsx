import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ComponentContext } from '@egen-civitas/esm-react-utils';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_PERSON_MME_N } from './data/demo/seed';
import { RhDataProvider } from './shared/rh-data.context';

// Monte chaque écran avec les données de démonstration : il attrape les plantages
// au rendu. Il ne juge ni la mise en page ni les interactions.
const PAGES: Array<[string, string, () => Promise<{ default: React.ComponentType }>]> = [
  ['rh/conges', 'rh/conges', () => import('./features/conges/conges-page.component')],
  ['rh/validations', 'rh/validations', () => import('./features/validations/validations-page.component')],
  ['rh/reglages', 'rh/reglages', () => import('./features/reglages/reglages-page.component')],
  ['rh/parcours', 'rh/parcours', () => import('./features/parcours/parcours-page.component')],
  ['rh/formations', 'rh/formations', () => import('./features/formations/formations-page.component')],
  ['rh/emplois', 'rh/emplois', () => import('./features/emplois/emplois-page.component')],
  [
    'rh/postes/:id',
    'rh/postes/position-gestionnaire-rh',
    () => import('./features/postes/poste-detail-page.component'),
  ],
  ['rh/recrutement', 'rh/recrutement', () => import('./features/recrutement/recrutement-page.component')],
  ['rh/recrutement/besoins', 'rh/recrutement/besoins', () => import('./features/recrutement/besoins-page.component')],
  ['rh/recrutement/suivi', 'rh/recrutement/suivi', () => import('./features/recrutement/suivi-page.component')],
  ['rh/temps', 'rh/temps', () => import('./features/temps/temps-page.component')],
  [
    'rh/evenements-presence',
    'rh/evenements-presence',
    () => import('./features/evenements-presence/evenements-presence-page.component'),
  ],
  ['rh/temps/planning', 'rh/temps/planning', () => import('./features/temps/planning-page.component')],
  ['rh/temps/configuration', 'rh/temps/configuration', () => import('./features/temps/configuration-page.component')],
  ['rh/temps/regles', 'rh/temps/regles', () => import('./features/temps/rules-page.component')],
  ['rh/temps/coverage', 'rh/temps/coverage', () => import('./features/temps/planning/coverage-tab.component')],
  ['rh/temps/counters', 'rh/temps/counters', () => import('./features/temps/planning/counters-tab.component')],
  ['rh', 'rh', () => import('./features/home/home-page.component')],
  ['rh/moi', 'rh/moi', () => import('./features/moi/moi-page.component')],
  ['rh/organisation', 'rh/organisation', () => import('./features/organisation/organisation-page.component')],
  ['rh/personnes', 'rh/personnes', () => import('./features/personnel/personnel-page.component')],
  ['rh/personnes/gestion', 'rh/personnes/gestion', () => import('./features/personnel/person-create-page.component')],
  [
    'rh/personnes/:id',
    `rh/personnes/${DEMO_PERSON_MME_N}`,
    () => import('./features/personnel/fiche/fiche-page.component'),
  ],
  ['rh/postes', 'rh/postes', () => import('./features/postes/postes-page.component')],
  ['rh/metiers', 'rh/metiers', () => import('./features/metiers/metiers-page.component')],
  ['rh/equipe', 'rh/equipe', () => import('./features/equipe/equipe-page.component')],
  ['rh/performance', 'rh/performance', () => import('./features/performance/performance-page.component')],
  ['rh/rapports', 'rh/rapports', () => import('./features/rapports/rapports-page.component')],
  ['rh/mobilite/appels', 'rh/mobilite/appels', () => import('./features/mobilite/appels-page.component')],
  [
    'rh/mobilite/reorganisations',
    'rh/mobilite/reorganisations',
    () => import('./features/mobilite/reorganisation-page.component'),
  ],
  ['rh/mobilite', 'rh/mobilite', () => import('./features/mobilite/mobilite-page.component')],
  ['rh/mobilite/nouveau', 'rh/mobilite/nouveau', () => import('./features/mobilite/movement-new-page.component')],
  [
    'rh/mobilite/parametrage',
    'rh/mobilite/parametrage',
    () => import('./features/mobilite/mobility-settings-page.component'),
  ],
  [
    'rh/frais',
    'rh/frais',
    async () => {
      const Page = (await import('./features/dossiers/records-page.component')).default;
      return { default: () => <Page domain="frais" /> };
    },
  ],
  [
    'rh/dossier-employe',
    'rh/dossier-employe',
    () => import('./features/dossiers/explorateur/employee-file-page.component'),
  ],
  [
    'rh/relations',
    'rh/relations',
    async () => {
      const Page = (await import('./features/dossiers/records-page.component')).default;
      return { default: () => <Page domain="relations" /> };
    },
  ],
];

describe('écrans RH', () => {
  it.each(PAGES)('%s se monte sans erreur', async (pattern, path, load) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Page = (await load()).default;
    render(
      // Comme en production, où le cycle de vie de l'app fournit le contexte des slots d'extensions.
      <ComponentContext.Provider value={{ moduleName: '@egen/esm-rh-app', featureName: 'rh', extension: undefined }}>
        <RhDataProvider>
          <MemoryRouter initialEntries={[`/${path}`]}>
            <Routes>
              <Route path={pattern} element={<Page />} />
            </Routes>
          </MemoryRouter>
        </RhDataProvider>
      </ComponentContext.Provider>,
    );
    await waitFor(() => expect(screen.queryAllByRole('heading').length).toBeGreaterThan(0), { timeout: 8000 });
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
