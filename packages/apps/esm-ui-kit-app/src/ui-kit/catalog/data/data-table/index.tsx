import React from 'react';
import { showToast } from '@egen-civitas/ui-kit/internal';
import { DataTable, type DataTableColumn } from '@egen-civitas/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';
import styles from '../../../component-showcase.module.css';

// =============================================================================
//  data-table — entrée vitrine (catalog)
//
//  Le composant vit dans @egen-civitas/ui-kit (packages/ui-kit) ; ici on ne fait que
//  le consommer : données de démo, actions métier (showToast) et documentation
//  pour la vitrine. C'est le pattern attendu pour tout composant du kit.
// =============================================================================

const DEMO_COLUMNS: DataTableColumn[] = [
  { key: 'name', label: 'Nom' },
  { key: 'role', label: 'Rôle' },
  { key: 'team', label: 'Équipe' },
];

const DEMO_ROWS = Array.from({ length: 14 }, (_, i) => ({
  name: `Collaborateur ${String(i + 1).padStart(2, '0')}`,
  role: ['Développeur', 'Designer', 'Product Owner', 'QA'][i % 4],
  team: ['Plateforme', 'Produit', 'Design', 'Qualité'][i % 4],
}));

const demoActions = (row: Record<string, unknown>) => (
  <button
    type="button"
    className={styles.controlButton}
    onClick={() => showToast({ kind: 'info', title: `Fiche de ${String(row.name)}`, description: '' })}
  >
    Voir
  </button>
);

const entry: UiKitComponentEntry = {
  name: 'data-table',
  description: 'Tableau de données (@egen-civitas/ui-kit) : colonnes déclaratives, recherche, pagination et actions par ligne.',
  component: DataTable as unknown as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {
    columns: DEMO_COLUMNS,
    rows: DEMO_ROWS,
    pageSize: 5,
    searchable: true,
    actions: demoActions,
  },
  variants: [
    {
      name: 'Sans pagination ni recherche',
      props: {
        columns: DEMO_COLUMNS,
        rows: DEMO_ROWS.slice(0, 4),
        pageSize: 0,
        searchable: false,
        actions: demoActions,
      },
    },
    {
      name: 'Liste complète paginée',
      props: { columns: DEMO_COLUMNS, rows: DEMO_ROWS, pageSize: 10, searchable: true },
    },
  ],
  usage: `import { DataTable } from '@egen-civitas/ui-kit';

<DataTable
  columns={[{ key: 'name', label: 'Nom' }, { key: 'role', label: 'Rôle' }]}
  rows={rows}
  pageSize={5}
  searchable
  actions={(row) => <Button size="sm" onClick={() => open(row)}>Voir</Button>}
/>`,
  propsDoc: [
    {
      name: 'columns',
      type: 'DataTableColumn[]',
      description: 'Colonnes affichées (key = clé de la ligne, label = en-tête).',
      defaultValue: '—',
    },
    { name: 'rows', type: 'Record<string, unknown>[]', description: 'Données à afficher.', defaultValue: '—' },
    {
      name: 'pageSize',
      type: 'number',
      description: 'Lignes par page ; 0 désactive la pagination.',
      defaultValue: '5',
    },
    {
      name: 'searchable',
      type: 'boolean',
      description: 'Affiche le champ de recherche (filtre sur toutes les colonnes).',
      defaultValue: 'true',
    },
    { name: 'actionsLabel', type: 'string', description: 'Libellé de la colonne d’actions.', defaultValue: 'Actions' },
    {
      name: 'actions',
      type: '(row) => ReactNode',
      description: 'Contenu de la colonne « Actions », par ligne.',
      defaultValue: '—',
    },
  ],
};

export default entry;
