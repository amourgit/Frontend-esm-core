import type React from 'react';
import GridMenuShowcase from '../../../../demos/examples/grid-menu-showcase';
import { type GridMenuShowcaseRow } from '../../../../demos/examples/grid-menu-showcase';
import type { UiKitComponentEntry, UiKitPropDoc, UiKitVariant } from '../../../kit/types';

// =============================================================================
//  grid-menu — grille de liens à révélation directionnelle — vitrine
//
//  Le composant vit dans @egen-civitas/ui-kit (registry/new-york-v4/grid/grid-menu.tsx).
//  Cette fiche rend la démo pilotable `GridMenuShowcase` : les réglages du menu
//  et des items sont passés à plat, l'atelier JSON permet de les essayer à chaud.
//  Chaque variante est autonome.
// =============================================================================

const v = (name: string, props: Record<string, unknown> = {}): UiKitVariant => ({ name, props });

const withRows = (rows: GridMenuShowcaseRow[]): Record<string, unknown> => ({ rows });

const variants: UiKitVariant[] = [
  v('Base — cadre bordé, filets, balayage inversé'),

  // — Tailles
  v('Petite', { size: 'sm' }),
  v('Grande', { size: 'lg' }),

  // — Teintes du calque (bascule clair/sombre du thème)
  v('Calque primaire', { flip: 'primary' }),
  v('Calque accent', { flip: 'accent' }),
  v('Mixte — teinte par case', {
    rows: [
      {
        columns: 4,
        items: [
          { label: 'Gmail', icon: 'mail', href: 'https://mail.google.com', flip: 'primary' },
          { label: 'GitHub', icon: 'github', href: 'https://github.com', flip: 'accent' },
          { label: 'X', icon: 'x', href: 'https://x.com', flip: 'inverse' },
          { label: 'Code', icon: 'code', href: 'https://react.dev', flip: 'primary' },
        ],
      },
    ],
  }),

  // — Effets de survol
  v('Fondu', { hover: 'fade' }),
  v('Sans calque', { hover: 'none' }),
  v('Sens fixe — depuis la gauche', { direction: 'left' }),
  v('Sens fixe — depuis la droite', { direction: 'right' }),

  // — Mise en page
  v('Tuiles — sans filets', { divided: false }),
  v('Sans cadre', { variant: 'plain' }),
  v(
    'Colonnes auto',
    withRows([
      {
        columns: 'auto',
        items: [
          { label: 'Gmail', icon: 'mail', href: 'https://mail.google.com' },
          { label: 'GitHub', icon: 'github', href: 'https://github.com' },
          { label: 'X', icon: 'x', href: 'https://x.com' },
          { label: 'LinkedIn', icon: 'linkedin', href: 'https://linkedin.com' },
          { label: 'Instagram', icon: 'instagram', href: 'https://instagram.com' },
          { label: 'Facebook', icon: 'facebook', href: 'https://facebook.com' },
        ],
      },
    ]),
  ),

  // — Contenu
  v('Avec légendes', {
    rows: [
      {
        columns: 3,
        items: [
          { label: 'Gmail', icon: 'mail', caption: 'Mail', href: 'https://mail.google.com' },
          { label: 'GitHub', icon: 'github', caption: 'Code', href: 'https://github.com' },
          { label: 'Site', icon: 'globe', caption: 'Web', href: 'https://example.com' },
        ],
      },
    ],
  }),
  v('Avec logos image', {
    rows: [
      {
        columns: 3,
        items: [
          {
            label: 'GitHub',
            imgSrc: 'https://cdn.simpleicons.org/github/ffffff',
            imgAlt: 'GitHub',
            href: 'https://github.com',
          },
          {
            label: 'X',
            imgSrc: 'https://cdn.simpleicons.org/x/ffffff',
            imgAlt: 'X',
            href: 'https://x.com',
          },
          {
            label: 'LinkedIn',
            imgSrc: 'https://cdn.simpleicons.org/linkedin/ffffff',
            imgAlt: 'LinkedIn',
            href: 'https://linkedin.com',
          },
        ],
      },
    ],
  }),
  v('État désactivé', {
    rows: [
      {
        columns: 3,
        items: [
          { label: 'Gmail', icon: 'mail', href: 'https://mail.google.com' },
          { label: 'GitHub', icon: 'github', href: 'https://github.com', disabled: true },
          { label: 'Site', icon: 'globe', href: 'https://example.com' },
        ],
      },
    ],
  }),
];

const propsDoc: UiKitPropDoc[] = [
  // GridMenu — racine
  {
    name: 'variant',
    type: '"default" | "plain"',
    description: '[GridMenu] `default` = cadre bordé arrondi ; `plain` = sans cadre (à intégrer dans une carte).',
    defaultValue: '"default"',
  },
  {
    name: 'divided',
    type: 'boolean',
    description:
      '[GridMenu] Filets de séparation entre rangées et cellules (défaut) ; `false` = tuiles espacées et arrondies.',
    defaultValue: 'true',
  },
  {
    name: 'size / flip / hover / direction',
    type: '"sm"|"md"|"lg" · "inverse"|"primary"|"accent" · "clip"|"fade"|"none" · "auto"|côtés',
    description: '[GridMenu] Valeurs par défaut héritées par tous les items (surcouchables par item).',
    defaultValue: 'md · inverse · clip · auto',
  },

  // GridMenuRow
  {
    name: 'columns',
    type: 'number | "auto"',
    description: '[GridMenuRow] Nombre de colonnes de la rangée ; `"auto"` = auto-fit (minimum ~7rem par cellule).',
    defaultValue: '"auto"',
  },

  // GridMenuItem
  {
    name: 'icon',
    type: 'React.ElementType',
    description: '[GridMenuItem] Icône affichée (composant recevant `className` : lucide, framework…).',
    defaultValue: '—',
  },
  {
    name: 'imgSrc / imgAlt',
    type: 'string',
    description: '[GridMenuItem] Logo image (remplace l’icône) — utile pour les icônes de marque.',
    defaultValue: '—',
  },
  {
    name: 'label',
    type: 'string',
    description: '[GridMenuItem] Nom accessible de la case (aria-label).',
    defaultValue: '—',
  },
  {
    name: 'caption',
    type: 'ReactNode',
    description: '[GridMenuItem] Légende affichée sous le glyphe.',
    defaultValue: '—',
  },
  {
    name: 'children',
    type: 'ReactNode',
    description: '[GridMenuItem] Contenu entièrement personnalisé (remplace icône et image).',
    defaultValue: '—',
  },
  {
    name: 'href / onSelect',
    type: 'string / () => void',
    description:
      '[GridMenuItem] `href` rend un lien (onSelect = clic complémentaire) ; `onSelect` seul rend un bouton ; ni l’un ni l’autre = case en lecture seule.',
    defaultValue: '—',
  },
  {
    name: 'external',
    type: 'boolean',
    description:
      '[GridMenuItem] `target="_blank" rel="noopener noreferrer"` — défaut : automatique si href est http(s).',
    defaultValue: 'auto',
  },
  {
    name: 'size',
    type: '"sm" | "md" | "lg"',
    description: '[GridMenuItem] Hauteur de la case et taille du glyphe (h-20 / h-28 / h-36).',
    defaultValue: 'hérité de GridMenu ("md")',
  },
  {
    name: 'flip',
    type: '"inverse" | "primary" | "accent"',
    description:
      '[GridMenuItem] Teinte du calque de survol. `inverse` = --surface-inverse (sombre en thème clair, clair en thème sombre — suit le thème en direct).',
    defaultValue: 'hérité de GridMenu ("inverse")',
  },
  {
    name: 'hover',
    type: '"clip" | "fade" | "none"',
    description:
      '[GridMenuItem] `clip` = balayage directionnel par clip-path (défaut) ; `fade` = fondu ; `none` = pas de calque (simple fond au survol).',
    defaultValue: 'hérité de GridMenu ("clip")',
  },
  {
    name: 'direction',
    type: '"auto" | "left" | "right" | "top" | "bottom"',
    description: '[GridMenuItem] Sens du balayage ; `auto` = côté du rectangle le plus proche du pointeur.',
    defaultValue: 'hérité de GridMenu ("auto")',
  },
  {
    name: 'reducedMotion',
    type: '"auto" | "always" | "never"',
    description: '[GridMenuItem] `auto` suit prefers-reduced-motion (alors le calque bascule sans animation).',
    defaultValue: '"auto"',
  },
  {
    name: 'disabled',
    type: 'boolean',
    description: '[GridMenuItem] Case inactive (opacité, sans interaction).',
    defaultValue: 'false',
  },

  // Props de la démo
  {
    name: 'rows',
    type: '{ columns?, items: { label, icon?, imgSrc?, caption?, href?, flip?, hover?, direction?, disabled? }[] }[]',
    description:
      '[Démo] Rangées de la démo ; icon : mail, github, x, linkedin, instagram, facebook, discord, code, globe, youtube, chrome, google, tiktok, spotify.',
    defaultValue: '3 rangées (mail+github / 4 réseaux / discord+code+web)',
  },
];

const entry: UiKitComponentEntry = {
  name: 'grid-menu',
  description:
    'GridMenu — grille de liens à révélation directionnelle : au survol, un calque inversé (sombre en thème clair, clair en thème sombre) balaie la case depuis le côté le plus proche du pointeur. Cadre ou tuiles, filets ou non, 3 teintes de calque, 3 effets de survol, tailles et colonnes configurables.',
  component: GridMenuShowcase as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  variants,
  usage: `import { GridMenu, GridMenuRow, GridMenuItem } from '@egen-civitas/ui-kit/components/grid/grid-menu';
import { IconBrandGithub, IconBrandX, IconBrandLinkedin, IconBrandInstagram, IconMail, IconCode, IconWorld } from '@tabler/icons-react';

<GridMenu>
  <GridMenuRow columns={4}>
    <GridMenuItem icon={IconBrandGithub} label="GitHub" href="https://github.com" />
    <GridMenuItem icon={IconBrandX} label="X" href="https://x.com" />
    <GridMenuItem icon={IconBrandLinkedin} label="LinkedIn" href="https://linkedin.com" />
    <GridMenuItem icon={IconBrandInstagram} label="Instagram" href="https://instagram.com" />
  </GridMenuRow>
</GridMenu>

// Teinte « primaire », fondu, tuiles sans filets, légendes
<GridMenu flip="primary" hover="fade" divided={false}>
  <GridMenuRow columns={3}>
    <GridMenuItem icon={IconMail} label="Gmail" caption="Mail" href="https://mail.google.com" />
    <GridMenuItem icon={IconCode} label="Code" caption="Dev" onSelect={openEditor} />
    <GridMenuItem icon={IconWorld} label="Site" caption="Web" href="https://example.com" disabled />
  </GridMenuRow>
</GridMenu>`,
  propsDoc,
};

export default entry;
