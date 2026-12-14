import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@egen-civitas/esm-framework', () => ({
  ConfigurableLink: ({ to, onBeforeNavigate: _before, ...props }: { to: string; onBeforeNavigate?: unknown }) => (
    <a href={to} {...props} />
  ),
  useConfig: () => ({ externalRefLinks: [] }),
}));
vi.mock('@egen/ui-kit/internal', () => ({ resolveWorkbenchIcon: () => undefined }));
// Sans WebGL, le CoinRackSelector se replie sur une liste de liens : c'est elle qui est testée ici.
vi.mock('three', () => ({}));
vi.mock('../catalog/application-catalog', () => ({
  useApplicationCatalog: () => ({
    loading: false,
    applications: [
      { id: 'section:annuaire', name: 'Annuaire', route: 'annuaire/contacts', source: 'internal' },
      { id: 'external:studio', name: 'Studio', route: 'studio', source: 'external' },
    ],
  }),
}));

import ApplicationsPage from './applications.component';

const names = () => screen.queryAllByRole('link').map((link) => link.textContent);

describe('page des applications', () => {
  it('liste toutes les applications, internes et externes', () => {
    render(<ApplicationsPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(names()).toEqual(expect.arrayContaining(['Annuaire', 'Studio']));
    expect(screen.getByRole('status')).toHaveTextContent('2 / 2');
  });

  it('filtre par origine puis par recherche (sans tenir compte des accents)', async () => {
    render(<ApplicationsPage />);
    await userEvent.click(screen.getByRole('button', { name: /externes|external/i }));
    expect(screen.getByRole('status')).toHaveTextContent('1 / 2');
    expect(names()).not.toContain('Annuaire');
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('0 / 2');
    expect(screen.getByText(/aucune|no application/i)).toBeInTheDocument();
  });
});
