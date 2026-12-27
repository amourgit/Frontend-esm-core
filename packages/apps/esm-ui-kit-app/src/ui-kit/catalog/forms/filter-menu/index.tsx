import type React from 'react';
import { FilterMenu, type FilterMenuGroup } from '@egen/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  filter-menu — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

const DEMO_GROUPS: FilterMenuGroup[] = [
  {
    id: 'dimension',
    label: 'Dimension',
    chipPrefix: 'Dimension : ',
    options: [
      { id: 'production', label: 'Production' },
      { id: 'informatique', label: 'Informatique' },
      { id: 'finance', label: 'Finance' },
      { id: 'rh', label: 'Ressources humaines' },
    ],
  },
  {
    id: 'statut',
    label: 'Statut',
    chipPrefix: 'Statut : ',
    options: [
      { id: 'active', label: 'En service' },
      { id: 'formation', label: 'En formation' },
      { id: 'conge', label: 'En congé' },
      { id: 'hors-service', label: 'Hors service' },
    ],
  },
  {
    id: 'contrat',
    label: 'Type de contrat',
    chipPrefix: 'Contrat : ',
    defaultOpen: true,
    options: [
      { id: 'cdi', label: 'CDI' },
      { id: 'cdd', label: 'CDD' },
      { id: 'stage', label: 'Stage' },
      { id: 'consultant', label: 'Consultant' },
    ],
  },
];

const entry: UiKitComponentEntry = {
  name: 'filter-menu',
  description:
    'Filtre en compartiments (@egen/ui-kit) : chaque famille filtrable est un panneau visible et repliable listant ses options en cases à cocher, les sélections remontant en chips amovibles. Alternative UI au FilterBar, avec pont FilterSchema ↔ Filter[] pour partager le même état de filtrage.',
  component: FilterMenu as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {
    groups: DEMO_GROUPS,
    defaultValue: { dimension: ['production'], statut: ['active'] },
  },
  variants: [
    {
      name: 'premier-seul-ouvre',
      props: { groups: DEMO_GROUPS },
    },
    {
      name: 'tout-replie-sauf-contrat',
      props: {
        groups: DEMO_GROUPS.map((g) => ({ ...g, defaultOpen: g.id === 'contrat' })),
        defaultOpen: ['contrat'],
      },
    },
  ],
  usage: `import { FilterMenu, useFilterMenu, type FilterSchema } from '@egen/ui-kit';

// Mode autonome : groupes + valeur contrôlée ou non.
<FilterMenu
  groups={[
    {
      id: 'dimension',
      label: 'Dimension',
      chipPrefix: 'Dimension : ',
      options: [
        { id: 'prod', label: 'Production' },
        { id: 'info', label: 'Informatique' },
      ],
    },
  ]}
  value={value}
  onChange={setValue}
/>

// Pont avec le filtre avancé : même FilterSchema, même Filter[].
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
    { id: 'anciennete', label: "Années d'ancienneté", type: 'number' }, // reste dans FilterBar
  ],
};

const [filters, setFilters] = useState<Filter[]>([]);
const menu = useFilterMenu(schema, filters, setFilters);

// Les compartiments cochent → Filter[] is_any_of, consommable par
// createFilterPredicate(filters, schema, getValue) comme FilterBar.
<FilterMenu groups={menu.groups} value={menu.value} onChange={menu.onChange} />`,
  propsDoc: [
    {
      name: 'groups',
      type: 'FilterMenuGroup[]',
      description: 'id, label, options[], chipPrefix?, icon?, defaultOpen?, collapsible?',
    },
    {
      name: 'value / defaultValue',
      type: 'FilterMenuValue',
      description: 'Ids d’options cochées par groupe ; contrôlé ou non.',
    },
    { name: 'onChange', type: '(value: FilterMenuValue) => void' },
    { name: 'defaultOpen', type: 'string[]', description: 'Groupes dépliés au départ (défaut : le premier).' },
    {
      name: 'labels',
      type: 'FilterMenuLabels',
      description: 'title, clear, removeChip, navigateHint, selectHint, picked — libellés configurables.',
    },
    { name: 'className', type: 'string' },
    {
      name: 'useFilterMenu(schema, filters, onChange)',
      type: 'hook',
      description:
        'Pont FilterSchema → groups/value/onChange ; les champs sans options (texte, nombre, date, loadOptions) restent gérés par FilterBar.',
    },
  ],
};

export default entry;
