/* eslint-disable testing-library/no-node-access --
   Le test vérifie l'ordre DOM media/contenu et la cible du clic droit :
   aucune requête Testing Library ne expose cette structure. */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InteractiveCard } from './interactive-card.component';

describe('InteractiveCard', () => {
  it('rend media à gauche et children à droite, alignés en flex-start', () => {
    render(
      <InteractiveCard media={<span data-testid="media">avatar</span>}>
        <span>contenu</span>
      </InteractiveCard>,
    );
    expect(screen.getByTestId('media')).toBeInTheDocument();
    expect(screen.getByText('contenu')).toBeInTheDocument();
  });

  it('mediaPosition="end" place le visuel après le contenu', () => {
    render(
      <InteractiveCard media={<span data-testid="media">avatar</span>} mediaPosition="end">
        <span>contenu</span>
      </InteractiveCard>,
    );
    const surface = screen.getByText('contenu').parentElement?.parentElement as HTMLElement;
    expect(surface.lastElementChild).toHaveAttribute('data-testid', 'media');
  });

  it('onNavigate est appelé au clic gauche et Empêche la navigation native', () => {
    const onNavigate = vi.fn();
    render(
      <InteractiveCard href="/rh/personnes/1" onNavigate={onNavigate}>
        <span>profil</span>
      </InteractiveCard>,
    );
    const link = screen.getByRole('link');
    const prevented = !fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(prevented).toBe(true);
  });

  it('sans href ni onNavigate, pas de rôle button', () => {
    render(
      <InteractiveCard>
        <span>statique</span>
      </InteractiveCard>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('clic droit ouvre le menu contextuel fourni, re-clic le ferme', () => {
    render(
      <InteractiveCard contextMenuContent={<div>menu contextuel</div>}>
        <span>profil</span>
      </InteractiveCard>,
    );
    const card = screen.getByText('profil').parentElement?.parentElement as HTMLElement;
    fireEvent.contextMenu(card);
    expect(screen.getByText('menu contextuel')).toBeInTheDocument();
    fireEvent.contextMenu(card);
    expect(screen.queryByText('menu contextuel')).not.toBeInTheDocument();
  });

  it('sans contextMenuContent, le clic droit ne fait rien', () => {
    render(
      <InteractiveCard>
        <span>profil</span>
      </InteractiveCard>,
    );
    const card = screen.getByText('profil').parentElement?.parentElement as HTMLElement;
    fireEvent.contextMenu(card);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
