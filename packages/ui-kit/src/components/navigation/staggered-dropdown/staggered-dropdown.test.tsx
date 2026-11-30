import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Pencil, Share2, Trash2 } from 'lucide-react';
import { StaggeredDropdown, type StaggeredDropdownItem } from './index';

const items: StaggeredDropdownItem[] = [
  { key: 'edit', label: 'Modifier', icon: Pencil, onSelect: vi.fn() },
  { key: 'share', label: 'Partager', icon: Share2, onSelect: vi.fn() },
  { key: 'remove', label: 'Supprimer', icon: Trash2, disabled: true },
];

describe('StaggeredDropdown', () => {
  it('ouvre au clic sur le déclencheur par défaut et ferme à la sélection', () => {
    const onSelect = vi.fn();
    render(<StaggeredDropdown label="Actions" items={[{ key: 'a', label: 'Alpha', onSelect }]} />);

    const trigger = screen.getByRole('button', { name: /Actions/ });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(screen.getByText('Alpha'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('rend les options avec icônes et désactive les items disabled', () => {
    render(<StaggeredDropdown items={items} open />);
    expect(screen.getByText('Modifier')).toBeInTheDocument();
    expect(screen.getByText('Partager')).toBeInTheDocument();
    const remove = screen.getAllByRole('listitem')[2];
    expect(remove).toHaveTextContent('Supprimer');
    expect(remove).toHaveClass('opacity-50');
  });

  it('supporte le déclencheur sur mesure et le mode contrôlé', () => {
    const onOpenChange = vi.fn();
    render(
      <StaggeredDropdown
        open={false}
        onOpenChange={onOpenChange}
        items={items}
        trigger={({ open, toggle }) => (
          <button type="button" onClick={toggle} aria-expanded={open}>
            …
          </button>
        )}
      />,
    );
    const trigger = screen.getByRole('button', { name: '…' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('ouvre au survol quand openOnHover est actif', async () => {
    render(<StaggeredDropdown items={items} openOnHover />);
    const trigger = screen.getByRole('button', { name: /Options/ });
    fireEvent.mouseOver(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.mouseOut(trigger);
    await new Promise((r) => setTimeout(r, 250));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
