import type { NodeSettings } from './model';

/** Modèles de dispositions (à la SharePoint « sections ») : un point de départ, ensuite tout reste modifiable. */
export interface TemplateRegion {
  settings: NodeSettings;
  children?: TemplateRegion[];
}
export interface LayoutTemplate {
  id: string;
  label: string;
  settings: NodeSettings;
  regions: TemplateRegion[];
}

const column = (name: string, extra: NodeSettings = {}): TemplateRegion => ({ settings: { name, ...extra } });
const spread: NodeSettings = { display: 'flex', direction: 'row', justify: 'space-between', align: 'center' };

export const TEMPLATES: readonly LayoutTemplate[] = [
  {
    id: 'three',
    label: 'Gauche, centre, droite',
    settings: spread,
    regions: [
      column('Gauche'),
      column('Centre', { grow: 1, justify: 'center' }),
      column('Droite', { justify: 'flex-end' }),
    ],
  },
  { id: 'split', label: 'Deux extrémités', settings: spread, regions: [column('Début'), column('Fin')] },
  {
    id: 'equal',
    label: 'Colonnes égales',
    settings: { display: 'grid', columns: 'repeat(3, minmax(0, 1fr))' },
    regions: [column('Colonne 1'), column('Colonne 2'), column('Colonne 3')],
  },
  {
    id: 'thirds',
    label: 'Un tiers, deux tiers',
    settings: { display: 'grid', columns: 'minmax(0, 1fr) minmax(0, 2fr)' },
    regions: [column('Tiers'), column('Deux tiers')],
  },
  {
    id: 'center',
    label: 'Tout au centre',
    settings: { display: 'flex', direction: 'row', justify: 'center', align: 'center' },
    regions: [column('Centre')],
  },
  {
    id: 'stack',
    label: 'Deux rangées empilées',
    settings: { display: 'flex', direction: 'column', align: 'stretch' },
    regions: [column('Haut'), column('Bas')],
  },
];
