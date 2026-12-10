import type React from 'react';
import { Pencil, Share2, Copy, Trash2 } from 'lucide-react';
import { showToast } from '@egen-civitas/ui-kit/internal';
import { StaggeredDropdown, type StaggeredDropdownItem } from '@egen-civitas/ui-kit';
import { Card } from '@egen-civitas/ui-kit/components/ui/card';
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  staggered-dropdown — entrée vitrine (catalog)
//
//  Le composant vit dans @egen-civitas/ui-kit (packages/ui-kit) ; ici on ne fait que
//  le consommer : jeu d'options de démo et documentation pour la vitrine.
// =============================================================================

const notify = (label: string) => () => showToast({ kind: 'info', title: label, description: '' });

const DEMO_ITEMS: StaggeredDropdownItem[] = [
  { key: 'edit', label: 'Modifier', icon: Pencil, onSelect: notify('Action : Modifier') },
  { key: 'duplicate', label: 'Dupliquer', icon: Copy, onSelect: notify('Action : Dupliquer') },
  { key: 'share', label: 'Partager', icon: Share2, onSelect: notify('Action : Partager') },
  { key: 'remove', label: 'Supprimer', icon: Trash2, onSelect: notify('Action : Supprimer') },
];

// Surface du panneau : le consommateur fournit la Card (variante, padding,
// dimensions) — ici `w-fit` pour épouser le contenu.
const demoPanel = (content: React.ReactNode) => (
  <Card variant="default" padding="xs" gap="none" className="w-fit">
    {content}
  </Card>
);

const entry: UiKitComponentEntry = {
  name: 'staggered-dropdown',
  description:
    'Menu déroulant à apparition en cascade (@egen-civitas/ui-kit) : panneau scaleY + options en stagger, icônes et états par item. Déclencheur par défaut ou sur mesure, ouverture au survol possible.',
  component: StaggeredDropdown as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { label: 'Actions', items: DEMO_ITEMS, renderPanel: demoPanel },
  variants: [
    {
      name: 'Aligné à gauche, sans icônes',
      props: {
        label: 'Navigation',
        align: 'left',
        renderPanel: demoPanel,
        items: [
          { key: 'accueil', label: 'Accueil', depth: 0, onSelect: notify('Accueil') },
          { key: 'section', label: 'Section', depth: 0, onSelect: notify('Section') },
          { key: 'sous-section', label: 'Sous-section', depth: 1, onSelect: notify('Sous-section') },
          { key: 'detail', label: 'Détail', depth: 2, current: true },
        ],
      },
    },
    {
      name: 'Ouverture au survol',
      props: { label: 'Survol', items: DEMO_ITEMS, openOnHover: true, renderPanel: demoPanel },
    },
  ],
  usage: `import { StaggeredDropdown } from '@egen-civitas/ui-kit';
import { Card } from '@egen-civitas/ui-kit/components/ui/card';

// Le panneau n'a ni surface ni taille : le consommateur les fournit via
// renderPanel — ici une Card glass à largeur fluide (w-fit).
<StaggeredDropdown
  label="Actions"
  renderPanel={(content) => (
    <Card variant="glass" padding="xs" gap="none" className="w-fit">
      {content}
    </Card>
  )}
  items={[
    { key: 'edit', label: 'Modifier', icon: Pencil, onSelect: edit },
    { key: 'share', label: 'Partager', icon: Share2, onSelect: share },
    { key: 'remove', label: 'Supprimer', icon: Trash2, disabled: true },
  ]}
/>

// Déclencheur sur mesure + mode contrôlé :
<StaggeredDropdown
  open={open}
  onOpenChange={setOpen}
  align="left"
  items={items}
  renderPanel={(content) => <Card className="w-64">{content}</Card>}
  trigger={({ open, toggle }) => <button onClick={toggle}>…</button>}
/>`,
  propsDoc: [
    {
      name: 'items',
      type: 'StaggeredDropdownItem[]',
      description: 'Options du menu (label, icon, onSelect, disabled, depth, current).',
      defaultValue: '—',
    },
    { name: 'label', type: 'ReactNode', description: 'Libellé du bouton par défaut.', defaultValue: 'Options' },
    {
      name: 'trigger',
      type: '(api) => ReactNode',
      description: 'Déclencheur sur mesure ; reçoit { open, toggle }.',
      defaultValue: '—',
    },
    { name: 'open', type: 'boolean', description: 'Mode contrôlé : état d’ouverture.', defaultValue: '—' },
    { name: 'defaultOpen', type: 'boolean', description: 'État initial non contrôlé.', defaultValue: 'false' },
    {
      name: 'onOpenChange',
      type: '(open) => void',
      description: 'Callback à chaque ouverture/fermeture.',
      defaultValue: '—',
    },
    { name: 'header', type: 'ReactNode', description: 'En-tête affiché en haut du panneau.', defaultValue: '—' },
    {
      name: 'renderPanel',
      type: '(content: ReactNode) => ReactNode',
      description:
        'Surface du panneau : fonction recevant le contenu et retournant l’enveloppe visuelle (ex. Card du registry avec variante et dimensions). Sans elle, enveloppe neutre 100 %.',
      defaultValue: '—',
    },
    {
      name: 'align',
      type: "'left' | 'center' | 'right'",
      description: 'Alignement horizontal du panneau.',
      defaultValue: 'center',
    },
    {
      name: 'openOnHover',
      type: 'boolean',
      description: 'Ouvre aussi au survol (fermeture différée).',
      defaultValue: 'false',
    },
  ],
};

export default entry;
