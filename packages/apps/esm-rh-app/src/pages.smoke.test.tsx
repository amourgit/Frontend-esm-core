import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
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
  ['rh/postes/:id', 'rh/postes/position-gestionnaire-rh', () => import('./features/postes/poste-detail-page.component')],
  ['rh/recrutement', 'rh/recrutement', () => import('./features/recrutement/recrutement-page.component')],
  ['rh/temps', 'rh/temps', () => import('./features/temps/temps-page.component')],
];

describe('écrans RH', () => {
  it.each(PAGES)('%s se monte sans erreur', async (pattern, path, load) => {
    const Page = (await load()).default;
    render(
      <RhDataProvider>
        <MemoryRouter initialEntries={[`/${path}`]}>
          <Routes>
            <Route path={pattern} element={<Page />} />
          </Routes>
        </MemoryRouter>
      </RhDataProvider>,
    );
    await waitFor(() => expect(screen.queryAllByRole('heading').length).toBeGreaterThan(0), { timeout: 8000 });
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
