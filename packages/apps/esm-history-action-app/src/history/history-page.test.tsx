import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import actions from '../data/actions.json';
import type { HistoryAction } from '../data/history';
import { HistoryPage } from './history-page.component';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}));

const database = actions as HistoryAction[];

async function renderLoaded() {
  render(<HistoryPage />);
  await screen.findAllByTestId('action-card');
}

describe('HistoryPage', () => {
  it('affiche la timeline complète des actions', async () => {
    render(<HistoryPage />);
    await waitFor(() => expect(screen.getAllByTestId('action-card')).toHaveLength(database.length));
    expect(screen.getAllByText('Ouverture de session').length).toBeGreaterThan(0);
    expect(screen.getAllByText("Création d'une demande de congé").length).toBeGreaterThan(0);
  });

  it('filtre par application', async () => {
    await renderLoaded();
    const rhCount = database.filter((a) => a.meta.app.id === '@egen/esm-rh-app').length;
    fireEvent.change(screen.getByLabelText('historyFilterApp'), {
      target: { value: '@egen/esm-rh-app' },
    });
    await waitFor(() => expect(screen.getAllByTestId('action-card')).toHaveLength(rhCount));
  });

  it('filtre par recherche plein texte', async () => {
    await renderLoaded();
    fireEvent.change(screen.getByLabelText('historySearchPlaceholder'), {
      target: { value: 'congé annuel' },
    });
    const articles = await screen.findAllByTestId('action-card');
    expect(articles.length).toBeGreaterThan(0);
    expect(articles.length).toBeLessThan(database.length);
  });

  it('affiche l’état vide quand aucun filtre ne correspond', async () => {
    await renderLoaded();
    fireEvent.change(screen.getByLabelText('historySearchPlaceholder'), {
      target: { value: 'zzzz-introuvable' },
    });
    expect(await screen.findByText('historyEmpty')).toBeInTheDocument();
  });

  it('déplie le détail JSON complet d’une action', async () => {
    await renderLoaded();
    fireEvent.click(screen.getByRole('button', { name: "Création d'une demande de congé" }));
    expect(await screen.findByText(/"occurredAt"/)).toBeInTheDocument();
    expect(screen.getByText('historyPayloadTitle')).toBeInTheDocument();
    expect(screen.getByText('historyMetaTitle')).toBeInTheDocument();
  });
});
