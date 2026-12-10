import type React from 'react';
import TabsIconExpandShowcase from '../../../../demos/examples/tabs-icon-expand-showcase';
import type { UiKitComponentEntry, UiKitPropDoc, UiKitVariant } from '../../../kit/types';

// =============================================================================
//  tabs-icon-expand — « Icon Expand » — vitrine
//
//  Le composant vit dans @egen-civitas/ui-kit (registry/new-york-v4/ui/tabs-icon-expand.tsx).
//  Des pastilles réduites à leur icône : l'active s'étend en ressort pour révéler
//  son libellé. Horizontal ou vertical, liste collée (sticky), construit sur Radix
//  Tabs (rôles, clavier, panneaux). Cette fiche rend la démo pilotable
//  `TabsIconExpandShowcase` : toutes les props y sont passées à plat, l'atelier
//  JSON permet de les essayer à chaud. Chaque variante est autonome.
// =============================================================================

const v = (name: string, props: Record<string, unknown> = {}): UiKitVariant => ({ name, props });

const variants: UiKitVariant[] = [
  // — Orientation : même design, deux axes
  v('Horizontal — base'),
  v('Vertical', { orientation: 'vertical' }),
  v('Vertical · liste à droite', { orientation: 'vertical', listPosition: 'end' }),
  v('Liste sous le contenu', { listPosition: 'end' }),
  v('Vertical · 5 onglets', { orientation: 'vertical', count: 5 }),

  // — Traitements de la pastille
  v('Solid — d’origine', { variant: 'solid' }),
  v('Soft — teinté', { variant: 'soft' }),
  v('Outline — contour', { variant: 'outline' }),
  v('Ghost — fantôme', { variant: 'ghost' }),
  v('Glass — verre', { variant: 'glass' }),
  v('Inverse — fond d’accent', { variant: 'inverse' }),
  v('Brutal — ombre dure', { variant: 'brutal' }),

  // — Couleurs
  v('Accent émeraude', { variant: 'soft', accent: '#10b981' }),
  v('Accent rose', { variant: 'inverse', accent: '#ec4899' }),
  v('Accent orange · brutal', { variant: 'brutal', accent: '#f97316', accentForeground: '#000000' }),
  v('Accent violet · outline', { variant: 'outline', accent: '#7c3aed' }),

  // — Gabarits, forme, typographie
  v('Petit (sm)', { size: 'sm', count: 5 }),
  v('Grand (lg)', { size: 'lg' }),
  v('Icône 30 px', { iconSize: 30 }),
  v('Rayon carré', { radius: 6, variant: 'soft' }),
  v('Rayon moyen', { radius: 'lg', variant: 'inverse' }),
  v('Pilule complète', { radius: 'full', variant: 'outline' }),
  v('Police sans, minuscules', { font: 'sans', uppercase: false }),
  v('Sans ombre', { shadow: 'none', ring: false }),
  v('Ombre forte', { shadow: 'lg' }),
  v('Espacement serré', { gap: 4, count: 4 }),
  v('Espacement large', { gap: 32 }),
  v('Centrée', { align: 'center' }),

  // — Libellés et pastilles
  v('Tous les libellés', { labels: 'all', count: 4 }),
  v('Icônes seules', { labels: 'none', count: 5 }),
  v('Pastilles de notification', { withBadge: true, count: 4 }),
  v('Vertical · libellés visibles', { orientation: 'vertical', labels: 'all', count: 4 }),

  // — Animation : ressort, fondu, balayage
  v('Ressort gélatine', { spring: { damping: 8, stiffness: 180, mass: 1 } }),
  v('Ressort nerveux', { spring: { damping: 30, stiffness: 500, mass: 0.8 } }),
  v('Ressort lent', { spring: { damping: 30, stiffness: 80, mass: 2 } }),
  v('Fondu long et flou fort', { labelDuration: 0.6, labelBlur: 12 }),
  v('Balayage lumineux', { shine: true, variant: 'glass' }),
  v('Sans animation', { animated: false }),
  v('Mouvement réduit forcé', { reducedMotion: 'always' }),

  // — Panneaux
  v('Panneaux — rise', { contentAnimation: 'rise' }),
  v('Panneaux — blur', { contentAnimation: 'blur', contentDuration: 500 }),
  v('Panneaux — slide (vertical)', { contentAnimation: 'slide', orientation: 'vertical' }),
  v('Sans panneaux', { withContent: false }),

  // — Contrôle
  v('Activation manuelle', { activationMode: 'manual' }),
  v('Onglet de départ : Alerts', { defaultValue: 'Alerts' }),

  // — Sticky : la liste reste collée pendant le défilement (défilez dans le cadre)
  v('Sticky — contenu long (défilez)', { panelHeight: 520, backdrop: 'blur', stickyOffset: 8 }),
  v('Sticky — vertical', { panelHeight: 520, orientation: 'vertical', backdrop: 'solid' }),
  v('Sans sticky', { panelHeight: 520, sticky: false }),
];

const propsDoc: UiKitPropDoc[] = [
  // Contenu et contrôle
  {
    name: 'items',
    type: '{ value, label, icon, content?, disabled?, badge? }[]',
    description:
      'Onglets. `icon` accepte un élément (<Icon />) ou un composant (reçoit `size`) ; `content` = panneau associé ; `badge` : true = point, texte/nombre = compteur.',
    defaultValue: 'Inbox, Planner, Alerts (d’origine)',
  },
  {
    name: 'value / defaultValue / onValueChange',
    type: 'string / string / (value) => void',
    description: 'Contrôle de l’onglet actif (contrôlé ou non). Défaut : le premier onglet actif.',
    defaultValue: 'premier onglet',
  },
  {
    name: 'activationMode',
    type: '"automatic" | "manual"',
    description: 'Activation au focus clavier ou à la validation (Radix).',
    defaultValue: '"automatic"',
  },
  {
    name: 'loop / dir',
    type: 'boolean / "ltr" | "rtl"',
    description: 'Le focus clavier boucle aux extrémités ; sens de lecture.',
    defaultValue: 'true / —',
  },
  { name: 'listLabel', type: 'string', description: 'Nom accessible de la liste d’onglets.', defaultValue: '—' },

  // Orientation
  {
    name: 'orientation',
    type: '"horizontal" | "vertical"',
    description:
      'Même design dans les deux modes : les pastilles s’empilent en colonne et l’active s’étend toujours sur sa largeur. Clavier : flèches Gauche/Droite en horizontal, Haut/Bas en vertical, Home/End.',
    defaultValue: '"horizontal"',
  },
  {
    name: 'listPosition',
    type: '"start" | "end"',
    description: 'Place la liste avant ou après les panneaux (dessus/dessous, gauche/droite).',
    defaultValue: '"start"',
  },

  // Design
  {
    name: 'variant',
    type: '"solid" | "soft" | "outline" | "ghost" | "glass" | "inverse" | "brutal"',
    description: 'Traitement de la pastille. `solid` reproduit le rendu d’origine.',
    defaultValue: '"solid"',
  },
  {
    name: 'size',
    type: '"sm" | "md" | "lg"',
    description:
      'Padding, icône et corps du texte : sm 8 px/18 px, md 12 px/22 px, lg 14 px/26 px (l’onglet actif gagne 4 à 6 px de padding horizontal).',
    defaultValue: '"md"',
  },
  {
    name: 'accent / accentForeground',
    type: 'string',
    description: 'Couleur de l’onglet actif ; couleur du texte sur fond d’accent (variants inverse et brutal).',
    defaultValue: 'var(--primary) / var(--primary-foreground)',
  },
  {
    name: 'radius',
    type: 'number | "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "full" | string',
    description:
      'Rayon des pastilles. Donné à motion en px ou % pour que la déformation de layout soit corrigée (évitez var()/calc()).',
    defaultValue: '25',
  },
  {
    name: 'font / uppercase',
    type: '"mono" | "sans" / boolean',
    description: 'Police des libellés ; capitales.',
    defaultValue: '"mono" / true',
  },
  {
    name: 'shadow',
    type: '"none" | "sm" | "md" | "lg"',
    description: 'Ombre portée de la pastille.',
    defaultValue: 'md (solid, glass), sinon none',
  },
  {
    name: 'ring',
    type: 'boolean',
    description: 'Anneau de séparation de la couleur de fond.',
    defaultValue: 'true (solid), sinon false',
  },
  { name: 'iconSize', type: 'number', description: 'Taille de l’icône (px).', defaultValue: 'selon size' },
  {
    name: 'gap',
    type: 'number | string',
    description: 'Espace entre pastilles (px ou longueur CSS).',
    defaultValue: '1rem',
  },
  {
    name: 'align / wrap',
    type: '"start" | "center" | "end" / boolean',
    description: 'Placement de la liste dans son conteneur ; passage à la ligne quand la place manque (horizontal).',
    defaultValue: 'start / false',
  },
  {
    name: 'labels',
    type: '"active" | "all" | "none"',
    description:
      '`active` : l’active s’étend (d’origine) ; `all` : toutes étendues ; `none` : icônes seules. Les onglets sans libellé visible gardent un nom accessible (aria-label).',
    defaultValue: '"active"',
  },

  // Animation
  { name: 'animated', type: 'boolean', description: '`false` coupe toutes les animations.', defaultValue: 'true' },
  {
    name: 'spring',
    type: '{ damping, stiffness, mass }',
    description: 'Ressort de l’animation de layout.',
    defaultValue: '{ 20, 230, 1.2 }',
  },
  {
    name: 'labelDuration / labelBlur',
    type: 'number',
    description: 'Durée du fondu du libellé (s) ; flou de départ (px).',
    defaultValue: '0.2 / 4',
  },
  {
    name: 'shine',
    type: 'boolean',
    description: 'Balayage lumineux sur la pastille qui vient de s’activer (jamais au premier rendu).',
    defaultValue: 'false',
  },
  {
    name: 'reducedMotion',
    type: '"auto" | "always" | "never"',
    description: '`auto` suit prefers-reduced-motion.',
    defaultValue: '"auto"',
  },
  {
    name: 'contentAnimation / contentDuration / contentEasing',
    type: '"none" | "fade" | "rise" | "slide" | "blur" | "scale" / number / string',
    description: 'Animation d’entrée des panneaux (`slide` suit l’axe de la liste) ; durée (ms) ; courbe CSS.',
    defaultValue: '"none" / 320 / cubic-bezier(.22,1,.36,1)',
  },

  // Sticky
  {
    name: 'sticky',
    type: 'boolean',
    description:
      'Liste collée : elle ne défile pas tant que le contenu de l’onglet courant n’est pas terminé, dans les deux orientations. Aucun ancêtre ne doit avoir overflow hidden/auto entre la liste et le conteneur de scroll.',
    defaultValue: 'true',
  },
  {
    name: 'stickyOffset',
    type: 'number | string',
    description: 'Distance au bord haut du conteneur de scroll quand la liste est collée.',
    defaultValue: '0',
  },
  {
    name: 'backdrop',
    type: '"none" | "blur" | "solid"',
    description:
      'Fond de la liste collée : aucun (design inchangé), verre dépoli ou couleur du thème. Utile quand le contenu défile dessous.',
    defaultValue: '"none"',
  },

  // Slots et alias
  {
    name: 'className / classNames / style',
    type: 'string / { root, list, item, pill, icon, label, badge, content } / CSSProperties',
    description: 'Classes de chaque zone. Tout le CSS est en :where() : vos utilitaires Tailwind l’emportent toujours.',
    defaultValue: '—',
  },
  {
    name: 'DiscreteTabs · tabsIconExpandDefaultItems · tabsIconExpandIcons',
    type: 'exports',
    description:
      'Nom d’origine du composant (alias) ; les trois onglets d’origine ; les trois icônes d’origine (Inbox, Planner, Alerts).',
    defaultValue: '—',
  },

  // Démo
  {
    name: 'count / withBadge / withContent',
    type: 'number / boolean / boolean',
    description: '[Démo] Nombre d’onglets (1 à 6) ; pastilles de notification ; panneaux de contenu.',
    defaultValue: '3 / false / true',
  },
  {
    name: 'panelHeight / framed',
    type: 'number / boolean',
    description:
      '[Démo] Hauteur minimale des panneaux (px) : active un conteneur qui défile pour éprouver le sticky ; cadre arrondi.',
    defaultValue: '— / true',
  },
];

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'tabs-icon-expand',
  description:
    'Tabs « Icon Expand » : des pastilles réduites à leur icône ; l’active s’étend en ressort pour révéler son libellé. Construit sur Radix Tabs (rôles, clavier, panneaux), horizontal ou vertical, liste toujours collée (sticky), 7 traitements de pastille, ressort et fondu réglables.',
  component: TabsIconExpandShowcase as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  variants,
  usage: `import { TabsIconExpand } from '@egen-civitas/ui-kit/components/ui/tabs-icon-expand';

// Les trois onglets d'origine (Inbox, Planner, Alerts)
<TabsIconExpand />

// Vos onglets, avec panneaux
<TabsIconExpand
  listLabel="Espace de travail"
  items={[
    { value: 'inbox', label: 'Inbox', icon: InboxIcon, content: <Inbox />, badge: 3 },
    { value: 'planner', label: 'Planner', icon: <CalendarIcon />, content: <Planner /> },
    { value: 'alerts', label: 'Alerts', icon: AlertIcon, content: <Alerts />, disabled: true },
  ]}
/>

// Colonne latérale, liste à droite, panneaux animés
<TabsIconExpand orientation="vertical" listPosition="end" contentAnimation="slide" items={items} />

// Sous une topbar de 56 px, avec fond verre dépoli
<TabsIconExpand stickyOffset={56} backdrop="blur" items={items} />

// Réglages fins
<TabsIconExpand
  variant="inverse"
  accent="#ec4899"
  radius="lg"
  size="lg"
  spring={{ damping: 12, stiffness: 260, mass: 1 }}
  labelDuration={0.35}
  shine
  value={tab}
  onValueChange={setTab}
  items={items}
/>`,
  propsDoc,
};

export default entry;
