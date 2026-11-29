import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { DataTable, type DataTableColumn } from './index';

const columns: DataTableColumn[] = [
  { key: 'name', label: 'Nom' },
  { key: 'role', label: 'Rôle' },
];
const rows = [
  { name: 'Alice', role: 'Dev' },
  { name: 'Bob', role: 'Design' },
  { name: 'Carol', role: 'Dev' },
];

describe('DataTable', () => {
  it('rend les colonnes et les lignes avec la pagination', () => {
    render(<DataTable columns={columns} rows={rows} pageSize={2} />);
    expect(screen.getByRole('columnheader', { name: 'Nom' })).toBeInTheDocument();
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.queryByText('Carol')).not.toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
  });

  it('pagine vers la page suivante', () => {
    render(<DataTable columns={columns} rows={rows} pageSize={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();
  });

  it('filtre via la recherche', () => {
    render(<DataTable columns={columns} rows={rows} pageSize={0} />);
    fireEvent.change(screen.getByLabelText('Rechercher dans le tableau'), { target: { value: 'design' } });
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.queryByText('Alice')).not.toBeInTheDocument();
  });

  it("affiche la colonne d'actions et déclenche le callback", () => {
    const onAction = vi.fn();
    render(
      <DataTable
        columns={columns}
        rows={rows.slice(0, 1)}
        pageSize={0}
        searchable={false}
        actions={(row) => <button onClick={() => onAction(row)}>Ouvrir</button>}
      />,
    );
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alice' }));
  });

  it('pageSize=0 désactive la pagination', () => {
    render(<DataTable columns={columns} rows={rows} pageSize={0} searchable={false} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suivant' })).not.toBeInTheDocument();
  });
});
