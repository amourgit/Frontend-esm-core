import type React from 'react';
import TabsLiquidShowcase from '../../../../demos/examples/tabs-liquid-showcase';
import type { UiKitComponentEntry, UiKitPropDoc, UiKitVariant } from '../../../kit/types';

// =============================================================================
//  tabs — « Liquid Waterline » (version de base) — vitrine
//
//  Le composant vit dans @egen-civitas/ui-kit (registry/new-york-v4/ui/tabs.tsx). Cette
//  fiche rend la démo pilotable `TabsLiquidShowcase` : toutes les props de
//  TabsList y sont passées à plat, l'atelier JSON permet de les essayer à chaud.
//  Chaque variante est autonome (les variantes ne sont pas fusionnées avec les
//  props par défaut). Les listes ne se montent que visibles (limite WebGL).
// =============================================================================

const v = (name: string, props: Record<string, unknown> = {}): UiKitVariant => ({ name, props });

const variants: UiKitVariant[] = [
  // — Orientation : même design, deux axes
  v('Horizontal — base'),
  v('Vertical', { orientation: 'vertical' }),
  v('Vertical · liste à droite', { orientation: 'vertical', listPosition: 'end' }),
  v('Horizontal · liste sous le contenu', { listPosition: 'end' }),

  // — Palettes (l'eau change d'identité, la physique reste la même)
  v('Lagon', { palette: 'lagoon' }),
  v('Glacier', { palette: 'glacier' }),
  v('Braise', { palette: 'ember' }),
  v('Orchidée', { palette: 'orchid' }),
  v('Mercure', { palette: 'mercury' }),
  v('Aurore', { palette: 'aurora' }),
  v('Couleurs sur mesure', {
    colors: {
      tint: '#ffe4f1',
      tintDark: '#ff9ccb',
      rim: '#d6247a',
      rimDark: '#ff5aa5',
      shadow: '#5a0030',
      accent: '#ec4899',
    },
    shine: { iridescence: 0.6, gloss: 1.3 },
  }),

  // — Sensations (physique de la goutte)
  v('Visqueux', { feel: 'viscous' }),
  v('Nerveux', { feel: 'snappy' }),
  v('Gélatine', { feel: 'jelly', orientation: 'vertical' }),
  v('Physique sur mesure', { physics: { stiffness: 90, damping: 9, droplets: 4, squash: 2 } }),

  // — Tailles et mises en page
  v('Petit', { size: 'sm' }),
  v('Grand', { size: 'lg' }),
  v('Compact — icônes seules', { compact: true }),
  v('Pleine largeur', { fill: true }),
  v('Vertical · grand · aligné à gauche', { orientation: 'vertical', size: 'lg', triggerAlign: 'start' }),

  // — Compositions
  v('Lagon · gélatine · vertical · grand', {
    orientation: 'vertical',
    palette: 'lagoon',
    feel: 'jelly',
    size: 'lg',
    triggerAlign: 'start',
  }),
  v('Mercure · nerveux · pleine largeur', { palette: 'mercury', feel: 'snappy', fill: true }),
  v('Aurore · visqueux · éclaboussures', {
    palette: 'aurora',
    feel: 'viscous',
    defaultFx: 'drop',
    items: [
      { value: 'a', label: 'Source', icon: 'droplets', description: 'Chaque onglet joue l’éclaboussure.' },
      { value: 'b', label: 'Rivière', icon: 'waves', description: 'Le ripple naît au point d’impact.' },
      { value: 'c', label: 'Océan', icon: 'sparkles', description: 'Défini par défaut via defaultFx.' },
    ],
  }),

  // — Effets et comportements
  v('Eau calme — sans houle ni curseur', { effects: { ambient: false, cursor: false } }),
  v('Sans ondulations ni scènes icône', { effects: { ripples: false, iconScenes: false } }),
  v('Ralenti ×0,5', { speed: 0.5 }),
  v('Avec son — plip grave', { sound: { volume: 0.1, pitch: 0.7 } }),
  v('Mouvement réduit forcé', { reducedMotion: 'always' }),
  v('Contenu animé — blur', { contentAnimation: 'blur' }),
  v('Contenu animé — slide (vertical)', { orientation: 'vertical', contentAnimation: 'slide' }),
  v('Goutte CSS (sans WebGL)', { renderer: 'css' }),
  v('Sans icônes', { icons: false }),

  // — Sticky : la liste reste collée tant que le contenu de l'onglet défile
  v('Sticky — contenu long (défilez)', { panelHeight: 520, stickyOffset: 12, backdrop: 'blur' }),
  v('Sticky — vertical, contenu long', { orientation: 'vertical', panelHeight: 520, stickyOffset: 12 }),
  v('Sans sticky', { sticky: false, panelHeight: 520 }),
];

const propsDoc: UiKitPropDoc[] = [
  // Tabs
  {
    name: 'orientation',
    type: '"horizontal" | "vertical"',
    description:
      '[Tabs] Axe du composant. Même design dans les deux modes : la goutte épouse l’onglet et glisse sur l’axe.',
    defaultValue: '"horizontal"',
  },
  {
    name: 'listPosition',
    type: '"start" | "end"',
    description: '[Tabs] Place la liste avant ou après le contenu (dessus/dessous, gauche/droite).',
    defaultValue: '"start"',
  },
  {
    name: 'value / defaultValue / onValueChange',
    type: 'string / (v) => void',
    description: '[Tabs] Contrôle de l’onglet actif (Radix).',
    defaultValue: '—',
  },
  {
    name: 'activationMode',
    type: '"automatic" | "manual"',
    description: '[Tabs] Activation au focus clavier ou à la validation (Radix).',
    defaultValue: '"automatic"',
  },

  // TabsList — apparence
  {
    name: 'variant',
    type: '"default" | "line"',
    description:
      '[TabsList] `default` = eau, `line` = liste shadcn sans eau (les props liquides sont ignorées, sticky conservé).',
    defaultValue: '"default"',
  },
  {
    name: 'size',
    type: '"sm" | "md" | "lg"',
    description: '[TabsList] Hauteur et padding des triggers (tokens button).',
    defaultValue: '"md"',
  },
  {
    name: 'palette',
    type: '"aqua" | "lagoon" | "glacier" | "ember" | "orchid" | "mercury" | "aurora"',
    description: '[TabsList] Identité de l’eau. `aqua` = rendu d’origine.',
    defaultValue: '"aqua"',
  },
  {
    name: 'colors',
    type: '{ tint, tintDark, rim, rimDark, shadow, accent }',
    description:
      '[TabsList] Surcharge des couleurs : hex ou [r,g,b] 0..1 ; `accent` = couleur CSS de la goutte de secours.',
    defaultValue: 'palette',
  },
  {
    name: 'shine',
    type: '{ iridescence, gloss, shadow }',
    description: '[TabsList] Iridescence, reflets et ombre portée.',
    defaultValue: 'palette',
  },
  {
    name: 'tone',
    type: '"light" | "dark"',
    description: '[TabsList] Force le rendu clair/sombre du shader.',
    defaultValue: 'classe .dark du thème',
  },
  { name: 'compact', type: 'boolean', description: '[TabsList] Icônes seules, labels masqués.', defaultValue: 'false' },
  {
    name: 'fill',
    type: 'boolean',
    description: '[TabsList] La liste occupe tout l’axe, les triggers se partagent l’espace.',
    defaultValue: 'false',
  },
  {
    name: 'triggerAlign',
    type: '"start" | "center" | "end"',
    description: '[TabsList] Alignement du contenu des triggers.',
    defaultValue: '"center"',
  },
  {
    name: 'gap',
    type: 'number | string',
    description: '[TabsList] Espace entre triggers (px ou longueur CSS).',
    defaultValue: 'spacing × 0,5',
  },
  {
    name: 'inset',
    type: 'number | string',
    description: '[TabsList] Marge intérieure de la pilule (px ou longueur CSS).',
    defaultValue: 'spacing × 1',
  },

  // TabsList — physique et effets
  {
    name: 'feel',
    type: '"liquid" | "viscous" | "snappy" | "jelly"',
    description: '[TabsList] Sensation de la goutte. `liquid` = physique d’origine.',
    defaultValue: '"liquid"',
  },
  {
    name: 'physics',
    type: '{ stiffness, damping, tailStiffness, tailDamping, lag, droplets, rippleStrength, cursorStrength, squash }',
    description: '[TabsList] Surcharge fine de la physique, par-dessus `feel` (droplets : 0 à 4).',
    defaultValue: 'feel',
  },
  {
    name: 'effects',
    type: '{ ambient, cursor, ripples, iconScenes }',
    description: '[TabsList] Active/désactive la houle, le ménisque du curseur, les ondulations et les scènes icône.',
    defaultValue: 'tous true',
  },
  {
    name: 'speed',
    type: 'number',
    description: '[TabsList] Facteur de vitesse global (physique, houle, scènes icône), borné 0,25 à 2.',
    defaultValue: '1',
  },
  {
    name: 'defaultFx',
    type: '"auto" | "pop" | "drop" | "spin" | "glow" | "wave" | "plane" | "none"',
    description: '[TabsList] Scène icône des triggers sans `fx` ; `auto` = pop si le trigger contient un svg.',
    defaultValue: '"auto"',
  },
  {
    name: 'sound',
    type: 'boolean | { volume, pitch }',
    description: '[TabsList] « Plip » WebAudio au changement d’onglet.',
    defaultValue: 'false',
  },
  {
    name: 'reducedMotion',
    type: '"auto" | "always" | "never"',
    description: '[TabsList] `auto` suit prefers-reduced-motion.',
    defaultValue: '"auto"',
  },
  {
    name: 'renderer',
    type: '"auto" | "css"',
    description: '[TabsList] `css` force la goutte CSS de secours (sans WebGL).',
    defaultValue: '"auto"',
  },
  {
    name: 'maxDpr',
    type: 'number',
    description: '[TabsList] Densité de pixels maximale du canvas WebGL.',
    defaultValue: '2',
  },

  // TabsList — sticky
  {
    name: 'sticky',
    type: 'boolean',
    description:
      '[TabsList] Liste collée : elle ne défile pas tant que le contenu de l’onglet courant n’est pas terminé, dans les deux orientations et les deux variantes. Aucun ancêtre ne doit avoir overflow hidden/auto entre le Tabs et le conteneur de scroll.',
    defaultValue: 'true',
  },
  {
    name: 'stickyOffset',
    type: 'number | string',
    description:
      '[TabsList] Distance au bord haut du conteneur de scroll quand la liste est collée (ex. sous une topbar).',
    defaultValue: '0',
  },
  {
    name: 'backdrop',
    type: '"none" | "blur" | "solid"',
    description:
      '[TabsList] Fond de la liste : aucun (design inchangé), verre dépoli ou couleur du thème. Utile quand le contenu défile dessous.',
    defaultValue: '"none"',
  },

  // TabsTrigger / TabsContent
  {
    name: 'fx',
    type: '"pop" | "drop" | "spin" | "glow" | "wave" | "plane" | "none"',
    description: '[TabsTrigger] Scène icône jouée à l’activation de cet onglet.',
    defaultValue: 'defaultFx',
  },
  {
    name: 'animation',
    type: '"none" | "fade" | "rise" | "slide" | "blur" | "scale"',
    description: '[TabsContent] Animation d’entrée du panneau ; `slide` suit l’axe de la liste.',
    defaultValue: '"none"',
  },
  {
    name: 'duration',
    type: 'number',
    description: '[TabsContent] Durée de l’animation d’entrée (ms).',
    defaultValue: '320',
  },
  {
    name: 'easing',
    type: 'string',
    description: '[TabsContent] Courbe CSS de l’animation d’entrée.',
    defaultValue: 'cubic-bezier(.22,1,.36,1)',
  },

  // Props de la démo
  {
    name: 'items',
    type: '{ value, label, icon?, fx?, description? }[]',
    description: '[Démo] Onglets de la démo ; icon : home, bell, send, user, settings, sparkles, droplets, waves.',
    defaultValue: '5 onglets',
  },
  { name: 'icons', type: 'boolean', description: '[Démo] Affiche les icônes.', defaultValue: 'true' },
  {
    name: 'contentAnimation',
    type: 'TabsContentAnimation',
    description: '[Démo] Animation d’entrée appliquée à tous les panneaux.',
    defaultValue: '"none"',
  },
  {
    name: 'panelHeight',
    type: 'number',
    description: '[Démo] Hauteur minimale des panneaux (px) : simule un contenu long pour éprouver le sticky.',
    defaultValue: '—',
  },
];

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'tabs',
  description:
    'Tabs « Liquid Waterline » : la liste est une pilule d’eau (shader WebGL, fallback CSS), l’onglet actif une goutte qui s’étire, se scinde et ondule. Horizontal ou vertical, liste toujours collée (sticky), 7 palettes, 4 sensations, entièrement configurable.',
  component: TabsLiquidShowcase as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  variants,
  usage: `import { Tabs, TabsList, TabsTrigger, TabsContent } from '@egen-civitas/ui-kit/components/ui/tabs';

// Base — horizontal, liste collée, eau d'origine
<Tabs defaultValue="home">
  <TabsList>
    <TabsTrigger value="home"><HomeIcon />Accueil</TabsTrigger>
    <TabsTrigger value="alerts" fx="drop"><BellIcon />Alertes</TabsTrigger>
  </TabsList>
  <TabsContent value="home">…</TabsContent>
  <TabsContent value="alerts">…</TabsContent>
</Tabs>

// Vertical, liste à droite, eau « lagon » gélatineuse
<Tabs defaultValue="home" orientation="vertical" listPosition="end">
  <TabsList palette="lagoon" feel="jelly" size="lg" triggerAlign="start">…</TabsList>
  <TabsContent value="home" animation="slide">…</TabsContent>
</Tabs>

// Sous une topbar de 56 px, avec fond verre dépoli
<TabsList stickyOffset={56} backdrop="blur">…</TabsList>

// Réglages fins
<TabsList
  colors={{ tint: '#ffe4f1', rim: '#d6247a' }}
  physics={{ stiffness: 90, damping: 9, droplets: 4 }}
  effects={{ ambient: false }}
  speed={0.8}
  sound={{ volume: 0.1, pitch: 0.7 }}
/>`,
  propsDoc,
};

export default entry;
