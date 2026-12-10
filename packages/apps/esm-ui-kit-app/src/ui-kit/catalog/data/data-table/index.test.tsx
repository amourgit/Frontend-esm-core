import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import entry from './index';

// L'entrée catalogue teste le composant @egen-civitas/ui-kit avec des données mocks —
// exactement le rôle d'une app consommatrice du kit.

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

vi.mock('@egen-civitas/ui-kit/internal', () => ({
  showToast: vi.fn(),
}));

const { component: DataTable, defaultProps } = entry;

describe('catalog data-table (vitrine @egen-civitas/ui-kit)', () => {
  it('rend le composant du package avec les données de démo', () => {
    render(<DataTable {...defaultProps} />);
    expect(screen.getByRole('columnheader', { name: 'Nom' })).toBeInTheDocument();
    expect(screen.getByText('Collaborateur 01')).toBeInTheDocument();
    // 14 lignes, pageSize 5 → 3 pages
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });

  it('les actions de démo déclenchent showToast', async () => {
    const { showToast } = await import('@egen-civitas/ui-kit/internal');
    render(<DataTable {...defaultProps} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Voir' })[0]);
    expect(showToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Fiche de Collaborateur 01' }));
  });
});
