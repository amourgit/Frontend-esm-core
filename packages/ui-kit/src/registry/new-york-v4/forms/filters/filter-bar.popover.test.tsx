import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import * as React from 'react';
import type * as MotionReact from 'motion/react';

// happy-dom ne sait pas annuler les animations WAAPI : sans ça, le cleanup
// du test rejette une AbortError non gérée quand le popover se démonte.
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof MotionReact>();
  return { ...actual, useReducedMotion: () => true };
});

import { FilterBar, type Filter, type FilterFieldDef } from './filter-bar.component';

const fields: FilterFieldDef[] = [
  {
    id: 'dimension',
    label: 'Dimension',
    type: 'select',
    operators: [{ value: 'is', label: 'est' }],
    options: [{ value: 'a', label: 'A' }],
  },
];

function Harness({ label }: { label: string }) {
  const [filters, setFilters] = React.useState<Filter[]>([]);
  return <FilterBar fields={fields} value={filters} onChange={setFilters} aria-label={label} />;
}

const rect = (top: number, left: number) =>
  ({
    top,
    left,
    bottom: top + 20,
    right: left + 80,
    width: 80,
    height: 20,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

describe('FilterBar popover — ancrage multi-instances', () => {
  it('la 2e instance ouvre son popover sur SON bouton, pas celui de la 1re', async () => {
    render(
      <div>
        <Harness label="filtres A" />
        <Harness label="filtres B" />
      </div>,
    );
    const bars = screen.getAllByRole('toolbar');
    const addA = within(bars[0]).getByRole('button', { name: 'Ajouter un filtre' });
    const addB = within(bars[1]).getByRole('button', { name: 'Ajouter un filtre' });
    addA.getBoundingClientRect = vi.fn(() => rect(10, 10));
    addB.getBoundingClientRect = vi.fn(() => rect(300, 300));

    fireEvent.click(addB);

    const dialog = await screen.findByRole('dialog');
    // Ancre = addB (top 300, left 300) → popover juste en dessous à gauche.
    // Avec l'ancien document.querySelector global, l'ancre aurait été addA
    // (top 10, left 10) et le popover serait apparu en haut à gauche.
    await waitFor(() => {
      expect(dialog).toHaveStyle({ left: '300px' });
    });
    expect(dialog).toHaveStyle({ top: '326px' });
  });
});
