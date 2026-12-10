import type React from 'react';
import CardShowcase from '../../../../demos/examples/card-showcase';
import type { UiKitComponentEntry, UiKitPropDoc, UiKitVariant } from '../../../kit/types';

// =============================================================================
//  card — « DecoratedCard » — vitrine
//
//  Le composant vit dans @egen-civitas/ui-kit (registry/new-york-v4/ui/card.tsx) et
//  remplace l'ancienne Card shadcn. Cette fiche rend la démo pilotable
//  `CardShowcase` : toutes les props de Card y sont passées à plat, l'atelier
//  JSON permet de les essayer à chaud. Chaque variante est autonome (les
//  variantes ne sont pas fusionnées avec les props par défaut).
// =============================================================================

const v = (name: string, props: Record<string, unknown> = {}): UiKitVariant => ({ name, props });

const variants: UiKitVariant[] = [
  // — Les 10 traitements décoratifs du cadre
  v('Default', { variant: 'default' }),
  v('Dots — lignes et pastilles', { variant: 'dots' }),
  v('Gradient — lignes dégradées', { variant: 'gradient' }),
  v('Plus — croix aux angles', { variant: 'plus' }),
  v('Neubrutalism — ombre dure', { variant: 'neubrutalism' }),
  v('Inner — panneau interne', { variant: 'inner' }),
  v('Lifted — relief', { variant: 'lifted' }),
  v('Corners — équerres', { variant: 'corners' }),
  v('Glass — verre dépoli', { variant: 'glass', backdrop: 'aurora' }),
  v('Mirror — reflet', { variant: 'mirror' }),

  // — Gabarits (padding et espacement de toutes les variantes)
  v('Petit (sm)', { variant: 'default', size: 'sm' }),
  v('Grand (lg)', { variant: 'default', size: 'lg' }),
  v('Mirror · petit', { variant: 'mirror', size: 'sm' }),
  v('Mirror · grand', { variant: 'mirror', size: 'lg' }),
  v('Mirror · icône', { variant: 'mirror', size: 'icon' }),
  v('Glass · icône', { variant: 'glass', size: 'icon', backdrop: 'sunset' }),
  v('Default · icône', { variant: 'default', size: 'icon' }),

  // — Contenu : en-tête avec action, pied, mise en page
  v('Action et pied', { variant: 'default', withAction: true, withFooter: true }),
  v('Statistiques', {
    variant: 'lifted',
    sample: 'stats',
    title: 'Santé de la plateforme',
    description: 'Dernières 24 h',
  }),
  v('Texte libre', { variant: 'inner', sample: 'text', title: 'Contenu libre', description: 'Aucune taille imposée' }),
  v('Disposition en ligne (row)', { variant: 'default', layout: 'row', sample: 'icon' }),
  v('Texte centré', { variant: 'gradient', align: 'center', sample: 'text' }),
  v('Largeur du contenu', { variant: 'default', fullWidth: false, sample: 'status' }),
  v('Sans titre ni description', { variant: 'default', title: '', description: '', sample: 'stats' }),

  // — Couleurs et accent
  v('Pastilles sur mesure', { variant: 'dots', dotsColor: '#f97316' }),
  v('Accent — équerres', { variant: 'corners', accent: '#2563eb' }),
  v('Accent — croix', { variant: 'plus', accent: '#db2777' }),
  v('Accent — ombre dure', { variant: 'neubrutalism', accent: '#7c3aed' }),
  v('Accent — halo mirror', { variant: 'mirror', accent: '#14b8a6' }),
  v('Accent — anneau du verre', { variant: 'glass', accent: '#ffffff', backdrop: 'lagoon' }),
  v('Fond et bordure personnalisés', {
    variant: 'default',
    background: '#fffbeb',
    borderColor: '#f59e0b',
  }),
  v('Sans bordure', { variant: 'default', bordered: false, elevation: 'md' }),

  // — Forme, relief et verre
  v('Rayon — aucun', { variant: 'default', radius: 'none' }),
  v('Rayon — 2xl', { variant: 'default', radius: '2xl' }),
  v('Rayon — pilule', { variant: 'mirror', radius: 'full', size: 'sm', sample: 'icon' }),
  v('Ombre — xl', { variant: 'default', elevation: 'xl' }),
  v('Padding sur mesure', { variant: 'default', padding: { x: 'xl', y: 'sm' }, gap: 'sm' }),
  v('Verre — flou fort', { variant: 'glass', blur: 28, backdrop: 'sunset' }),
  v('Verre — sur grille', { variant: 'glass', backdrop: 'grid' }),
  v('Cadre seul (sans décorations)', { variant: 'corners', decorated: false }),

  // — Interaction et états
  v('Survol — lift', { variant: 'default', hover: 'lift' }),
  v('Survol — glow', { variant: 'default', hover: 'glow', accent: '#2563eb' }),
  v('Survol — bordure', { variant: 'plus', hover: 'border', accent: '#16a34a' }),
  v('Cliquable (pressable)', { variant: 'neubrutalism', pressable: true, hover: 'lift', tabIndex: 0, role: 'button' }),
  v('Sélectionnée', { variant: 'default', selected: true }),
  v('Désactivée', { variant: 'default', disabled: true }),
  v('Chargement', { variant: 'default', loading: true }),

  // — Animations
  v('Apparition — rise', { variant: 'lifted', appear: 'rise' }),
  v('Apparition — scale', { variant: 'corners', appear: 'scale', duration: 450 }),
  v('Apparition — blur', { variant: 'glass', appear: 'blur', backdrop: 'aurora' }),
  v('Apparition — fade lente', { variant: 'inner', appear: 'fade', duration: 900 }),

  // — Éléments sémantiques
  v('Balise article', { variant: 'default', as: 'article', titleAs: 'h2' }),
];

const propsDoc: UiKitPropDoc[] = [
  // Cadre
  {
    name: 'variant',
    type: '"default" | "dots" | "gradient" | "plus" | "neubrutalism" | "inner" | "lifted" | "corners" | "glass" | "mirror"',
    description: 'Traitement décoratif du cadre.',
    defaultValue: '"default"',
  },
  {
    name: 'size',
    type: '"sm" | "default" | "lg" | "icon"',
    description:
      'Gabarit : padding et espacement de TOUTES les variantes (sm 1rem, default 1.5rem, lg 2rem). `icon` = tuile compacte centrée, ronde pour mirror et glass.',
    defaultValue: '"default"',
  },
  {
    name: 'radius',
    type: '"none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "full" | string | number',
    description: 'Rayon des coins : jeton du thème, longueur CSS ou nombre (px).',
    defaultValue: 'propre à la variante',
  },
  {
    name: 'elevation',
    type: '"none" | "xs" | "sm" | "md" | "lg" | "xl"',
    description: 'Ombre portée du cadre (jetons --shadow-*).',
    defaultValue: 'propre à la variante',
  },
  {
    name: 'bordered',
    type: 'boolean',
    description: 'Bordure visible ; `false` la retire de toutes les variantes.',
    defaultValue: 'true',
  },
  { name: 'borderColor', type: 'string', description: 'Couleur de la bordure (CSS).', defaultValue: 'var(--border)' },
  {
    name: 'background',
    type: 'string',
    description: 'Couleur de fond de la surface (CSS) ; pour glass, remplace le dégradé translucide.',
    defaultValue: 'var(--card)',
  },
  {
    name: 'accent',
    type: 'string',
    description:
      'Couleur d’accent des décorations : pastilles, croix, équerres, ombre dure, halo mirror, anneau glass, survols glow et border, contour de sélection.',
    defaultValue: 'jetons du thème',
  },
  {
    name: 'dotsColor',
    type: 'string',
    description: 'Couleur des pastilles du variant dots (prioritaire sur `accent`).',
    defaultValue: 'var(--success)',
  },
  { name: 'blur', type: 'number', description: 'Flou d’arrière-plan du variant glass (px).', defaultValue: '14' },
  {
    name: 'fullWidth',
    type: 'boolean',
    description:
      'Occupe toute la largeur du parent ; `false` = largeur du contenu. Un `w-[…]` du consommateur l’emporte toujours.',
    defaultValue: 'true',
  },
  {
    name: 'decorated',
    type: 'boolean',
    description: 'Affiche les décorations de la variante ; `false` = cadre seul.',
    defaultValue: 'true',
  },

  // Contenu
  { name: 'title', type: 'ReactNode', description: 'Titre — contenu libre.', defaultValue: '—' },
  { name: 'description', type: 'ReactNode', description: 'Description — contenu libre.', defaultValue: '—' },
  {
    name: 'action',
    type: 'ReactNode',
    description: 'Action alignée à droite de l’en-tête (bouton, menu…).',
    defaultValue: '—',
  },
  { name: 'footer', type: 'ReactNode', description: 'Pied de carte.', defaultValue: '—' },
  {
    name: 'children',
    type: 'ReactNode',
    description: 'Contenu libre : aucune taille imposée, la carte s’adapte.',
    defaultValue: '—',
  },
  {
    name: 'layout',
    type: '"stack" | "row"',
    description: 'Disposition du contenu : empilé, ou en ligne (icône/média à côté du texte).',
    defaultValue: '"stack"',
  },
  {
    name: 'align',
    type: '"start" | "center" | "end"',
    description: 'Alignement du texte du contenu.',
    defaultValue: '"start"',
  },
  {
    name: 'padding',
    type: 'CardSpace | { x?, y? }',
    description: 'Padding interne : échelle (none, xs, sm, md, lg, xl), longueur CSS, nombre (px), ou `{ x, y }`.',
    defaultValue: 'selon size',
  },
  {
    name: 'gap',
    type: 'CardSpace',
    description: 'Espace vertical entre en-tête, contenu et pied.',
    defaultValue: 'selon size',
  },
  {
    name: 'as',
    type: '"div" | "section" | "article" | "aside" | "li"',
    description: 'Balise du conteneur.',
    defaultValue: '"div"',
  },
  {
    name: 'titleAs',
    type: '"div" | "h1"–"h6" | "p" | "span"',
    description: 'Balise du titre en mode props.',
    defaultValue: '"h3"',
  },
  {
    name: 'contentClassName / contentStyle',
    type: 'string / CSSProperties',
    description: 'Conteneur de contenu interne (padding), sans toucher au cadre décoratif.',
    defaultValue: '—',
  },
  {
    name: 'headerClassName / titleClassName / descriptionClassName / footerClassName',
    type: 'string',
    description: 'Classes de chaque zone en mode props.',
    defaultValue: '—',
  },

  // Interaction
  {
    name: 'hover',
    type: '"none" | "lift" | "glow" | "border"',
    description: 'Effet au survol (glass garde en plus son balayage lumineux).',
    defaultValue: '"none"',
  },
  {
    name: 'pressable',
    type: 'boolean',
    description:
      'Retour tactile : curseur, enfoncement, anneau de focus. Le rôle et le tabIndex restent à votre charge.',
    defaultValue: 'false',
  },
  { name: 'selected', type: 'boolean', description: 'Carte sélectionnée : contour d’accent.', defaultValue: 'false' },
  {
    name: 'disabled',
    type: 'boolean',
    description: 'Carte atténuée, sans interaction (aria-disabled).',
    defaultValue: 'false',
  },
  {
    name: 'loading',
    type: 'boolean',
    description: 'Voile animé et contenu atténué (aria-busy).',
    defaultValue: 'false',
  },

  // Animation
  {
    name: 'appear',
    type: '"none" | "fade" | "rise" | "scale" | "blur"',
    description: 'Animation d’apparition.',
    defaultValue: '"none"',
  },
  { name: 'duration', type: 'number', description: 'Durée des animations et transitions (ms).', defaultValue: '200' },

  // Sous-composants
  {
    name: 'CardHeader · CardTitle · CardDescription · CardAction · CardContent · CardFooter',
    type: 'composants',
    description:
      'API composée d’origine, conservée. Le conteneur porte le padding ; chaque zone le re-donne en négatif : `p-0` ou `px-2` posés sur CardContent gardent leur sens (plein-bord, retrait). `border-b` / `border-t` sur CardHeader / CardFooter ajoutent l’espacement attendu.',
    defaultValue: '—',
  },
  {
    name: 'CardTitle as / CardDescription as',
    type: 'string',
    description: 'Balise rendue (div par défaut, comme avant).',
    defaultValue: '"div"',
  },
  {
    name: 'DecoratedCard',
    type: 'alias',
    description: 'Nom du composant dans le framework : même composant que Card, pour migrer sans changer d’import.',
    defaultValue: '—',
  },

  // Démo
  {
    name: 'backdrop',
    type: '"none" | "aurora" | "sunset" | "lagoon" | "grid"',
    description: '[Démo] Fond coloré derrière la carte (indispensable pour apprécier le verre).',
    defaultValue: '"none"',
  },
  {
    name: 'sample',
    type: '"none" | "status" | "stats" | "text" | "icon"',
    description: '[Démo] Contenu d’exemple.',
    defaultValue: '"status"',
  },
  {
    name: 'withAction / withFooter',
    type: 'boolean',
    description: '[Démo] Affiche une action d’en-tête / un pied de carte.',
    defaultValue: 'false',
  },
];

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'card',
  description:
    'Card « DecoratedCard » : 10 traitements décoratifs du cadre (dots, gradient, plus, neubrutalism, inner, lifted, corners, glass, mirror), contenu libre sans taille imposée, API par props ou composée, entièrement configurable (gabarit, rayon, couleurs, ombre, survol, états, animations).',
  component: CardShowcase as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { variant: 'default' },
  variants,
  usage: `import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from '@egen-civitas/ui-kit/components/ui/card';

// Par props — la carte s'adapte à son contenu
<Card variant="lifted" title="Statut de l'espace" description="Actif depuis 3 mois">
  <StatusBadge status="active" />
</Card>

// En-tête avec action et pied
<Card variant="glass" title="Rapport" action={<Button size="icon-sm">…</Button>} footer={<Button>Ouvrir</Button>}>
  …
</Card>

// API composée (inchangée) : même rendu, mêmes espacements
<Card>
  <CardHeader className="border-b">
    <CardTitle>Facturation</CardTitle>
    <CardDescription>Mars 2026</CardDescription>
    <CardAction><Button size="sm">Exporter</Button></CardAction>
  </CardHeader>
  <CardContent>…</CardContent>
  <CardContent className="p-0">{/* plein-bord : table, image… */}</CardContent>
  <CardFooter className="border-t">…</CardFooter>
</Card>

// Configuration fine
<Card
  variant="corners"
  accent="#2563eb"
  radius="xl"
  padding={{ x: 'lg', y: 'sm' }}
  hover="glow"
  appear="rise"
  duration={350}
  selected
/>

// Verre : posez-le sur un fond coloré ou une image
<Card variant="glass" blur={24} accent="#ffffff" title="Verre" />`,
  propsDoc,
};

export default entry;
