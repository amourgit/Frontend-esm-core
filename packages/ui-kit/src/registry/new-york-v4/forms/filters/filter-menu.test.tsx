import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  FilterMenu,
  buildFilterMenuGroups,
  filtersToMenuValue,
  menuValueToFilters,
  useFilterMenu,
} from './filter-menu.component';
import type { Filter, FilterSchema } from './filter-bar.component';

const groups = [
  {
    id: 'role',
    label: 'Poste',
    chipPrefix: 'Poste : ',
    options: [
      { id: 'dev', label: 'Développeur' },
      { id: 'rh', label: 'RH' },
    ],
  },
  {
    id: 'site',
    label: 'Site',
    collapsible: false as const,
    options: [{ id: 'lbv', label: 'Libreville' }],
  },
];

describe('FilterMenu', () => {
  it('rend les compartiments et coche une option', () => {
    const onChange = vi.fn();
    render(<FilterMenu groups={groups} onChange={onChange} />);

    const option = screen.getByRole('checkbox', { name: 'Développeur' });
    fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith({ role: ['dev'] });
  });

  it('affiche la chip et permet de la retirer', () => {
    const onChange = vi.fn();
    render(<FilterMenu groups={groups} value={{ role: ['dev'] }} onChange={onChange} />);

    expect(screen.getByText('Poste : Développeur')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retirer Poste : Développeur' }));
    expect(onChange).toHaveBeenCalledWith({ role: [] });
  });

  it('efface tout via le bouton clear', () => {
    const onChange = vi.fn();
    render(<FilterMenu groups={groups} value={{ role: ['dev'], site: ['lbv'] }} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tout effacer' }));
    expect(onChange).toHaveBeenCalledWith({});
  });

  it('respecte le mode non contrôlé (defaultValue)', () => {
    render(<FilterMenu groups={groups} defaultValue={{ site: ['lbv'] }} />);
    expect(screen.getByRole('checkbox', { name: 'Libreville' })).toBeChecked();
  });
});

describe('pont FilterSchema ↔ FilterMenu', () => {
  const schema: FilterSchema = {
    fields: [
      {
        id: 'dimension',
        label: 'Dimension',
        type: 'select',
        options: [
          { value: 'prod', label: 'Production' },
          { value: 'info', label: 'Informatique' },
        ],
      },
      { id: 'note', label: 'Note', type: 'number' },
      { id: 'actif', label: 'Actif', type: 'boolean' },
    ],
  };

  it('ne propose en compartiments que les champs à options (select + boolean)', () => {
    const built = buildFilterMenuGroups(schema, []);
    expect(built.map((g) => g.id)).toEqual(['dimension', 'actif']);
    expect(built[1].options).toEqual([
      { id: 'true', label: 'Oui' },
      { id: 'false', label: 'Non' },
    ]);
  });

  it('convertit les sélections en Filter[] is_any_of et préserve les autres filtres', () => {
    const filters: Filter[] = [
      { id: 'f1', field: 'note', operator: 'gte', values: ['10'] },
      { id: 'f2', field: 'dimension', operator: 'is_any_of', values: ['prod'] },
    ];
    const groupsBuilt = buildFilterMenuGroups(schema, filters);
    const value = { ...filtersToMenuValue(groupsBuilt, filters), actif: ['true'] };
    const next = menuValueToFilters(groupsBuilt, value, filters);

    // Le filtre « note » (hors compartiments) est conservé tel quel.
    expect(next).toContainEqual({ id: 'f1', field: 'note', operator: 'gte', values: ['10'] });
    // « dimension » garde son id existant, « actif » devient is_any_of.
    expect(next).toContainEqual({ id: 'f2', field: 'dimension', operator: 'is_any_of', values: ['prod'] });
    expect(next).toContainEqual(expect.objectContaining({ field: 'actif', operator: 'is_any_of', values: ['true'] }));
  });

  it('useFilterMenu câble groups/value/onChange sur l’état Filter[]', () => {
    function Harness() {
      const [filters, setFilters] = React.useState<Filter[]>([]);
      const menu = useFilterMenu(schema, filters, setFilters);
      return (
        <>
          <FilterMenu groups={menu.groups} value={menu.value} onChange={menu.onChange} />
          <output data-testid="filters">{JSON.stringify(filters)}</output>
        </>
      );
    }
    render(<Harness />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Production' }));
    expect(JSON.parse(screen.getByTestId('filters').textContent ?? '[]')).toEqual([
      expect.objectContaining({ field: 'dimension', operator: 'is_any_of', values: ['prod'] }),
    ]);
  });
});
