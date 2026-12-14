'use client';

// =============================================================================
//  HeroCarousel — carrousel « hero » neutre, piloté entièrement par les props
//
//  Architecture (tout dans ce fichier, de haut en bas) :
//    1. Types publics
//    2. Dispositions  : fonctions PURES « position → pose de chaque carte »
//    3. Transitions de fond et animations de texte : simples descripteurs
//    4. Préréglages (variantes) : combinaisons nommées des axes ci-dessus
//    5. Hooks : état, mesure, lecture automatique, molette, glissé
//    6. Parties : fond, cartes, contenu, contrôles
//    7. Composant racine
//
//  Étendre : `layout`, `transition` et `textAnimation` acceptent un nom intégré
//  OU un descripteur écrit par le consommateur. Aucune donnée n'est embarquée.
// =============================================================================

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
  type TargetAndTransition,
  type Transition,
} from 'motion/react';

import { cn } from '../../../lib/utils';

// -----------------------------------------------------------------------------
//  1. Types publics
// -----------------------------------------------------------------------------

export interface HeroCarouselAction {
  label: React.ReactNode;
  onClick?: () => void;
  /** Rend un lien au lieu d'un bouton. */
  href?: string;
  target?: string;
  appearance?: 'solid' | 'outline' | 'ghost';
  disabled?: boolean;
}

export interface HeroCarouselItem<TData = unknown> {
  /** Clé stable ; à défaut, l'indice. */
  id?: string | number;
  /** Titre. Chaque retour à la ligne devient une ligne animée séparément. */
  title?: string;
  image?: string;
  imageAlt?: string;
  /** Image de la carte, si différente de celle du fond. */
  thumbnail?: string;
  /** Point focal CSS de l'image (`object-position`). */
  focalPoint?: string;
  credit?: React.ReactNode;
  description?: React.ReactNode;
  /** Informations courtes : date, lieu, horaire… */
  meta?: React.ReactNode[];
  actions?: HeroCarouselAction[];
  /** Couleur CSS utilisée par l'étalonnage du fond. */
  accent?: string;
  /** Donnée libre du consommateur, rendue aux fonctions `render*`. */
  data?: TData;
}

export interface HeroCarouselApi {
  index: number;
  count: number;
  playing: boolean;
  canPrev: boolean;
  canNext: boolean;
  goTo: (index: number) => void;
  next: () => void;
  prev: () => void;
  play: () => void;
  pause: () => void;
}

export interface HeroCarouselGeometry {
  /** Hauteur de la carte active ÷ hauteur de la scène. */
  cardHeight: number;
  /** Largeur ÷ hauteur d'une carte. */
  cardRatio: number;
  /** Bornes en pixels de la hauteur de carte. */
  minCardHeight: number;
  maxCardHeight: number;
  /** Espace entre cartes ÷ largeur de carte. */
  gap: number;
  /** Taille d'une carte non active ÷ taille de la carte active. */
  collapsed: number;
  /** Bord haut de la bande, en fraction de la hauteur (filmstrip, arc). */
  stripTop: number;
  /** Marge latérale ÷ largeur de la scène. */
  padding: number;
  /** Cartes visibles de part et d'autre de l'active. */
  visible: number;
  /** Poids du panneau actif par rapport aux autres (accordion). */
  expand: number;
}

export interface HeroCarouselCardPose {
  x: number;
  y: number;
  width: number;
  height: number;
  scale?: number;
  rotate?: number;
  rotateY?: number;
  opacity?: number;
  zIndex?: number;
}

export interface HeroCarouselLayoutArgs {
  /** Indice de la carte. */
  i: number;
  /** Écart à la position courante ; fractionnaire pendant un glissé. */
  offset: number;
  /** Position courante (indice, fractionnaire pendant un glissé). */
  position: number;
  count: number;
  stage: { width: number; height: number };
  card: { width: number; height: number; gap: number; padding: number };
  geometry: HeroCarouselGeometry;
}

export type HeroCarouselPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface HeroCarouselLayout {
  /** Pose d'une carte. Absent : la disposition n'affiche pas de cartes. */
  pose?: (args: HeroCarouselLayoutArgs) => HeroCarouselCardPose;
  /** Distance de glissé (px) pour avancer d'un élément. */
  step?: (args: Omit<HeroCarouselLayoutArgs, 'i' | 'offset'>) => number;
  axis?: 'x' | 'y';
  /** Zone du bloc de texte. */
  placement: HeroCarouselPlacement;
  /** Ajuste la zone de texte à la géométrie de la disposition. */
  contentStyle?: (args: Omit<HeroCarouselLayoutArgs, 'i' | 'offset'>) => React.CSSProperties;
  perspective?: number;
  geometry?: Partial<HeroCarouselGeometry>;
  /** Disposition de repli quand la scène est plus étroite que `compactBelow`. */
  compact?: HeroCarouselLayout;
}

export interface HeroCarouselBackgroundTransition {
  initial: (direction: number) => TargetAndTransition;
  animate: TargetAndTransition;
  exit: (direction: number) => TargetAndTransition;
}

export interface HeroCarouselTextAnimation {
  unit: 'line' | 'word' | 'letter';
  hidden: TargetAndTransition;
  visible: TargetAndTransition;
  /** Décalage entre deux unités, en secondes. */
  stagger: number;
  /** Masque chaque unité (effet de dévoilement). */
  mask?: boolean;
}

export type HeroCarouselLayoutName =
  'filmstrip' | 'coverflow' | 'stack' | 'accordion' | 'thumbnails' | 'column' | 'arc' | 'spotlight';
export type HeroCarouselTransitionName = 'fade' | 'slide' | 'rise' | 'zoom' | 'wipe' | 'iris' | 'blur' | 'none';
export type HeroCarouselTextAnimationName = 'wipe' | 'rise' | 'fade' | 'blur' | 'words' | 'letters' | 'none';
export type HeroCarouselGrade = 'none' | 'hue' | 'tint' | 'mono' | 'duotone';
export type HeroCarouselOverlay = 'none' | 'vertical' | 'bottom' | 'side' | 'vignette' | 'solid';
export type HeroCarouselCardEffect = 'none' | 'dim' | 'grayscale' | 'blur';
export type HeroCarouselIndicator = 'none' | 'rail' | 'dots' | 'segments' | 'fraction';
export type HeroCarouselPresetName =
  'editorial' | 'gallery' | 'deck' | 'panels' | 'cinema' | 'magazine' | 'wheel' | 'minimal';

/** Axes visuels qu'un préréglage peut fixer, et que les props peuvent surcharger. */
export interface HeroCarouselLook {
  layout?: HeroCarouselLayoutName | HeroCarouselLayout;
  transition?: HeroCarouselTransitionName | HeroCarouselBackgroundTransition;
  textAnimation?: HeroCarouselTextAnimationName | HeroCarouselTextAnimation;
  grade?: HeroCarouselGrade;
  overlay?: HeroCarouselOverlay;
  /** Opacité du grain argentique (0 à 1). */
  grain?: number;
  /** Zoom lent sur l'image de fond. */
  kenBurns?: boolean;
  backgroundBlur?: number;
  backgroundScale?: number;
  cardEffect?: HeroCarouselCardEffect;
  cardRadius?: number;
  indicator?: HeroCarouselIndicator;
  arrows?: boolean;
  geometry?: Partial<HeroCarouselGeometry>;
}

export interface HeroCarouselLabels {
  region: string;
  previous: string;
  next: string;
  play: string;
  pause: string;
  slide: (position: number, count: number) => string;
}

export interface HeroCarouselClassNames {
  background: string;
  header: string;
  content: string;
  title: string;
  credit: string;
  description: string;
  meta: string;
  actions: string;
  action: string;
  card: string;
  activeCard: string;
  controls: string;
  indicator: string;
}

export interface HeroCarouselProps<TData = unknown> extends HeroCarouselLook {
  items: HeroCarouselItem<TData>[];
  /** Préréglage de départ ; chaque axe reste surchargeable. */
  variant?: HeroCarouselPresetName;

  // --- État ---
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  loop?: boolean;

  // --- Comportement ---
  autoplay?: boolean;
  autoplayDelay?: number;
  pauseOnHover?: boolean;
  draggable?: boolean;
  /** Largeur de scène (px) sous laquelle le repli compact s’applique ; 0 le désactive. */
  compactBelow?: number;
  wheel?: boolean;
  keyboard?: boolean;
  playPause?: boolean;

  // --- Apparence ---
  /** `media` : clair sur fond sombre (images) ; `theme` : couleurs du thème. */
  tone?: 'media' | 'theme';
  /** Accent des éléments qui n'en définissent pas. */
  accent?: string;
  /** `false` : pas d'image de fond. */
  background?: boolean;
  placement?: HeroCarouselPlacement;
  align?: 'start' | 'center' | 'end';
  /** Taille du titre ÷ hauteur de la scène. */
  titleScale?: number;

  // --- Zones libres ---
  header?: { start?: React.ReactNode; center?: React.ReactNode; end?: React.ReactNode };
  emptyState?: React.ReactNode;
  children?: React.ReactNode;

  // --- Rendu sur mesure ---
  renderBackground?: (item: HeroCarouselItem<TData>, api: HeroCarouselApi) => React.ReactNode;
  renderContent?: (item: HeroCarouselItem<TData>, api: HeroCarouselApi) => React.ReactNode;
  renderCard?: (item: HeroCarouselItem<TData>, state: { index: number; active: boolean }) => React.ReactNode;
  renderControls?: (api: HeroCarouselApi) => React.ReactNode;

  labels?: Partial<HeroCarouselLabels>;
  className?: string;
  classNames?: Partial<HeroCarouselClassNames>;
  style?: React.CSSProperties;
}

// -----------------------------------------------------------------------------
//  2. Dispositions
// -----------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** 0 sur la carte active, 1 à partir de la voisine. */
const away = (offset: number) => Math.min(1, Math.abs(offset));
/** Fondu au-delà du nombre de cartes visibles. */
const fadeBeyond = (offset: number, visible: number) => clamp(visible + 1 - Math.abs(offset), 0, 1);

export const heroCarouselLayouts: Record<HeroCarouselLayoutName, HeroCarouselLayout> = {
  /** Bande centrée, bord haut commun, seule l'active est déployée. */
  filmstrip: {
    placement: 'top',
    pose: ({ offset, stage, card, geometry }) => ({
      x: stage.width / 2 + offset * (card.width + card.gap) - card.width / 2,
      y: stage.height * geometry.stripTop,
      width: card.width,
      height: mix(card.height, card.height * geometry.collapsed, away(offset)),
    }),
    contentStyle: ({ stage, geometry }) => ({ bottom: stage.height * (1 - geometry.stripTop) }),
  },

  /** Galerie en perspective, voisines pivotées. */
  coverflow: {
    placement: 'bottom',
    perspective: 1200,
    geometry: { cardHeight: 0.46, visible: 3 },
    pose: ({ offset, stage, card, geometry }) => {
      const distance = Math.abs(offset);
      const shift = Math.sign(offset) * (away(offset) * 0.78 + Math.max(0, distance - 1) * 0.44) * card.width;
      return {
        x: stage.width / 2 + shift - card.width / 2,
        y: stage.height * 0.13,
        width: card.width,
        height: card.height,
        rotateY: -clamp(offset, -1, 1) * 46,
        scale: 1 - Math.min(distance, 3) * 0.1,
        opacity: fadeBeyond(offset, geometry.visible),
        zIndex: 100 - Math.round(distance * 10),
      };
    },
  },

  /** Pile de cartes : la suivante dépasse derrière l'active. */
  stack: {
    placement: 'left',
    geometry: { cardHeight: 0.6, visible: 3 },
    pose: ({ offset, stage, card, geometry }) => {
      const behind = Math.max(0, offset);
      const leaving = Math.max(0, -offset);
      const spread = card.width * 0.14;
      return {
        x: stage.width - card.padding - card.width - geometry.visible * spread + behind * spread - leaving * card.width,
        y: (stage.height - card.height) / 2,
        width: card.width,
        height: card.height,
        rotate: behind * 3 - leaving * 12,
        scale: 1 - Math.min(behind, geometry.visible) * 0.07,
        opacity: leaving > 0 ? clamp(1 - leaving, 0, 1) : fadeBeyond(offset, geometry.visible),
        zIndex: 100 - Math.round(offset * 10),
      };
    },
  },

  /** Panneaux pleine largeur, l'actif se déploie. L'ordre reste fixe. */
  accordion: {
    placement: 'top',
    geometry: { cardHeight: 0.44, visible: 3, expand: 4, maxCardHeight: 900 },
    pose: ({ i, position, count, stage, card, geometry }) => {
      const shown = Math.min(count, geometry.visible * 2 + 1);
      const start = clamp(position - geometry.visible, 0, count - shown);
      const weight = (j: number) => mix(geometry.expand, 1, away(j - position)) * clamp(1 - (start - j), 0, 1);
      let total = 0;
      let before = 0;
      for (let j = Math.floor(start); j < Math.min(count, Math.ceil(start + shown)); j += 1) {
        const w = weight(j) * clamp(start + shown - j, 0, 1);
        total += w;
        if (j < i) before += w;
      }
      const room = stage.width - card.padding * 2 - card.gap * (shown - 1);
      const unit = total > 0 ? room / total : 0;
      const inside = i >= Math.floor(start) && i < Math.ceil(start + shown);
      return {
        x: card.padding + before * unit + (i - start) * card.gap,
        y: stage.height - card.height - CONTROLS_SPACE,
        width: inside ? weight(i) * clamp(start + shown - i, 0, 1) * unit : 0,
        height: card.height,
        opacity: inside ? 1 : 0,
      };
    },
    step: ({ stage, geometry }) => stage.width / (geometry.visible * 2 + 1),
    contentStyle: ({ card }) => ({ bottom: card.height + CONTROLS_SPACE }),
  },

  /** Vignettes des éléments suivants en bas à droite. */
  thumbnails: {
    placement: 'left',
    geometry: { cardHeight: 0.22, collapsed: 0.82, visible: 3, gap: 0.1 },
    pose: ({ offset, stage, card, geometry }) => {
      const height = mix(card.height, card.height * geometry.collapsed, away(offset));
      // Autant de vignettes que la largeur en permet.
      const room = Math.floor((stage.width - card.padding * 2) / (card.width + card.gap));
      const visible = clamp(room - 1, 0, geometry.visible);
      const start = stage.width - card.padding - (visible + 1) * (card.width + card.gap);
      return {
        x: start + offset * (card.width + card.gap),
        y: stage.height - CONTROLS_SPACE - height,
        width: card.width,
        height,
        opacity: offset < 0 ? clamp(1 + offset, 0, 1) : fadeBeyond(offset, visible),
      };
    },
  },

  /** Bande verticale à droite. */
  column: {
    placement: 'left',
    axis: 'y',
    geometry: { cardHeight: 0.24, cardRatio: 1.4, collapsed: 0.72, visible: 1 },
    pose: ({ offset, stage, card, geometry }) => {
      const width = mix(card.width, card.width * geometry.collapsed, away(offset));
      return {
        x: stage.width - card.padding - width,
        y: stage.height / 2 - card.height / 2 + offset * (card.height + card.gap),
        width,
        height: card.height,
        opacity: fadeBeyond(offset, geometry.visible),
      };
    },
    step: ({ card }) => card.height + card.gap,
  },

  /** Roue : les cartes suivent un arc de cercle. */
  arc: {
    placement: 'top',
    geometry: { cardHeight: 0.32, stripTop: 0.52, visible: 4 },
    pose: ({ offset, stage, card, geometry }) => {
      const angle = offset * 13;
      const radians = (angle * Math.PI) / 180;
      const radius = Math.max(stage.height * 1.1, card.width * 5);
      return {
        x: stage.width / 2 + radius * Math.sin(radians) - card.width / 2,
        y: stage.height * geometry.stripTop + radius * (1 - Math.cos(radians)),
        width: card.width,
        height: card.height,
        rotate: angle,
        scale: mix(1.08, 0.92, away(offset)),
        opacity: fadeBeyond(offset, geometry.visible),
        zIndex: 100 - Math.round(Math.abs(offset) * 10),
      };
    },
    contentStyle: ({ stage, geometry }) => ({ bottom: stage.height * (1 - geometry.stripTop) }),
  },

  /** Aucune carte : une seule image plein cadre. */
  spotlight: { placement: 'left', step: ({ stage }) => stage.width * 0.35 },
};

// Replis pour les scènes étroites : les cartes ne passent jamais sous le texte.
heroCarouselLayouts.column.compact = heroCarouselLayouts.thumbnails;
heroCarouselLayouts.stack.compact = {
  placement: 'bottom',
  geometry: { cardHeight: 0.4, visible: 2 },
  pose: (args) => {
    const { stage, card, geometry } = args;
    const spread = geometry.visible * card.width * 0.14;
    const wide = heroCarouselLayouts.stack.pose!(args);
    // Même pile, recentrée horizontalement au-dessus du texte.
    const wideOrigin = stage.width - card.padding - card.width - spread;
    return {
      ...wide,
      x: wide.x - wideOrigin + (stage.width - card.width - spread) / 2,
      y: Math.max(56, stage.height * 0.09),
    };
  },
};

// -----------------------------------------------------------------------------
//  3. Transitions de fond et animations de texte
// -----------------------------------------------------------------------------

export const heroCarouselTransitions: Record<HeroCarouselTransitionName, HeroCarouselBackgroundTransition> = {
  fade: { initial: () => ({ opacity: 0 }), animate: { opacity: 1 }, exit: () => ({ opacity: 0 }) },
  slide: {
    initial: (d) => ({ x: `${d * 100}%` }),
    animate: { x: '0%' },
    exit: (d) => ({ x: `${d * -100}%` }),
  },
  rise: {
    initial: (d) => ({ y: `${d * 100}%` }),
    animate: { y: '0%' },
    exit: (d) => ({ y: `${d * -35}%` }),
  },
  zoom: {
    initial: () => ({ opacity: 0, scale: 1.18 }),
    animate: { opacity: 1, scale: 1 },
    exit: () => ({ opacity: 0, scale: 0.94 }),
  },
  wipe: {
    initial: (d) => ({ clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }),
    animate: { clipPath: 'inset(0% 0% 0% 0%)' },
    exit: () => ({ opacity: 0.99 }),
  },
  iris: {
    initial: () => ({ clipPath: 'circle(0% at 50% 50%)' }),
    animate: { clipPath: 'circle(75% at 50% 50%)' },
    exit: () => ({ opacity: 0.99 }),
  },
  blur: {
    initial: () => ({ opacity: 0, filter: 'blur(28px)' }),
    animate: { opacity: 1, filter: 'blur(0px)' },
    exit: () => ({ opacity: 0, filter: 'blur(28px)' }),
  },
  none: { initial: () => ({}), animate: {}, exit: () => ({}) },
};

export const heroCarouselTextAnimations: Record<HeroCarouselTextAnimationName, HeroCarouselTextAnimation> = {
  wipe: { unit: 'line', hidden: { y: '110%' }, visible: { y: '0%' }, stagger: 0.07, mask: true },
  rise: { unit: 'line', hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0 }, stagger: 0.09 },
  fade: { unit: 'line', hidden: { opacity: 0 }, visible: { opacity: 1 }, stagger: 0.05 },
  blur: {
    unit: 'line',
    hidden: { opacity: 0, filter: 'blur(14px)' },
    visible: { opacity: 1, filter: 'blur(0px)' },
    stagger: 0.08,
  },
  words: { unit: 'word', hidden: { opacity: 0, y: '60%' }, visible: { opacity: 1, y: '0%' }, stagger: 0.06 },
  letters: { unit: 'letter', hidden: { y: '110%' }, visible: { y: '0%' }, stagger: 0.022, mask: true },
  none: { unit: 'line', hidden: {}, visible: {}, stagger: 0 },
};

// -----------------------------------------------------------------------------
//  4. Préréglages
// -----------------------------------------------------------------------------

export const heroCarouselPresets: Record<HeroCarouselPresetName, HeroCarouselLook> = {
  editorial: {
    layout: 'filmstrip',
    transition: 'fade',
    textAnimation: 'wipe',
    grade: 'hue',
    overlay: 'vertical',
    grain: 0.22,
    kenBurns: true,
    backgroundScale: 1.28,
    cardEffect: 'dim',
    indicator: 'rail',
  },
  gallery: {
    layout: 'coverflow',
    transition: 'blur',
    textAnimation: 'words',
    overlay: 'vignette',
    backgroundBlur: 24,
    backgroundScale: 1.2,
    cardRadius: 14,
    indicator: 'dots',
    arrows: true,
  },
  deck: {
    layout: 'stack',
    transition: 'zoom',
    textAnimation: 'rise',
    grade: 'duotone',
    overlay: 'side',
    cardRadius: 20,
    indicator: 'fraction',
    arrows: true,
  },
  panels: {
    layout: 'accordion',
    transition: 'fade',
    textAnimation: 'blur',
    overlay: 'vertical',
    cardEffect: 'grayscale',
    cardRadius: 10,
    indicator: 'none',
  },
  cinema: {
    layout: 'thumbnails',
    transition: 'wipe',
    textAnimation: 'letters',
    overlay: 'side',
    kenBurns: true,
    cardRadius: 8,
    indicator: 'segments',
    arrows: true,
  },
  magazine: {
    layout: 'column',
    transition: 'rise',
    textAnimation: 'wipe',
    grade: 'tint',
    overlay: 'side',
    grain: 0.14,
    cardEffect: 'grayscale',
    indicator: 'rail',
  },
  wheel: {
    layout: 'arc',
    transition: 'iris',
    textAnimation: 'words',
    overlay: 'solid',
    cardRadius: 12,
    cardEffect: 'dim',
    indicator: 'dots',
  },
  minimal: {
    layout: 'spotlight',
    transition: 'fade',
    textAnimation: 'fade',
    overlay: 'bottom',
    indicator: 'segments',
    arrows: true,
  },
};

const DEFAULT_GEOMETRY: HeroCarouselGeometry = {
  cardHeight: 0.264,
  cardRatio: 0.75,
  minCardHeight: 96,
  maxCardHeight: 520,
  gap: 0.038,
  collapsed: 0.5,
  stripTop: 0.5,
  padding: 0.025,
  visible: 8,
  expand: 4,
};

const DEFAULT_LABELS: HeroCarouselLabels = {
  region: 'Carrousel',
  previous: 'Précédent',
  next: 'Suivant',
  play: 'Lancer la lecture',
  pause: 'Mettre en pause',
  slide: (position, count) => `Élément ${position} sur ${count}`,
};

/** Hauteur réservée aux contrôles en bas de scène. */
const CONTROLS_SPACE = 64;

/** Taille de scène utilisée avant la première mesure (et sans mise en page). */
const FALLBACK_STAGE = { width: 1024, height: 600 };

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const shade = (percent: number) => `color-mix(in oklab, var(--hc-shade) ${percent}%, transparent)`;

const OVERLAYS: Record<HeroCarouselOverlay, string | undefined> = {
  none: undefined,
  vertical: `linear-gradient(to bottom, ${shade(45)}, transparent 45%, ${shade(55)})`,
  bottom: `linear-gradient(to top, ${shade(75)}, transparent 65%)`,
  side: `linear-gradient(to right, ${shade(75)}, transparent 70%)`,
  vignette: `radial-gradient(ellipse at center, transparent 30%, ${shade(75)})`,
  solid: shade(55),
};

// -----------------------------------------------------------------------------
//  5. Hooks
// -----------------------------------------------------------------------------

/** Indice contrôlé ou non, borné ou circulaire, avec le sens du dernier mouvement. */
function useCarouselIndex(
  count: number,
  controlled: number | undefined,
  defaultIndex: number,
  loop: boolean,
  onIndexChange?: (index: number) => void,
) {
  const [own, setOwn] = React.useState(defaultIndex);
  const index = clamp(controlled ?? own, 0, Math.max(0, count - 1));

  const [move, setMove] = React.useState({ index, direction: 1 });
  if (move.index !== index) {
    const raw = index - move.index;
    const wrapped = loop && Math.abs(raw) > count / 2;
    setMove({ index, direction: Math.sign(wrapped ? -raw : raw) || 1 });
  }

  const goTo = React.useCallback(
    (target: number) => {
      if (count === 0) return;
      const next = loop ? ((target % count) + count) % count : clamp(target, 0, count - 1);
      if (next === index) return;
      if (controlled === undefined) setOwn(next);
      onIndexChange?.(next);
    },
    [controlled, count, index, loop, onIndexChange],
  );

  return { index, direction: move.direction, goTo };
}

/** Mesure la scène. Le nœud est un état : il peut apparaître après le montage. */
function useStageSize() {
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [size, setSize] = React.useState(FALLBACK_STAGE);

  React.useEffect(() => {
    if (!node) return;
    const read = () => {
      if (node.clientWidth && node.clientHeight) setSize({ width: node.clientWidth, height: node.clientHeight });
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return { node, setNode, size };
}

/** Molette et pavé tactile ; rend la main à la page en bout de course. */
function useWheelNavigation(node: HTMLElement | null, enabled: boolean, api: HeroCarouselApi) {
  const latest = React.useRef(api);
  latest.current = api;

  React.useEffect(() => {
    if (!node || !enabled) return;
    let travelled = 0;
    let lockedUntil = 0;
    const onWheel = (event: WheelEvent) => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const { canNext, canPrev, index, goTo } = latest.current;
      if ((delta > 0 && !canNext) || (delta < 0 && !canPrev)) {
        travelled = 0;
        return;
      }
      event.preventDefault();
      if (event.timeStamp < lockedUntil) return;
      travelled += delta;
      if (Math.abs(travelled) < 60) return;
      goTo(index + Math.sign(travelled));
      travelled = 0;
      lockedUntil = event.timeStamp + 420;
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [node, enabled]);
}

/** Glissé en direct : `drag` est un décalage fractionnaire appliqué à la position. */
function useDragNavigation(axis: 'x' | 'y', step: number, api: HeroCarouselApi) {
  const [drag, setDrag] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const swallowClick = React.useRef(false);

  const toItems = (pixels: number) => -pixels / Math.max(1, step);

  return {
    drag,
    dragging,
    swallowClick,
    handlers: {
      onPanStart: () => {
        swallowClick.current = true;
        setDragging(true);
      },
      onPan: (_: PointerEvent, info: PanInfo) => {
        const raw = toItems(info.offset[axis]);
        // Résistance aux extrémités quand le carrousel ne boucle pas.
        const blocked = (raw > 0 && !api.canNext) || (raw < 0 && !api.canPrev);
        setDrag(blocked ? raw * 0.15 : raw);
      },
      onPanEnd: (_: PointerEvent, info: PanInfo) => {
        const thrown = toItems(info.offset[axis] + info.velocity[axis] * 0.12);
        setDrag(0);
        setDragging(false);
        api.goTo(api.index + Math.round(thrown));
        // Le `click` qui suit un glissé ne doit pas sélectionner la carte pressée.
        window.setTimeout(() => (swallowClick.current = false), 0);
      },
    },
  };
}

// -----------------------------------------------------------------------------
//  6. Parties
// -----------------------------------------------------------------------------

const HeroCarouselContext = React.createContext<HeroCarouselApi | null>(null);

/** Pilotage depuis n'importe quel composant placé dans le carrousel. */
export function useHeroCarousel(): HeroCarouselApi {
  const api = React.useContext(HeroCarouselContext);
  if (!api) throw new Error('useHeroCarousel doit être utilisé à l’intérieur de <HeroCarousel>.');
  return api;
}

interface BackgroundProps {
  item: HeroCarouselItem;
  accent: string;
  grade: HeroCarouselGrade;
  blur: number;
  scale: number;
  kenBurns: boolean;
}

function GradedBackground({ item, accent, grade, blur, scale, kenBurns }: BackgroundProps) {
  const filter = [blur > 0 ? `blur(${blur}px)` : '', grade === 'mono' || grade === 'duotone' ? 'grayscale(1)' : '']
    .filter(Boolean)
    .join(' ');
  const layer = (mixBlendMode: React.CSSProperties['mixBlendMode'], opacity = 1) => (
    <div className="absolute inset-0" style={{ backgroundColor: accent, mixBlendMode, opacity }} />
  );

  return (
    <>
      {item.image ? (
        <motion.img
          src={item.image}
          alt=""
          aria-hidden
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: filter || undefined, objectPosition: item.focalPoint }}
          initial={{ scale: kenBurns ? scale * 1.11 : scale }}
          animate={{ scale }}
          transition={{ duration: kenBurns ? 6 : 0, ease: 'linear' }}
        />
      ) : (
        <div className="absolute inset-0" style={{ backgroundColor: accent }} />
      )}
      {grade === 'hue' && (
        <>
          {layer('color')}
          {layer('multiply', 0.55)}
        </>
      )}
      {grade === 'tint' && layer('multiply', 0.35)}
      {grade === 'duotone' && layer('multiply')}
    </>
  );
}

function AnimatedTitle({
  text,
  animation,
  reduced,
}: {
  text: string;
  animation: HeroCarouselTextAnimation;
  reduced: boolean;
}) {
  let order = 0;
  const unit = (content: string, key: React.Key, block: boolean) => {
    const delay = order++ * animation.stagger;
    return (
      <span
        key={key}
        className={cn(block ? 'block' : 'inline-block align-bottom', animation.mask && 'overflow-hidden')}
      >
        <motion.span
          className={cn('whitespace-pre', block ? 'block whitespace-pre-wrap' : 'inline-block')}
          initial={reduced ? false : animation.hidden}
          animate={animation.visible}
          transition={reduced ? { duration: 0 } : { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
        >
          {content}
        </motion.span>
      </span>
    );
  };

  return (
    <>
      {text.split('\n').map((line, lineIndex) => {
        if (animation.unit === 'line') return unit(line, lineIndex, true);
        return (
          <span key={lineIndex} className="block">
            {line.split(' ').map((word, wordIndex, words) => (
              <React.Fragment key={wordIndex}>
                {animation.unit === 'word' ? (
                  unit(word, wordIndex, false)
                ) : (
                  <span className="inline-block whitespace-nowrap">
                    {Array.from(word).map((letter, letterIndex) => unit(letter, letterIndex, false))}
                  </span>
                )}
                {wordIndex < words.length - 1 && ' '}
              </React.Fragment>
            ))}
          </span>
        );
      })}
    </>
  );
}

const ACTION_STYLES: Record<NonNullable<HeroCarouselAction['appearance']>, string> = {
  solid: 'bg-(--hc-fg) text-(--hc-bg) hover:opacity-85',
  outline: 'border border-current hover:bg-(--hc-fg)/10',
  ghost: 'underline-offset-4 hover:underline',
};

function Actions({
  actions,
  classNames,
}: {
  actions: HeroCarouselAction[];
  classNames: Partial<HeroCarouselClassNames>;
}) {
  return (
    <div className={cn('pointer-events-auto flex flex-wrap gap-3', classNames.actions)}>
      {actions.map((action, i) => {
        const className = cn(
          'inline-flex min-h-10 items-center gap-2 rounded-md px-5 text-sm font-medium transition focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none disabled:opacity-50',
          ACTION_STYLES[action.appearance ?? (i === 0 ? 'solid' : 'outline')],
          classNames.action,
        );
        return action.href && !action.disabled ? (
          <a
            key={i}
            href={action.href}
            target={action.target}
            rel={action.target === '_blank' ? 'noopener noreferrer' : undefined}
            onClick={action.onClick}
            className={className}
          >
            {action.label}
          </a>
        ) : (
          <button key={i} type="button" disabled={action.disabled} onClick={action.onClick} className={className}>
            {action.label}
          </button>
        );
      })}
    </div>
  );
}

const PLACEMENT: Record<HeroCarouselPlacement, string> = {
  top: 'inset-x-0 top-0 justify-end',
  bottom: 'inset-x-0 bottom-12 justify-end',
  left: 'inset-y-0 left-0 w-full justify-center sm:w-1/2',
  right: 'inset-y-0 right-0 w-full justify-center sm:w-1/2',
  center: 'inset-0 justify-center',
};

const ALIGN = {
  start: 'items-start text-left',
  center: 'items-center text-center',
  end: 'items-end text-right',
} as const;

interface ContentProps {
  item: HeroCarouselItem;
  animation: HeroCarouselTextAnimation;
  titleSize: number;
  reduced: boolean;
  classNames: Partial<HeroCarouselClassNames>;
}

function DefaultContent({ item, animation, titleSize, reduced, classNames }: ContentProps) {
  return (
    <>
      {item.title && (
        <h2
          className={cn('font-semibold tracking-tight text-balance', classNames.title)}
          style={{ fontSize: titleSize, lineHeight: 0.98 }}
        >
          <span className="sr-only">{item.title.replace(/\n/g, ' ')}</span>
          <span aria-hidden>
            <AnimatedTitle text={item.title} animation={animation} reduced={reduced} />
          </span>
        </h2>
      )}
      {item.credit && <p className={cn('text-xs opacity-80', classNames.credit)}>{item.credit}</p>}
      {item.description && (
        <p className={cn('max-w-prose text-sm opacity-90 sm:text-base', classNames.description)}>{item.description}</p>
      )}
      {!!item.meta?.length && (
        <ul className={cn('flex flex-wrap gap-x-6 gap-y-1 text-xs tabular-nums opacity-80', classNames.meta)}>
          {item.meta.map((fact, i) => (
            <li key={i}>{fact}</li>
          ))}
        </ul>
      )}
      {!!item.actions?.length && <Actions actions={item.actions} classNames={classNames} />}
    </>
  );
}

const CONTROL_BUTTON =
  'inline-flex size-9 items-center justify-center rounded-full border border-current/40 transition hover:bg-(--hc-fg)/10 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none disabled:opacity-30';

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface ControlsProps {
  api: HeroCarouselApi;
  indicator: HeroCarouselIndicator;
  arrows: boolean;
  playPause: boolean;
  delay: number;
  labels: HeroCarouselLabels;
  classNames: Partial<HeroCarouselClassNames>;
}

function DefaultControls({ api, indicator, arrows, playPause, delay, labels, classNames }: ControlsProps) {
  const { index, count, playing } = api;
  const two = (n: number) => String(n).padStart(2, '0');

  return (
    <div className={cn('absolute inset-x-0 bottom-0 z-[200] flex items-center gap-4 px-5 py-3', classNames.controls)}>
      {indicator !== 'none' && (
        <div className={cn('flex min-w-0 flex-1 items-center', classNames.indicator)}>
          {indicator === 'rail' && (
            <div className="w-full max-w-56">
              <div className="flex justify-between text-xs tabular-nums opacity-80">
                <span>{two(index + 1)}</span>
                <span>{two(count)}</span>
              </div>
              <div className="relative mt-2 h-px w-full bg-(--hc-fg)/25">
                <motion.div
                  className="absolute inset-y-0 bg-(--hc-fg)"
                  style={{ width: `${100 / count}%` }}
                  initial={false}
                  animate={{ left: `${(index / count) * 100}%` }}
                />
              </div>
            </div>
          )}
          {indicator === 'fraction' && (
            <span className="text-sm tabular-nums">
              {index + 1} / {count}
            </span>
          )}
          {(indicator === 'dots' || indicator === 'segments') && (
            <div className={cn('flex gap-1.5', indicator === 'segments' && 'w-full max-w-72')}>
              {Array.from({ length: count }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={labels.slide(i + 1, count)}
                  aria-current={i === index || undefined}
                  onClick={() => api.goTo(i)}
                  className={cn(
                    'flex h-6 items-center focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none',
                    indicator === 'segments' && 'flex-1',
                  )}
                >
                  {indicator === 'dots' ? (
                    <span
                      className={cn(
                        'block size-2 rounded-full bg-(--hc-fg) transition-all',
                        i === index ? 'w-6' : 'opacity-40',
                      )}
                    />
                  ) : (
                    <span className="block h-0.5 w-full overflow-hidden bg-(--hc-fg)/30">
                      <motion.span
                        key={`${index}-${playing}`}
                        className="block h-full origin-left bg-(--hc-fg)"
                        initial={{ scaleX: i < index || (i === index && !playing) ? 1 : 0 }}
                        animate={{ scaleX: i <= index ? 1 : 0 }}
                        transition={{ duration: i === index && playing ? delay / 1000 : 0, ease: 'linear' }}
                      />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="ml-auto flex gap-2">
        {playPause && (
          <button
            type="button"
            className={CONTROL_BUTTON}
            aria-label={playing ? labels.pause : labels.play}
            onClick={playing ? api.pause : api.play}
          >
            {icon(playing ? 'M9 5v14M15 5v14' : 'M7 5l12 7-12 7z')}
          </button>
        )}
        {arrows && (
          <>
            <button
              type="button"
              className={CONTROL_BUTTON}
              aria-label={labels.previous}
              disabled={!api.canPrev}
              onClick={api.prev}
            >
              {icon('M15 5l-7 7 7 7')}
            </button>
            <button
              type="button"
              className={CONTROL_BUTTON}
              aria-label={labels.next}
              disabled={!api.canNext}
              onClick={api.next}
            >
              {icon('M9 5l7 7-7 7')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
//  7. Composant racine
// -----------------------------------------------------------------------------

function HeroCarouselInner<TData>(props: HeroCarouselProps<TData>, ref: React.ForwardedRef<HeroCarouselApi>) {
  const preset = heroCarouselPresets[props.variant ?? 'editorial'];
  // Une prop `undefined` ne doit pas effacer la valeur du préréglage.
  const look: HeroCarouselLook = {
    ...preset,
    ...(Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as HeroCarouselLook),
  };

  const {
    items,
    index: controlled,
    defaultIndex = 0,
    onIndexChange,
    loop = false,
    autoplay = false,
    autoplayDelay = 4000,
    pauseOnHover = true,
    draggable = true,
    compactBelow = 640,
    wheel = true,
    keyboard = true,
    playPause = autoplay,
    tone = 'media',
    accent = 'var(--primary)',
    background = true,
    align,
    titleScale = 0.075,
    header,
    emptyState = null,
    children,
    renderBackground,
    renderContent,
    renderCard,
    renderControls,
    className,
    classNames = {},
    style,
  } = props;

  const {
    grade = 'none',
    overlay = 'vertical',
    grain = 0,
    kenBurns = false,
    backgroundBlur = 0,
    backgroundScale = 1.05,
    cardEffect = 'none',
    cardRadius = 0,
    indicator = 'rail',
    arrows = false,
  } = look;

  const chosenLayout = typeof look.layout === 'object' ? look.layout : heroCarouselLayouts[look.layout ?? 'filmstrip'];
  const transition =
    typeof look.transition === 'object' ? look.transition : heroCarouselTransitions[look.transition ?? 'fade'];
  const textAnimation =
    typeof look.textAnimation === 'object'
      ? look.textAnimation
      : heroCarouselTextAnimations[look.textAnimation ?? 'wipe'];
  const labels = { ...DEFAULT_LABELS, ...props.labels };
  const reduced = !!useReducedMotion();
  const count = items.length;

  // --- État ---
  const { index, direction, goTo } = useCarouselIndex(count, controlled, defaultIndex, loop, onIndexChange);
  const [userPaused, setUserPaused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const playing = autoplay && !userPaused && !reduced && count > 1;

  const api: HeroCarouselApi = {
    index,
    count,
    playing,
    canPrev: count > 1 && (loop || index > 0),
    canNext: count > 1 && (loop || index < count - 1),
    goTo,
    next: () => goTo(index + 1),
    prev: () => goTo(index - 1),
    play: () => setUserPaused(false),
    pause: () => setUserPaused(true),
  };
  React.useImperativeHandle(ref, () => api);

  // --- Géométrie ---
  const { node, setNode, size: stage } = useStageSize();
  const layout = chosenLayout.compact && stage.width < compactBelow ? chosenLayout.compact : chosenLayout;
  const geometry: HeroCarouselGeometry = {
    ...DEFAULT_GEOMETRY,
    ...layout.geometry,
    // La géométrie d'un préréglage ne vaut que pour sa propre disposition.
    ...(props.layout === undefined ? preset.geometry : undefined),
    ...props.geometry,
  };
  let cardHeight = clamp(stage.height * geometry.cardHeight, geometry.minCardHeight, geometry.maxCardHeight);
  cardHeight = Math.min(cardHeight, (stage.width * 0.62) / geometry.cardRatio);
  const card = {
    height: cardHeight,
    width: cardHeight * geometry.cardRatio,
    gap: Math.max(4, Math.round(cardHeight * geometry.cardRatio * geometry.gap)),
    padding: Math.max(16, Math.round(stage.width * geometry.padding)),
  };
  const axis = layout.axis ?? 'x';
  const layoutArgs = { count, stage, card, geometry, position: index };
  const step = layout.step?.(layoutArgs) ?? card.width + card.gap;

  const { drag, dragging, swallowClick, handlers } = useDragNavigation(axis, step, api);
  const position = index + drag;
  const canDrag = draggable && count > 1;

  useWheelNavigation(node, wheel && count > 1, api);

  // --- Lecture automatique ---
  const held = dragging || focused || (pauseOnHover && hovered);
  const running = playing && !held;
  React.useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => goTo(index === count - 1 ? 0 : index + 1), autoplayDelay);
    return () => window.clearTimeout(timer);
  }, [running, autoplayDelay, count, goTo, index]);

  // Écart de chaque carte, par le plus court chemin en mode boucle.
  const offsetOf = (i: number) => {
    let offset = i - position;
    if (loop && layout !== heroCarouselLayouts.accordion) offset -= Math.round(offset / count) * count;
    return offset;
  };
  // Une carte qui change de côté en bouclant se téléporte au lieu de traverser la scène.
  const previousOffsets = React.useRef<number[]>([]);
  React.useEffect(() => {
    previousOffsets.current = items.map((_, i) => offsetOf(i));
  });

  const spring: Transition =
    reduced || dragging ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 34, mass: 0.9 };

  const toneClass =
    tone === 'theme'
      ? '[--hc-fg:var(--foreground)] [--hc-bg:var(--background)] [--hc-shade:var(--background)]'
      : '[--hc-fg:white] [--hc-bg:black] [--hc-shade:black]';
  const rootClass = cn(
    'relative isolate h-full min-h-[24rem] w-full overflow-hidden bg-(--hc-bg) text-(--hc-fg) select-none',
    'outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-inset',
    toneClass,
    className,
  );

  const active = items[index];
  if (!active) {
    return (
      <div className={rootClass} style={style}>
        {emptyState}
      </div>
    );
  }

  const itemAccent = active.accent ?? accent;
  const placement = props.placement ?? layout.placement;
  const titleSize = Math.round(clamp(Math.min(stage.height * titleScale, stage.width * 0.1), 24, 160));

  return (
    <HeroCarouselContext.Provider value={api}>
      <motion.div
        ref={setNode}
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.region}
        tabIndex={0}
        className={rootClass}
        style={{ touchAction: canDrag ? (axis === 'x' ? 'pan-y' : 'pan-x') : undefined, ...style }}
        onPanStart={canDrag ? handlers.onPanStart : undefined}
        onPan={canDrag ? handlers.onPan : undefined}
        onPanEnd={canDrag ? handlers.onPanEnd : undefined}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
        }}
        onKeyDown={(event) => {
          // Les champs placés dans les zones libres gardent leurs flèches.
          if (!keyboard || (event.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
          const targets: Record<string, number> = {
            [axis === 'x' ? 'ArrowLeft' : 'ArrowUp']: index - 1,
            [axis === 'x' ? 'ArrowRight' : 'ArrowDown']: index + 1,
            Home: 0,
            End: count - 1,
          };
          if (!(event.key in targets)) return;
          event.preventDefault();
          goTo(targets[event.key]!);
        }}
      >
        {/* Fond */}
        <div className={cn('absolute inset-0 -z-10 overflow-hidden', classNames.background)} aria-hidden>
          {(background || renderBackground) && (
            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={active.id ?? index}
                className="absolute inset-0"
                custom={direction}
                variants={{
                  enter: (d: number) => transition.initial(d),
                  center: { ...transition.animate, zIndex: 1 },
                  leave: (d: number) => ({ ...transition.exit(d), zIndex: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="leave"
                transition={{ duration: reduced ? 0 : 0.7, ease: 'easeOut' }}
              >
                {renderBackground ? (
                  renderBackground(active, api)
                ) : (
                  <GradedBackground
                    item={active}
                    accent={itemAccent}
                    grade={grade}
                    blur={backgroundBlur}
                    scale={backgroundScale}
                    kenBurns={kenBurns && !reduced}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
          <div className="absolute inset-0 z-[2]" style={{ background: OVERLAYS[overlay] }} />
          {grain > 0 && (
            <div
              className="pointer-events-none absolute inset-0 z-[3] mix-blend-overlay"
              style={{ backgroundImage: GRAIN, backgroundSize: '180px 180px', opacity: grain }}
            />
          )}
        </div>

        {header && (
          <div
            className={cn(
              'absolute inset-x-0 top-0 z-[200] grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-5 py-4',
              classNames.header,
            )}
          >
            <div className="justify-self-start">{header.start}</div>
            <div className="justify-self-center">{header.center}</div>
            <div className="justify-self-end">{header.end}</div>
          </div>
        )}

        {/* Texte */}
        <div
          className={cn(
            'pointer-events-none absolute z-[150] flex flex-col gap-3 py-6',
            PLACEMENT[placement],
            ALIGN[align ?? (placement === 'bottom' || placement === 'center' ? 'center' : 'start')],
            classNames.content,
          )}
          style={{
            paddingInline: card.padding,
            ...(placement === layout.placement ? layout.contentStyle?.(layoutArgs) : undefined),
          }}
          aria-live={running ? 'off' : 'polite'}
        >
          <React.Fragment key={active.id ?? index}>
            {renderContent ? (
              renderContent(active, api)
            ) : (
              <DefaultContent
                item={active}
                animation={textAnimation}
                titleSize={titleSize}
                reduced={reduced}
                classNames={classNames}
              />
            )}
          </React.Fragment>
        </div>

        {/* Cartes */}
        {layout.pose && (
          <div className="pointer-events-none absolute inset-0 z-[100]" style={{ perspective: layout.perspective }}>
            {items.map((item, i) => {
              const offset = offsetOf(i);
              const pose = layout.pose!({ ...layoutArgs, position, i, offset });
              const { scale = 1, rotate = 0, rotateY = 0, opacity = 1, zIndex = 1 } = pose;
              const visible = opacity > 0.01 && pose.x < stage.width && pose.x + pose.width > 0;
              const selected = i === index;
              const jumped = Math.abs(offset - (previousOffsets.current[i] ?? offset)) > count / 2;
              const source = item.thumbnail ?? item.image;
              return (
                <motion.button
                  key={item.id ?? i}
                  type="button"
                  aria-label={item.title?.replace(/\n/g, ' ') ?? item.imageAlt ?? labels.slide(i + 1, count)}
                  aria-current={selected || undefined}
                  aria-hidden={!visible || undefined}
                  tabIndex={visible ? 0 : -1}
                  onClick={() => {
                    if (!swallowClick.current) goTo(i);
                  }}
                  className={cn(
                    'absolute top-0 left-0 overflow-hidden bg-(--hc-fg)/5 focus-visible:ring-2 focus-visible:ring-current focus-visible:outline-none',
                    visible ? 'pointer-events-auto' : 'pointer-events-none',
                    canDrag && 'cursor-grab active:cursor-grabbing',
                    classNames.card,
                    selected && classNames.activeCard,
                  )}
                  style={{ borderRadius: cardRadius, zIndex }}
                  initial={false}
                  animate={{
                    x: pose.x,
                    y: pose.y,
                    width: pose.width,
                    height: pose.height,
                    scale,
                    rotate,
                    rotateY,
                    opacity,
                  }}
                  transition={jumped ? { duration: 0 } : spring}
                >
                  <span
                    className={cn(
                      'block h-full w-full transition-[filter] duration-500',
                      !selected && cardEffect === 'grayscale' && 'grayscale',
                      !selected && cardEffect === 'blur' && 'blur-[2px]',
                      !selected && cardEffect === 'dim' && 'brightness-[0.75]',
                    )}
                  >
                    {renderCard ? (
                      renderCard(item, { index: i, active: selected })
                    ) : source ? (
                      <img
                        src={source}
                        alt=""
                        draggable={false}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        style={{ objectPosition: item.focalPoint ?? '50% 26%' }}
                      />
                    ) : (
                      <span className="block h-full w-full" style={{ backgroundColor: item.accent ?? accent }} />
                    )}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}

        {renderControls ? (
          renderControls(api)
        ) : (
          <DefaultControls
            api={api}
            indicator={count > 1 ? indicator : 'none'}
            arrows={arrows && count > 1}
            playPause={playPause && autoplay}
            delay={autoplayDelay}
            labels={labels}
            classNames={classNames}
          />
        )}
        {children}
      </motion.div>
    </HeroCarouselContext.Provider>
  );
}

/** Carrousel « hero » générique. La `ref` expose l'API de pilotage. */
export const HeroCarousel = React.forwardRef(HeroCarouselInner) as <TData = unknown>(
  props: HeroCarouselProps<TData> & { ref?: React.Ref<HeroCarouselApi> },
) => React.ReactElement | null;
