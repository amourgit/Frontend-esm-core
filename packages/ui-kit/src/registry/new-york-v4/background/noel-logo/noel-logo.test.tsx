import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SnowCappedLogo } from './noel-logo.component';

// Pas de contexte canvas 2D sous happy-dom : on vérifie le rendu DOM et les props.
describe('SnowCappedLogo', () => {
  it('rend le canevas et le contenu superposé', () => {
    render(<SnowCappedLogo src="/logo.svg" className="h-40" />);
    expect(screen.getByRole('img')).toBeInTheDocument();
  });

  it('rend le bouton « secouer » quand interactive, jamais sinon', () => {
    const { unmount } = render(<SnowCappedLogo src="/logo.svg" />);
    expect(screen.getByRole('button')).toBeInTheDocument();
    unmount();
    render(<SnowCappedLogo src="/logo.svg" interactive={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('transmet className et les attributs div', () => {
    render(<SnowCappedLogo src="/logo.svg" className="h-40" aria-label="Fond de Noël" />);
    const root = screen.getByLabelText('Fond de Noël');
    expect(root).toHaveClass('scl-root');
    expect(root).toHaveClass('h-40');
  });
});
