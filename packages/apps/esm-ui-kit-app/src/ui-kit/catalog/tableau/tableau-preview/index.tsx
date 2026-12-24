import type React from 'react';
import { TableauPreview } from '@egen/ui-kit';
import type { TableauPreviewItem } from '@egen/ui-kit';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  tableau-preview — entrée vitrine (catalog). Données de démo uniquement.
// =============================================================================

const DEMO_ITEMS: TableauPreviewItem[] = [
  {
    id: 'aurora',
    client: 'Aurora UI',
    platform: 'Next.js',
    services: 'Motion design, transitions de page, design system',
    image: 'https://picsum.photos/seed/aurora/600/800',
    imageAlt: 'Aurora UI',
  },
  {
    id: 'neon',
    client: 'Neon Flow',
    platform: 'React',
    services: 'UI interactive, animations de scroll, librairie d’effets',
    image: 'https://picsum.photos/seed/neon/600/800',
    imageAlt: 'Neon Flow',
  },
  {
    id: 'glass',
    client: 'Glassmorph',
    platform: 'Next.js',
    services: 'UI glassmorphism, composants, architecture motion',
    image: 'https://picsum.photos/seed/glass/600/800',
    imageAlt: 'Glassmorph',
  },
  {
    id: 'kinetic',
    client: 'Kinetic Lab',
    platform: 'Three.js',
    services: 'Interfaces 3D, UI motion, expériences WebGL',
    image: 'https://picsum.photos/seed/kinetic/600/800',
    imageAlt: 'Kinetic Lab',
  },
  {
    id: 'pixel',
    client: 'Pixel Grid',
    platform: 'Tailwind CSS',
    services: 'Design systems, ingénierie UI, layouts responsives',
    image: 'https://picsum.photos/seed/pixel/600/800',
    imageAlt: 'Pixel Grid',
  },
];

const DEMO_COLUMNS = [
  { key: 'client', header: 'Client', width: '30%' },
  { key: 'platform', header: 'Plateforme', width: '25%' },
  { key: 'services', header: 'Services', width: '45%' },
];

const PROPS = { items: DEMO_ITEMS, columns: DEMO_COLUMNS };

const entry: UiKitComponentEntry = {
  name: 'tableau-preview',
  description:
    'Liste de données interactive (@egen/ui-kit) : survol d’une ligne → image de prévisualisation flottante, lignes média ou grille de cartes. 100 % pilotée par props.',
  component: TableauPreview as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { ...PROPS, layout: 'table' },
  variants: [
    { name: 'table', props: { ...PROPS, layout: 'table' } },
    { name: 'list', props: { ...PROPS, layout: 'list' } },
    { name: 'grid', props: { ...PROPS, layout: 'grid' } },
    {
      name: 'colonnes automatiques',
      props: { items: DEMO_ITEMS, layout: 'table' },
    },
    {
      name: 'image à droite',
      props: { ...PROPS, layout: 'table', imagePosition: 'right' },
    },
  ],
  usage: `import { TableauPreview } from '@egen/ui-kit';
// ou en import profond (même composant, sans charger le barrel) :
// import { TableauPreview } from '@egen/ui-kit/components/tableau/tableau-preview';

<TableauPreview
  items={items}
  columns={[
    { key: 'client', header: 'Client', width: '30%' },
    { key: 'services', header: 'Services' },
  ]}
  layout="table"
  onItemClick={(item) => ouvrir(item)}
/>

// Colonnes déduites automatiquement des clés de chaque item (hors id/image) :
<TableauPreview items={items} layout="grid" />`,
  propsDoc: [
    {
      name: 'items',
      type: 'TableauPreviewItem[]',
      description: 'Lignes — id?, image?, imageAlt? + champs libres indexés par column.key. Obligatoire.',
    },
    {
      name: 'columns',
      type: 'TableauPreviewColumn[]',
      description: 'key, header, width, align, render — déduites des clés de l’item si absent.',
    },
    {
      name: 'layout',
      type: "'table' | 'list' | 'grid'",
      defaultValue: "'table'",
      description: 'table = survol → image flottante (repli list au tactile) ; list = lignes média ; grid = cartes.',
    },
    { name: 'bgColor / highlightColor / activeTextColor / inactiveTextColor', type: 'string' },
    { name: 'imagePosition', type: "'left' | 'center' | 'right'", defaultValue: "'left'" },
    { name: 'imageSize / imageBlendMode', type: 'number / mixBlendMode', defaultValue: '1 / difference' },
    {
      name: 'duration / smoothness / lerp',
      type: 'number',
      description: 'Animation de la disposition table (secondes).',
    },
    { name: 'onItemClick', type: '(item, index, event) => void' },
    { name: 'emptyContent', type: 'ReactNode', description: 'Contenu affiché quand items est vide.' },
  ],
};

export default entry;
