import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Timeline } from './timeline.component';

describe('Timeline', () => {
  it('affiche le titre et le bloc aside pour chaque entrée', () => {
    render(
      <Timeline
        data={[
          {
            title: '12/12/2026 · 3',
            aside: <div>Mini-bilan jour</div>,
            content: <div>Événements du jour</div>,
          },
        ]}
      />,
    );
    // Le titre apparaît deux fois : colonne sticky (desktop) + au-dessus du
    // contenu (mobile) — le bilan aside est rendu dans les deux contextes.
    expect(screen.getAllByText('12/12/2026 · 3').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Mini-bilan jour').length).toBe(2);
    expect(screen.getByText('Événements du jour')).toBeInTheDocument();
  });
});
