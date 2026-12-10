import React, { useMemo, useState } from 'react';
import styles from './data-table.module.css';

// =============================================================================
//  DataTable — composant du UI Kit (@egen-civitas/ui-kit)
//
//  Tableau de données générique : colonnes déclaratives, recherche, pagination
//  et colonne d'actions. Composant de référence du package — les autres
//  composants suivent le même modèle (props typées, variantes, zéro dépendance
//  au framework : les actions sont des render props fournies par le consommateur).
// =============================================================================

export interface DataTableColumn {
  key: string;
  label: string;
}

export interface DataTableProps {
  columns: DataTableColumn[];
  rows: Array<Record<string, unknown>>;
  /** Taille de page ; 0 = pas de pagination. */
  pageSize?: number;
  /** Affiche le champ de recherche au-dessus du tableau. */
  searchable?: boolean;
  /** Libellé de la colonne d'actions (défaut : « Actions »). */
  actionsLabel?: string;
  /** Contenu de la colonne « actions » (reçoit la ligne). */
  actions?: (row: Record<string, unknown>) => React.ReactNode;
}

export function DataTable({
  columns,
  rows,
  pageSize = 5,
  searchable = true,
  actionsLabel = 'Actions',
  actions,
}: DataTableProps) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) =>
        String(row[col.key] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    );
  }, [rows, columns, query]);

  const pageCount = pageSize > 0 ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const safePage = Math.min(page, pageCount - 1);
  const visible = pageSize > 0 ? filtered.slice(safePage * pageSize, safePage * pageSize + pageSize) : filtered;

  const allColumns = actions ? [...columns, { key: '__actions', label: actionsLabel }] : columns;

  return (
    <div className={styles.table}>
      {searchable && (
        <input
          type="search"
          className={styles.search}
          placeholder="Rechercher…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          aria-label="Rechercher dans le tableau"
        />
      )}
      <table className={styles.grid}>
        <thead>
          <tr>
            {allColumns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, i) => (
            <tr key={i}>
              {columns.map((col) => (
                <td key={col.key}>{String(row[col.key] ?? '')}</td>
              ))}
              {actions && <td>{actions(row)}</td>}
            </tr>
          ))}
          {visible.length === 0 && (
            <tr>
              <td colSpan={allColumns.length} className={styles.empty}>
                Aucun résultat
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {pageSize > 0 && pageCount > 1 && (
        <div className={styles.pager}>
          <button
            type="button"
            className={styles.pagerButton}
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          >
            Précédent
          </button>
          <span>
            {safePage + 1} / {pageCount}
          </span>
          <button
            type="button"
            className={styles.pagerButton}
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  );
}
