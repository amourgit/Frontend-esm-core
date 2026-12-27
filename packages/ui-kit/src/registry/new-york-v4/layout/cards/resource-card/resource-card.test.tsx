import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResourceCard, ResourceCardGrid } from './index';

describe('ResourceCard', () => {
  it('rend un lien couvrant la carte quand `href` est fourni', () => {
    render(<ResourceCard image="a.png" title="Titre" href="/x" actionLabel="Lire Titre" />);
    expect((screen.getByRole('link', { name: 'Lire Titre' }) as HTMLAnchorElement).pathname).toBe('/x');
  });

  it('rend sinon un bouton, sans déclenchement depuis les actions secondaires', () => {
    const onClick = vi.fn();
    render(
      <ResourceCardGrid aria-label="Grille">
        <ResourceCard
          image="a.png"
          title="Titre"
          onClick={onClick}
          actionLabel="Ouvrir Titre"
          actions={<button type="button">Appeler</button>}
        />
      </ResourceCardGrid>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Appeler' }));
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir Titre' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
