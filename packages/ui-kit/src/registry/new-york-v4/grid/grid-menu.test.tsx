import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { GridMenu, GridMenuItem, GridMenuRow } from './grid-menu';

// Le calque de survol est un span aria-hidden sans rôle : pas de requête
// Testing Library dédiée, d'où l'accès DOM direct ci-dessous.
/* eslint-disable testing-library/no-node-access */

// =============================================================================
//  GridMenu — contrat de rendu et de survol
//  happy-dom n'implémente pas WAAPI (el.animate) : le composant bascule alors
//  sur son repli (écriture directe du style), ce qui rend le test déterministe.
// =============================================================================

const renderMenu = (itemProps: Partial<Parameters<typeof GridMenuItem>[0]> = {}, menuProps = {}) =>
  render(
    <GridMenu {...menuProps}>
      <GridMenuRow columns={2}>
        <GridMenuItem
          icon={() => <svg data-testid="icon" />}
          label="Premier"
          href="https://example.com"
          {...itemProps}
        />
        <GridMenuItem label="Action" onSelect={vi.fn()} />
        <GridMenuItem label="Statique" caption="Info" />
      </GridMenuRow>
    </GridMenu>,
  );

const overlayOf = (el: HTMLElement) => el.querySelector('[aria-hidden="true"]') as HTMLElement;

describe('GridMenu', () => {
  it('rend les rangées et les cases : lien externe auto, bouton, case statique', () => {
    renderMenu();

    const link = screen.getByRole('link', { name: 'Premier' });
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');

    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument();
    // Case sans href ni onSelect : pas de rôle interactif.
    expect(screen.queryByRole('link', { name: 'Statique' })).not.toBeInTheDocument();
    // Le calque duplique le contenu : la légende apparaît deux fois.
    expect(screen.getAllByText('Info')).toHaveLength(2);
  });

  it('expose les attributs de configuration sur la case', () => {
    renderMenu({ size: 'lg', flip: 'primary', hover: 'fade', direction: 'left' });

    const item = screen.getByRole('link', { name: 'Premier' });
    expect(item).toHaveAttribute('data-size', 'lg');
    expect(item).toHaveAttribute('data-flip', 'primary');
    expect(item).toHaveAttribute('data-hover', 'fade');
    expect(item).toHaveAttribute('data-direction', 'left');
    expect(screen.getByRole('button', { name: 'Action' })).toHaveAttribute('data-size', 'md');
  });

  it('le survol révèle le calque (clip-path plein) puis le replie au départ', () => {
    renderMenu();

    const link = screen.getByRole('link', { name: 'Premier' });
    const overlay = overlayOf(link);
    expect(overlay.style.clipPath).toContain('polygon');

    fireEvent.mouseOver(link, { clientX: 4, clientY: 4 });
    // Repli sans WAAPI : le style final est écrit directement.
    expect(overlay).toHaveStyle({ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)' });

    fireEvent.mouseOut(link, { clientX: 4, clientY: 4 });
    expect(overlay).not.toHaveStyle({ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)' });
  });

  it('hover="fade" pilote l’opacité du calque', () => {
    renderMenu({ hover: 'fade' });

    const link = screen.getByRole('link', { name: 'Premier' });
    const overlay = overlayOf(link);
    expect(overlay.className).toContain('opacity-0');

    fireEvent.mouseOver(link);
    expect(overlay).toHaveStyle({ opacity: '1' });
    fireEvent.mouseOut(link);
    expect(overlay).toHaveStyle({ opacity: '0' });
  });

  it('hover="none" ne rend aucun calque', () => {
    renderMenu({ hover: 'none' });
    const link = screen.getByRole('link', { name: 'Premier' });
    expect(link.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('divided=false passe les cases en tuiles arrondies', () => {
    renderMenu({}, { divided: false });
    const link = screen.getByRole('link', { name: 'Premier' });
    expect(link).toHaveClass('rounded-[max(0px,calc(var(--radius,0.625rem)_-_4px))]');
    expect(link).toHaveClass('bg-card');
  });

  it('une case désactivée perd son href et son interaction', () => {
    renderMenu({ disabled: true });
    const item = screen.getByLabelText('Premier');
    expect(item).not.toHaveAttribute('href');
    expect(item).toHaveAttribute('aria-disabled', 'true');
  });
});
