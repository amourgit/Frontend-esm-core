import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { Languages, LogOut } from 'lucide-react';
import { PanelItem } from './index';

const Icon = ({ className, size }: { className?: string; size?: number }) => (
  <svg data-testid="icon" width={size} height={size} className={className} />
);

describe('PanelItem', () => {
  it('rend une ligne avec icône, libellé et valeur, cliquable via onSelect', async () => {
    const onSelect = vi.fn();
    render(
      <ul>
        <PanelItem icon={Languages} label="Langue" value="English" onSelect={onSelect} />
      </ul>,
    );

    const item = screen.getByRole('menuitem', { name: /Langue/ });
    expect(item).toHaveTextContent('English');
    await userEvent.click(item);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('rend un lien quand href est fourni', () => {
    render(
      <ul>
        <PanelItem icon={Icon} label="Profil" href="/profile" />
      </ul>,
    );

    expect(screen.getByRole('menuitem', { name: /Profil/ })).toHaveAttribute('href', '/profile');
  });

  it('garde le trailing hors de la zone cliquable (pas d’interactif imbriqué)', async () => {
    const onSelect = vi.fn();
    const onSwitch = vi.fn();
    render(
      <ul>
        <PanelItem
          icon={Icon}
          label="Hors ligne"
          onSelect={onSelect}
          trailing={
            <button type="button" onClick={onSwitch}>
              basculer
            </button>
          }
        />
      </ul>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'basculer' }));
    expect(onSwitch).toHaveBeenCalledOnce();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('affiche la description et marque la ligne destructive', () => {
    render(
      <ul>
        <PanelItem icon={LogOut} label="Se déconnecter" description="Fin de session" destructive onSelect={vi.fn()} />
      </ul>,
    );

    const item = screen.getByRole('menuitem', { name: /Se déconnecter/ });
    expect(item).toHaveTextContent('Fin de session');
    expect(item).toHaveClass('text-destructive');
  });

  it('sans action ni href, rend une ligne en lecture seule', () => {
    render(
      <ul>
        <PanelItem icon={Icon} label="Statut" value="Actif" />
      </ul>,
    );

    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(screen.getByText('Actif')).toBeInTheDocument();
  });
});
