import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import actions from '../data/actions.json';
import type { HistoryAction } from '../data/history';
import { RecentActionsCard } from './recent-actions-card.component';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}));

const database = actions as HistoryAction[];

describe('RecentActionsCard', () => {
  it('affiche les 5 actions les plus récentes par défaut', () => {
    render(<RecentActionsCard actions={database} onViewAll={() => {}} />);
    expect(screen.getAllByTestId('widget-row')).toHaveLength(5);
    expect(screen.getByTestId('widget-view-all')).toBeInTheDocument();
  });

  it('déroule jusqu’à 10 actions via « Afficher plus »', () => {
    render(<RecentActionsCard actions={database} />);
    fireEvent.click(screen.getByRole('button', { name: 'widgetShowMore' }));
    expect(screen.getAllByTestId('widget-row')).toHaveLength(10);
    expect(screen.getByRole('button', { name: 'widgetShowLess' })).toBeInTheDocument();
  });

  it('n’affiche pas le bouton dérouler quand 5 actions ou moins', () => {
    render(<RecentActionsCard actions={database.slice(0, 5)} />);
    expect(screen.getAllByTestId('widget-row')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: 'widgetShowMore' })).not.toBeInTheDocument();
  });

  it('ouvre la fiche détaillée d’une action puis revient à la liste', async () => {
    render(<RecentActionsCard actions={database} />);
    fireEvent.click(screen.getAllByTestId('widget-row')[0]!);
    expect(await screen.findByTestId('widget-detail')).toBeInTheDocument();
    expect(screen.getAllByText(database[0]!.meta.actionLabel).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'widgetBack' }));
    await waitFor(() => expect(screen.queryByTestId('widget-detail')).not.toBeInTheDocument());
    expect(screen.getAllByTestId('widget-row')).toHaveLength(5);
  });

  it('appelle onViewAll au clic sur « Tout voir »', () => {
    const onViewAll = vi.fn();
    render(<RecentActionsCard actions={database} onViewAll={onViewAll} />);
    fireEvent.click(screen.getByTestId('widget-view-all'));
    expect(onViewAll).toHaveBeenCalledTimes(1);
  });

  it('affiche l’état vide sans action', () => {
    render(<RecentActionsCard actions={[]} />);
    expect(screen.getByText('widgetEmpty')).toBeInTheDocument();
  });
});
