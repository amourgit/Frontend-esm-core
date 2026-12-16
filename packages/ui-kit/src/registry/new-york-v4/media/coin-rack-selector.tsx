/** @category CoinRackSelector */
// =============================================================================
//  CoinRackSelector — sélecteur 3D de « pièces », neutre et entièrement piloté par props
//
//  Aucune donnée métier ici : éléments, textes, couleurs et comportements viennent
//  du consommateur. Chaque axe accepte un préréglage nommé OU une implémentation
//  maison :
//
//    variant    préréglage complet (disposition + socle + effets + animations…)
//    layout     rack | row | coverflow | carousel | arc | deck | wheel | helix | wave | grid | podium
//    base       block | pedestal | platform | ring | none
//    shape      disc | hexagon | octagon | squircle | diamond | [[x, y], …]
//    finish     chrome | gold | copper | graphite | matte | glass | neon
//    faceFinish enamel | matte | metallic | flat | holographic
//    effects    neon | soft | spotlight | sparkle | mirror | none
//    idle       float | sway | spin | pulse | tilt | none
//    entrance   rise | drop | zoom | spin | gather | none
//    flourish   flip | roll | hop | pulse | none
//    motion     default | smooth | bouncy | snappy | slow | instant
//    palette    theme | midnight | daylight
//
//  Plan du fichier : 1. Types · 2. Utilitaires · 3. Dispositions · 4. Animations ·
//  5. Matières et formes · 6. Effets · 7. Variantes · 8. Couleurs et textures ·
//  9. Constructeurs 3D · 10. Moteur de scène · 11. Composant React.
//
//  `three` est chargé à la demande : il ne pèse rien tant que le composant n'est
//  pas monté. Sans WebGL, le composant se replie sur une liste de liens/boutons.
// =============================================================================
import * as React from 'react';
import type * as Three from 'three';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

/* ═══════════════════════════════════ 1. TYPES ═══════════════════════════════════ */

type ThreeModule = typeof Three;

export type CoinVec3 = [number, number, number];

export interface CoinItem<TData = unknown> {
  id: string;
  label: string;
  /** Couleur de la face (toute couleur CSS, `var(--…)` comprise). */
  color?: string;
  /** Balisage SVG (`currentColor` suit `iconColor`), URL d'image ou élément SVG React (ex. icône Lucide). */
  icon?: string | React.ReactElement;
  /** Image couvrant toute la face. */
  image?: string;
  /** Texte/monogramme gravé sur la face quand il n'y a ni icône ni image. */
  text?: string;
  /** Couleur de l'icône SVG et du texte. Par défaut : noir ou blanc selon la face. */
  iconColor?: string;
  description?: React.ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  /** Visible mais non activable ; sauté par la navigation pas à pas. */
  disabled?: boolean;
  /** Charge utile libre, restituée dans les callbacks. */
  data?: TData;
}

export interface CoinPose {
  position: CoinVec3;
  rotation: CoinVec3;
  scale?: number;
  visible?: boolean;
  /** Orientation du socle (dispositions circulaires). */
  baseYaw?: number;
}

/** Réglages numériques d'une disposition. Les angles sont en degrés. */
export interface CoinLayoutOptions {
  /** Multiplicateur d'écartement (1 = valeur de la disposition). */
  spacing?: number;
  /** Rayon des dispositions circulaires. */
  radius?: number;
  /** Nombre maximal de positions sur l'anneau (`carousel`). */
  segments?: number;
  /** Colonnes de la grille. */
  columns?: number;
  /** Hauteur dont s'élève la pièce active. */
  lift?: number;
  /** Avancée de la pièce active vers la caméra. */
  forward?: number;
  activeScale?: number;
  restAngle?: number;
  activeAngle?: number;
  /** Nombre de pièces visibles de chaque côté. */
  visibleRange?: number;
  /** Enfoncement dans le socle (disposition `rack`). */
  sink?: number;
  [key: string]: number | undefined;
}

export interface CoinLayoutInput {
  /** Position continue et signée par rapport à la pièce active. */
  offset: number;
  /** Index de l'élément affiché. */
  index: number;
  count: number;
  /** Nombre d'exemplaires rendus (multiple de `count` en boucle). */
  total: number;
  /** 0 = au repos, 1 = active (le ressort peut légèrement dépasser). */
  lift: number;
  time: number;
  options: CoinLayoutOptions;
}

export interface CoinCamera {
  /** Direction d'observation (position relative à la cible). */
  direction: CoinVec3;
  target: CoinVec3;
  fov?: number;
  /** Largeur / hauteur (unités monde) qui doivent rester visibles. */
  fitWidth: number;
  fitHeight: number;
}

/** Une disposition = des mathématiques pures : écrivez la vôtre et passez-la à `layout`. */
export interface CoinLayout {
  pose: (input: CoinLayoutInput) => CoinPose;
  camera: (context: { count: number; total: number; options: CoinLayoutOptions }) => CoinCamera;
  /** Exemplaires minimum pour remplir la scène en boucle. */
  minInstances?: number;
  /** `false` : jamais de boucle (ex. grille). */
  loop?: boolean;
  dragAxis?: 'x' | 'y';
  /** Hauteur du centre d'une pièce au repos au-dessus de son socle. */
  restHeight?: (options: CoinLayoutOptions) => number;
}

export interface CoinMotion {
  /** Ressort de défilement : [raideur, amortissement]. */
  slide: [number, number];
  /** Ressort d'élévation : [raideur, amortissement]. */
  lift: [number, number];
}

export interface CoinTransform {
  x?: number;
  y?: number;
  z?: number;
  rotX?: number;
  rotY?: number;
  rotZ?: number;
  /** Multiplicateur d'échelle. */
  scale?: number;
  /** Rotation continue en radians/seconde. */
  spin?: number;
  /** 0 = toutes les pièces au centre, 1 = à leur place (entrées). */
  gather?: number;
}

export type CoinIdle = (context: { time: number; index: number }) => CoinTransform;
export type CoinEntrance = (progress: number, context: { offset: number; index: number }) => CoinTransform;
export type CoinFlourish = (progress: number) => CoinTransform;

export type CoinShape = 'disc' | 'hexagon' | 'octagon' | 'squircle' | 'diamond' | Array<[number, number]>;

export interface CoinMaterial {
  color?: string;
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transmission?: number;
  iridescence?: number;
  opacity?: number;
  envMapIntensity?: number;
}

export interface CoinFaceMaterial extends Omit<CoinMaterial, 'color' | 'emissive'> {
  /** Face non éclairée (rendu « à plat », couleurs exactes). */
  unlit?: boolean;
  /** Reflet peint dans la texture, 0 à 1. */
  sheen?: number;
  /** Liserés gravés sur la face. */
  rings?: boolean;
}

/** Intensités des effets (0 = désactivé). */
export interface CoinEffects {
  /** Flaque de lumière au pied des pièces. */
  halo?: number;
  /** Faisceau montant. */
  beam?: number;
  /** Faisceau descendant sur la pièce active. */
  spotlight?: number;
  /** Lueur diffuse par-dessus la pièce active. */
  bloom?: number;
  /** Lumières ponctuelles qui teintent la scène. */
  underlight?: number;
  /** Particules montantes autour de la pièce active. */
  particles?: number;
  /** Reflet miroir sous les pièces. */
  reflection?: number;
  shadows?: boolean;
}

export interface CoinBaseContext {
  THREE: ThreeModule;
  radius: number;
  /** Distance entre deux emplacements (rack). */
  pitch: number;
  color: Three.Color;
  glow: Three.Color;
  slot: number;
  /** Enregistre une ressource à libérer au démontage. */
  track: <T extends { dispose: () => void }>(resource: T) => T;
}

export interface CoinBaseInstance {
  object: Three.Object3D;
  update?: (state: { active: number; time: number; restYaw: number; baseYaw: number }) => void;
}

/** Socle sur mesure : le sommet doit se trouver à y = 0. */
export type CoinBaseBuilder = (context: CoinBaseContext) => CoinBaseInstance;
export type CoinBaseName = 'block' | 'pedestal' | 'platform' | 'ring' | 'none';

export interface CoinPalette {
  background?: string;
  foreground?: string;
  /** Lumière des effets ; `'item'` = couleur de chaque pièce. */
  glow?: string;
  /** Matière des socles. */
  base?: string;
  /** Face par défaut des éléments sans `color`. */
  item?: string;
}

export interface CoinLighting {
  key?: number;
  keyColor?: string;
  left?: string;
  right?: string;
  exposure?: number;
  /** Lente rotation de l'environnement (reflets vivants). */
  drift?: boolean;
}

export interface CoinAutoPlay {
  interval?: number;
  direction?: 1 | -1;
  mode?: 'loop' | 'pingpong' | 'random';
  pauseOnHover?: boolean;
  pauseOnFocus?: boolean;
}

export interface CoinInteraction {
  drag?: boolean;
  /** Molette : désactivée par défaut pour ne pas capturer le défilement de page. */
  wheel?: boolean;
  keyboard?: boolean;
  /** Élévation au survol (0 à 1). */
  hoverLift?: number;
  /** Intensité de la parallaxe au pointeur (0 = aucune). */
  parallax?: number;
  selectOn?: 'click' | 'hover';
  /** `true` : un clic sur la pièce active déclenche `onSelect` / le lien ; `'any'` : un seul clic sur toute pièce. */
  activateOnClick?: boolean | 'any';
}

export interface CoinBackdrop {
  ambient?: boolean;
  vignette?: boolean;
  grain?: boolean;
  edgeFade?: 'x' | 'bottom' | 'both' | 'none';
}

/** Tout ce qu'un préréglage peut fixer. Une prop explicite l'emporte toujours. */
export interface CoinRackConfig {
  layout?: CoinLayoutName | CoinLayout;
  layoutOptions?: CoinLayoutOptions;
  base?: CoinBaseName | CoinBaseBuilder;
  shape?: CoinShape;
  finish?: CoinFinishName | CoinMaterial;
  faceFinish?: CoinFaceFinishName | CoinFaceMaterial;
  effects?: CoinEffectsName | CoinEffects;
  idle?: CoinIdleName | CoinIdle | Array<CoinIdleName | CoinIdle>;
  /** Applique l'animation d'attente à la pièce active seule ou à toutes. */
  idleTarget?: 'active' | 'all';
  entrance?: CoinEntranceName | CoinEntrance;
  entranceDuration?: number;
  entranceStagger?: number;
  flourish?: CoinFlourishName | CoinFlourish;
  motion?: CoinMotionName | CoinMotion;
  palette?: CoinPaletteName | CoinPalette;
  lighting?: CoinLighting;
  backdrop?: CoinBackdrop;
}

export interface CoinRackState<TData = unknown> {
  index: number;
  item: CoinItem<TData>;
  count: number;
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
}

export interface CoinRackHandle {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  /** Déclenche l'élément actif, comme un clic. */
  activate: () => void;
  getIndex: () => number;
}

export interface CoinRackLinkProps {
  href?: string;
  target?: string;
  rel?: string;
  className?: string;
  onClick: (event: React.MouseEvent) => void;
  onFocus: () => void;
  'aria-current'?: 'true';
  'aria-disabled'?: true;
  children: React.ReactNode;
}

export type CoinRackSlot =
  'root' | 'stage' | 'header' | 'title' | 'description' | 'label' | 'controls' | 'arrow' | 'dot' | 'footer';

export interface CoinRackSelectorProps<TData = unknown>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title' | 'onSelect'>, CoinRackConfig {
  items: CoinItem<TData>[];
  /** Préréglage (nom ou configuration complète). */
  variant?: CoinVariantName | CoinRackConfig;

  /* — état — */
  activeIndex?: number;
  defaultIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  onActiveChange?: (item: CoinItem<TData>, index: number) => void;
  onSelect?: (item: CoinItem<TData>, index: number) => void;
  loop?: boolean;
  autoPlay?: boolean | CoinAutoPlay;
  interaction?: CoinInteraction;
  reducedMotion?: 'auto' | 'always' | 'never';

  /* — contenu — */
  title?: React.ReactNode;
  description?: React.ReactNode;
  header?: React.ReactNode | ((state: CoinRackState<TData>) => React.ReactNode);
  footer?: React.ReactNode | ((state: CoinRackState<TData>) => React.ReactNode);
  label?: 'pill' | 'text' | 'card' | 'none';
  renderLabel?: (state: CoinRackState<TData>) => React.ReactNode;
  controls?: 'none' | 'arrows' | 'dots' | 'both';
  renderControls?: (state: CoinRackState<TData>) => React.ReactNode;
  /** Routage SPA : rendez le lien avec votre propre composant. */
  renderLink?: (props: CoinRackLinkProps, item: CoinItem<TData>) => React.ReactElement;
  contentPosition?: 'top' | 'bottom' | 'left' | 'right';
  /** Textes d'accessibilité. */
  labels?: { list?: string; previous?: string; next?: string; goTo?: string };
  emptyState?: React.ReactNode;

  /* — apparence — */
  height?: number | string;
  headingFont?: string;
  classNames?: Partial<Record<CoinRackSlot, string>>;
  zoom?: number;
  camera?: Partial<CoinCamera>;
  backFace?: 'color' | 'face';
  /** Affiche le libellé de chaque élément sous sa pièce (tailles en unités de scène). */
  itemLabels?: boolean | { width?: number; offset?: number };
  /** Dessin libre de la face (canvas 2D carré), après le fond. */
  renderFace?: (context: CanvasRenderingContext2D, size: number, item: CoinItem<TData>) => void;
  pixelRatio?: number;
  /** À incrémenter pour forcer la reconstruction de la scène. */
  revision?: number | string;
}

/* ═════════════════════════════════ 2. UTILITAIRES ═══════════════════════════════ */

const RADIUS = 0.95;
const RIM_INNER = 0.715;
const HALF_THICKNESS = 0.19;
const RACK_PITCH = 1.2;

const mod = (n: number, m: number) => ((n % m) + m) % m;
const wrapCentered = (value: number, m: number) => mod(value + m / 2, m) - m / 2;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Lit un préréglage par nom, ou retourne l'implémentation fournie. */
function pick<T>(registry: Record<string, T>, value: unknown, fallback: string): T {
  if (value === undefined || value === null) return registry[fallback];
  if (typeof value === 'string') return registry[value] ?? registry[fallback];
  return value as T;
}

/** Sérialisation stable (fonctions comprises) pour décider d'une reconstruction. */
const signatureOf = (value: unknown) =>
  JSON.stringify(value, (_key, entry) => (typeof entry === 'function' ? String(entry) : entry));

/* ════════════════════════════════ 3. DISPOSITIONS ═══════════════════════════════ */

const front =
  (direction: CoinVec3, target: CoinVec3, fitWidth: number, fitHeight: number): CoinLayout['camera'] =>
  () => ({ direction, target, fitWidth, fitHeight });

const ringOf = (total: number, options: CoinLayoutOptions) => {
  const segments = Math.min(total, options.segments ?? 16);
  const radius = options.radius ?? Math.max(3.4, (segments * 2.2 * (options.spacing ?? 1)) / (Math.PI * 2));
  return { segments, radius };
};

export const coinRackLayouts = {
  /** Râtelier : pièces rangées de biais dans des fentes, l'active se lève face caméra. */
  rack: {
    minInstances: 30,
    restHeight: (o) => RADIUS - (o.sink ?? 0.36),
    pose: ({ offset, lift, options: o }) => ({
      position: [
        offset * RACK_PITCH * (o.spacing ?? 1),
        RADIUS - (o.sink ?? 0.36) + (o.lift ?? 1.32) * lift,
        (o.forward ?? 0.8) * lift,
      ],
      rotation: [0, mix(rad(o.restAngle ?? 58), rad(o.activeAngle ?? 13), lift), 0],
      scale: 1 + ((o.activeScale ?? 1.09) - 1) * lift,
    }),
    camera: front([1.3, 1.25, 18.5], [0.2, 1.35, 0], 6.4, 4.6),
  },

  /** Rangée plate. */
  row: {
    minInstances: 12,
    pose: ({ offset, lift, options: o }) => ({
      position: [offset * 2.3 * (o.spacing ?? 1), RADIUS + (o.lift ?? 0.3) * lift, (o.forward ?? 0.9) * lift],
      rotation: [0, mix(rad(o.restAngle ?? 18), rad(o.activeAngle ?? 0), lift), 0],
      scale: 1 + ((o.activeScale ?? 1.28) - 1) * lift,
      visible: Math.abs(offset) <= (o.visibleRange ?? 5),
    }),
    camera: front([0, 1.6, 18], [0, 1.2, 0], 7.5, 3.4),
  },

  /** Cover Flow : l'active de face, les autres pivotées vers le centre. */
  coverflow: {
    minInstances: 13,
    pose: ({ offset, lift, options: o }) => {
      const near = clamp(offset, -1, 1);
      const spacing = o.spacing ?? 1;
      return {
        position: [
          (near * 2.1 + (offset - near) * 0.72) * spacing,
          RADIUS + (o.lift ?? 0.15) * lift,
          (1 - Math.abs(near)) * (o.forward ?? 1.5),
        ],
        rotation: [0, -near * rad(o.restAngle ?? 64) + rad(o.activeAngle ?? 0) * lift, 0],
        scale: 1 + ((o.activeScale ?? 1.18) - 1) * (1 - Math.abs(near)),
        visible: Math.abs(offset) <= (o.visibleRange ?? 5.5),
      };
    },
    camera: front([0, 1.2, 16], [0, 1.1, 0], 8.8, 3.2),
  },

  /** Anneau 3D : au-delà de 16 pièces, seule la moitié la plus proche de l'active tourne sur l'anneau. */
  carousel: {
    minInstances: 8,
    pose: ({ offset, total, lift, options: o }) => {
      const { segments, radius } = ringOf(total, o);
      const angle = (offset * Math.PI * 2) / segments;
      return {
        position: [Math.sin(angle) * radius, RADIUS + (o.lift ?? 0.7) * lift, (Math.cos(angle) - 1) * radius],
        rotation: [0, angle + rad(o.activeAngle ?? 0) * lift, 0],
        scale: 1 + ((o.activeScale ?? 1.18) - 1) * lift,
        visible: offset > -segments / 2 && offset <= segments / 2,
        baseYaw: angle,
      };
    },
    camera: ({ total, options: o }) => {
      const { radius } = ringOf(total, o);
      return {
        direction: [0, 5.5, 17],
        target: [0, 1.1, -radius * 0.4],
        fitWidth: Math.min(radius * 2 + 2, 10),
        fitHeight: 5,
      };
    },
  },

  /** Éventail en arc de cercle. */
  arc: {
    minInstances: 14,
    pose: ({ offset, lift, options: o }) => {
      const radius = o.radius ?? 9;
      const angle = offset * 0.23 * (o.spacing ?? 1);
      return {
        position: [
          Math.sin(angle) * radius,
          RADIUS + 1.2 + (Math.cos(angle) - 1) * radius + (o.lift ?? 0.35) * lift,
          (o.forward ?? 1) * lift - Math.min(Math.abs(offset), 5) * 0.02,
        ],
        rotation: [0, 0, -angle * (1 - clamp(lift, 0, 1))],
        scale: 1 + ((o.activeScale ?? 1.3) - 1) * lift,
        visible: Math.abs(offset) <= (o.visibleRange ?? 4),
      };
    },
    camera: front([0, 0.8, 18], [0, 1.2, 0], 10, 4.6),
  },

  /** Pile en profondeur : les pièces passées glissent sur le côté. */
  deck: {
    minInstances: 10,
    pose: ({ offset, lift, options: o }) => {
      const spacing = o.spacing ?? 1;
      const passed = Math.min(offset, 0);
      const ahead = Math.max(offset, 0);
      return {
        position: [
          (ahead * 0.42 + passed * 3.1) * spacing,
          RADIUS + ahead * 0.36 * spacing + (o.lift ?? 0) * lift,
          -ahead * 0.9 * spacing + (o.forward ?? 0.6) * lift,
        ],
        rotation: [0, mix(rad(o.restAngle ?? -14), rad(o.activeAngle ?? 0), lift), -passed * 0.3],
        scale: 1 + ((o.activeScale ?? 1.12) - 1) * lift,
        visible: offset > -1.6 && offset <= (o.visibleRange ?? 6),
      };
    },
    camera: front([1, 2.5, 16], [0.7, 1.9, -1.5], 7.4, 5.8),
  },

  /** Grande roue verticale (glissement vertical). */
  wheel: {
    minInstances: 12,
    dragAxis: 'y',
    pose: ({ offset, lift, options: o }) => {
      const radius = o.radius ?? 3.8;
      const angle = offset * 0.56 * (o.spacing ?? 1);
      return {
        position: [0, 2.4 - Math.sin(angle) * radius, (Math.cos(angle) - 1) * radius + (o.forward ?? 0.9) * lift],
        rotation: [angle * (1 - clamp(lift, 0, 1)), 0, 0],
        scale: 1 + ((o.activeScale ?? 1.22) - 1) * lift,
        visible: Math.abs(angle) < 1.2,
      };
    },
    camera: front([2.5, 0.5, 17], [0, 2.4, -0.5], 3.6, 7.2),
  },

  /** Spirale ascendante. */
  helix: {
    minInstances: 16,
    pose: ({ offset, lift, options: o }) => {
      const radius = o.radius ?? 3.3;
      const angle = offset * 0.75;
      return {
        position: [
          Math.sin(angle) * radius,
          2.2 + offset * 0.44 * (o.spacing ?? 1) + (o.lift ?? 0.15) * lift,
          (Math.cos(angle) - 1) * radius + (o.forward ?? 0.8) * lift,
        ],
        rotation: [0, angle * (1 - clamp(lift, 0, 1)), 0],
        scale: 1 + ((o.activeScale ?? 1.22) - 1) * lift,
        visible: Math.abs(offset) <= (o.visibleRange ?? 5),
        baseYaw: angle,
      };
    },
    camera: front([0, 2, 19], [0, 2.2, -1.5], 8, 7.4),
  },

  /** Vague animée. */
  wave: {
    minInstances: 14,
    pose: ({ offset, lift, time, options: o }) => ({
      position: [
        offset * 2.15 * (o.spacing ?? 1),
        RADIUS + 0.55 + Math.sin(offset * 0.9 - time * 1.6) * 0.45 * (1 - lift) + (o.lift ?? 0.6) * lift,
        (o.forward ?? 0.9) * lift,
      ],
      rotation: [0, mix(rad(o.restAngle ?? 24), rad(o.activeAngle ?? 0), lift), 0],
      scale: 1 + ((o.activeScale ?? 1.22) - 1) * lift,
      visible: Math.abs(offset) <= (o.visibleRange ?? 5),
    }),
    camera: front([0, 1.6, 18], [0, 1.8, 0], 8, 4.4),
  },

  /** Grille statique : toutes les options visibles d'un coup. */
  grid: {
    loop: false,
    pose: ({ index, count, lift, options: o }) => {
      const columns = o.columns ?? Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / columns);
      const step = 2.35 * (o.spacing ?? 1);
      // La dernière ligne, si elle est incomplète, reste centrée.
      const inRow = Math.min(columns, count - Math.floor(index / columns) * columns);
      return {
        position: [
          ((index % columns) - (inRow - 1) / 2) * step,
          RADIUS + (rows - 1 - Math.floor(index / columns)) * step + (o.lift ?? 0) * lift,
          (o.forward ?? 1) * lift,
        ],
        rotation: [0, mix(rad(o.restAngle ?? 16), rad(o.activeAngle ?? 0), lift), 0],
        scale: 1 + ((o.activeScale ?? 1.14) - 1) * lift,
      };
    },
    camera: ({ count, options: o }) => {
      const columns = o.columns ?? Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / columns);
      const step = 2.35 * (o.spacing ?? 1);
      return {
        direction: [0, 1, 18],
        target: [0, RADIUS + ((rows - 1) * step) / 2, 0],
        fitWidth: columns * step + 0.4,
        fitHeight: rows * step + 0.4,
      };
    },
  },

  /** Podium : l'active au sommet, les voisines en escalier. */
  podium: {
    minInstances: 9,
    pose: ({ offset, lift, options: o }) => {
      const distance = Math.abs(offset);
      return {
        position: [
          offset * 2.05 * (o.spacing ?? 1),
          RADIUS + Math.max(0, 2 - distance) * 0.62 + (o.lift ?? 0.3) * lift,
          -Math.min(distance, 3) * 0.35 + (o.forward ?? 0.4) * lift,
        ],
        rotation: [0, -clamp(offset, -1, 1) * rad(o.restAngle ?? 22), 0],
        scale: 1 - Math.min(distance, 3) * 0.08 + ((o.activeScale ?? 1.12) - 1) * lift,
        visible: distance <= (o.visibleRange ?? 3.4),
      };
    },
    camera: front([0, 3, 18], [0, 1.9, 0], 9, 4.8),
  },
} satisfies Record<string, CoinLayout>;

export type CoinLayoutName = keyof typeof coinRackLayouts;

/* ═════════════════════════════════ 4. ANIMATIONS ════════════════════════════════ */

export const coinRackMotions = {
  default: { slide: [62, 15.5], lift: [95, 13] },
  smooth: { slide: [45, 14], lift: [60, 16] },
  bouncy: { slide: [90, 11], lift: [130, 9] },
  snappy: { slide: [190, 27], lift: [220, 26] },
  slow: { slide: [16, 8], lift: [22, 9] },
  instant: { slide: [0, 0], lift: [0, 0] },
} satisfies Record<string, CoinMotion>;
export type CoinMotionName = keyof typeof coinRackMotions;

export const coinRackIdles = {
  none: () => ({}),
  float: ({ time }) => ({
    y: Math.sin(time * 1.4) * 0.04,
    rotX: Math.sin(time * 1.1 + 1) * 0.02,
    rotY: Math.sin(time * 0.9) * 0.06,
  }),
  sway: ({ time, index }) => ({ rotZ: Math.sin(time * 1.5 + index) * 0.09 }),
  spin: () => ({ spin: 1.6 }),
  pulse: ({ time }) => ({ scale: 1 + Math.sin(time * 2.4) * 0.04 }),
  tilt: ({ time }) => ({ rotX: Math.sin(time * 1.3) * 0.18, rotY: Math.cos(time * 1.3) * 0.22 }),
} satisfies Record<string, CoinIdle>;
export type CoinIdleName = keyof typeof coinRackIdles;

export const coinRackEntrances = {
  none: () => ({}),
  rise: (p) => ({ y: -(1 - easeOut(p)) * 3.5, scale: easeOut(p) }),
  drop: (p) => ({ y: (1 - easeOut(p)) * 6, scale: p > 0 ? 1 : 0 }),
  zoom: (p) => ({ scale: easeOut(p) }),
  spin: (p) => ({ rotY: (1 - easeOut(p)) * Math.PI * 2, scale: easeOut(p) }),
  gather: (p) => ({ gather: easeOut(p), scale: 0.4 + 0.6 * easeOut(p) }),
} satisfies Record<string, CoinEntrance>;
export type CoinEntranceName = keyof typeof coinRackEntrances;

export const coinRackFlourishes = {
  none: () => ({}),
  flip: (p) => ({ rotY: easeOut(p) * Math.PI * 2 }),
  roll: (p) => ({ rotZ: -easeOut(p) * Math.PI * 2 }),
  hop: (p) => ({ y: Math.sin(p * Math.PI) * 0.55 }),
  pulse: (p) => ({ scale: 1 + Math.sin(p * Math.PI) * 0.18 }),
} satisfies Record<string, CoinFlourish>;
export type CoinFlourishName = keyof typeof coinRackFlourishes;

/* ═══════════════════════════════ 5. MATIÈRES, FORMES ════════════════════════════ */

export const coinRackFinishes = {
  chrome: { color: '#f2f3f5', metalness: 1, roughness: 0.07, envMapIntensity: 1.15 },
  gold: { color: '#e9b949', metalness: 1, roughness: 0.17 },
  copper: { color: '#c97d50', metalness: 1, roughness: 0.22 },
  graphite: { color: '#3b3e45', metalness: 1, roughness: 0.3 },
  matte: { color: '#d9dade', metalness: 0, roughness: 0.75, envMapIntensity: 0.6 },
  glass: { color: '#ffffff', metalness: 0, roughness: 0.04, transmission: 0.92, clearcoat: 1 },
  neon: { color: '#111216', metalness: 0.4, roughness: 0.3, emissive: 'glow', emissiveIntensity: 1.1 },
} satisfies Record<string, CoinMaterial>;
export type CoinFinishName = keyof typeof coinRackFinishes;

export const coinRackFaceFinishes = {
  enamel: {
    metalness: 0.25,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
    emissiveIntensity: 0.14,
    sheen: 1,
    rings: true,
  },
  matte: { metalness: 0, roughness: 0.85, emissiveIntensity: 0.2, sheen: 0.35, rings: true },
  metallic: { metalness: 0.8, roughness: 0.24, emissiveIntensity: 0.12, sheen: 1, rings: true },
  flat: { unlit: true, sheen: 0, rings: false },
  holographic: { metalness: 0.6, roughness: 0.2, clearcoat: 1, iridescence: 1, emissiveIntensity: 0.1, sheen: 0.8 },
} satisfies Record<string, CoinFaceMaterial>;
export type CoinFaceFinishName = keyof typeof coinRackFaceFinishes;

/** Contour normalisé (rayon 1) d'une forme. */
export function coinShapeOutline(shape: CoinShape): Array<[number, number]> {
  if (Array.isArray(shape)) return shape;
  const sample = (n: number, at: (angle: number) => [number, number]) =>
    Array.from({ length: n }, (_, i) => at((i / n) * Math.PI * 2));
  if (shape === 'disc') return sample(96, (a) => [Math.cos(a), Math.sin(a)]);
  if (shape === 'squircle')
    return sample(96, (a) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      return [0.92 * Math.sign(c) * Math.abs(c) ** 0.5, 0.92 * Math.sign(s) * Math.abs(s) ** 0.5];
    });
  const sides = shape === 'hexagon' ? 6 : shape === 'octagon' ? 8 : 4;
  const turn = shape === 'octagon' ? Math.PI / 8 : Math.PI / 2;
  const radius = shape === 'diamond' ? 1.12 : 1.04;
  return sample(sides, (a) => [Math.cos(a + turn) * radius, Math.sin(a + turn) * radius]);
}

export const coinRackPalettes = {
  /** Suit le thème de l'application (clair/sombre). */
  theme: {
    background: 'var(--background, #ffffff)',
    foreground: 'var(--foreground, #111111)',
    glow: 'var(--primary, #4f6bff)',
    base: 'var(--muted-foreground, #8f9399)',
    item: 'var(--primary, #4f6bff)',
  },
  midnight: { background: '#050505', foreground: '#ffffff', glow: '#ffffff', base: '#8f9399', item: '#5b6270' },
  daylight: { background: '#f5f6f8', foreground: '#14161a', glow: '#3d6bff', base: '#c9ccd3', item: '#3d6bff' },
} satisfies Record<string, CoinPalette>;
export type CoinPaletteName = keyof typeof coinRackPalettes;

/* ═══════════════════════════════════ 6. EFFETS ══════════════════════════════════ */

export const coinRackEffects = {
  neon: { halo: 1, beam: 1, bloom: 1, underlight: 1, shadows: true },
  soft: { halo: 0.7, underlight: 0.5, shadows: true },
  spotlight: { spotlight: 1, halo: 0.8, shadows: true },
  sparkle: { particles: 1, bloom: 0.7, halo: 0.6, shadows: true },
  mirror: { reflection: 1, halo: 0.35 },
  none: {},
} satisfies Record<string, CoinEffects>;
export type CoinEffectsName = keyof typeof coinRackEffects;

/* ═════════════════════════════════ 7. VARIANTES ═════════════════════════════════ */

const BASE_CONFIG: CoinRackConfig = {
  layout: 'rack',
  base: 'none',
  shape: 'disc',
  finish: 'chrome',
  faceFinish: 'enamel',
  effects: 'soft',
  idle: 'float',
  idleTarget: 'active',
  entrance: 'rise',
  entranceDuration: 900,
  entranceStagger: 40,
  flourish: 'none',
  motion: 'default',
  palette: 'theme',
  backdrop: { ambient: true, vignette: true, grain: false, edgeFade: 'x' },
};

export const coinRackVariants = {
  rack: {
    layout: 'rack',
    base: 'block',
    effects: 'neon',
    backdrop: { ambient: true, vignette: true, grain: true, edgeFade: 'both' },
  },
  showcase: { layout: 'coverflow', effects: 'mirror', entrance: 'gather' },
  orbit: { layout: 'carousel', base: 'ring', effects: 'soft', entrance: 'spin' },
  deck: { layout: 'deck', effects: 'soft', entrance: 'drop', flourish: 'flip' },
  fan: { layout: 'arc', effects: 'sparkle', entrance: 'gather', flourish: 'roll' },
  wheel: { layout: 'wheel', effects: 'soft', entrance: 'zoom', backdrop: { edgeFade: 'none', ambient: true } },
  spiral: { layout: 'helix', effects: 'sparkle', finish: 'gold', entrance: 'gather' },
  tide: { layout: 'wave', effects: 'soft', shape: 'squircle', motion: 'smooth' },
  gallery: {
    layout: 'grid',
    effects: 'soft',
    shape: 'squircle',
    idle: 'tilt',
    entrance: 'zoom',
    flourish: 'pulse',
    backdrop: { edgeFade: 'none' },
  },
  podium: { layout: 'podium', base: 'pedestal', effects: 'spotlight', flourish: 'hop', motion: 'bouncy' },
  minimal: {
    layout: 'row',
    effects: 'none',
    faceFinish: 'flat',
    finish: 'matte',
    idle: 'none',
    entrance: 'none',
    backdrop: { ambient: false, vignette: false, edgeFade: 'x' },
  },
} satisfies Record<string, CoinRackConfig>;
export type CoinVariantName = keyof typeof coinRackVariants;

/** Fusionne : défauts ← variante ← props explicites. */
export function resolveCoinRackConfig(
  variant: CoinVariantName | CoinRackConfig | undefined,
  overrides: CoinRackConfig = {},
): CoinRackConfig {
  const preset: CoinRackConfig = pick<CoinRackConfig>(coinRackVariants, variant, 'rack');
  const defined = Object.fromEntries(Object.entries(overrides).filter(([, value]) => value !== undefined));
  return {
    ...BASE_CONFIG,
    ...preset,
    ...defined,
    layoutOptions: { ...preset.layoutOptions, ...overrides.layoutOptions },
    lighting: { ...preset.lighting, ...overrides.lighting },
    backdrop: { ...BASE_CONFIG.backdrop, ...preset.backdrop, ...overrides.backdrop },
  };
}

/* ═════════════════════════════ 8. COULEURS, TEXTURES ════════════════════════════ */

/** Résout toute couleur CSS (var(), oklch…) en `rgb()` lisible par three et le canvas. */
function createColorResolver(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const probe = document.createElement('span');
  probe.style.display = 'none';
  return (value: string): string => {
    probe.style.color = '';
    probe.style.color = value;
    host.appendChild(probe);
    const computed = getComputedStyle(probe).color || value;
    probe.remove();
    if (!context) return computed;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = '#808080';
    context.fillStyle = computed;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
    return `rgb(${r}, ${g}, ${b})`;
  };
}

const luminance = (rgb: string) => {
  const [r = 0, g = 0, b = 0] = (rgb.match(/\d+/g) ?? []).map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

function iconSource(icon: string, color: string) {
  const trimmed = icon.trim();
  if (!trimmed.startsWith('<svg')) return trimmed;
  let svg = trimmed.replace(/currentColor/g, color);
  const open = svg.slice(0, svg.indexOf('>'));
  if (!/xmlns=/.test(open)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/\swidth=/.test(open)) svg = svg.replace('<svg', '<svg width="256" height="256"');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Élément tel que dessiné : l'icône est déjà sérialisée en texte. */
type SceneItem = Omit<CoinItem, 'icon'> & { icon?: string };

function makeFaceTexture(
  THREE: ThreeModule,
  item: SceneItem,
  options: {
    color: string;
    iconColor: string;
    font: string;
    face: CoinFaceMaterial;
    anisotropy: number;
    renderFace?: CoinRackSelectorProps['renderFace'];
  },
) {
  const size = 512;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = options.anisotropy;

  const paint = (image?: HTMLImageElement, broken = false) => {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = options.color;
    ctx.fillRect(0, 0, size, size);
    if (image && item.image) {
      const scale = Math.max(size / image.width, size / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    }
    const sheen = options.face.sheen ?? 0;
    if (sheen > 0) {
      const gradient = ctx.createRadialGradient(size * 0.36, size * 0.28, size * 0.04, half, half, size * 0.74);
      gradient.addColorStop(0, `rgba(255,255,255,${0.2 * sheen})`);
      gradient.addColorStop(0.55, 'rgba(255,255,255,0)');
      gradient.addColorStop(1, `rgba(0,0,0,${0.3 * sheen})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    if (options.face.rings) {
      for (const [radius, width, stroke] of [
        [0.435, 5, 'rgba(0,0,0,0.16)'],
        [0.425, 2, 'rgba(255,255,255,0.22)'],
      ] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.beginPath();
        ctx.arc(half, half, size * radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (image && !item.image) {
      const box = size * 0.5;
      const scale = Math.min(box / image.width, box / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
    } else if (broken || (!item.image && !item.icon)) {
      // Sans visuel (ou visuel inaccessible) : monogramme fourni, sinon initiale du libellé.
      const monogram =
        item.text ??
        String(item.label ?? '')
          .trim()
          .charAt(0)
          .toUpperCase();
      ctx.fillStyle = options.iconColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let fontSize = size * 0.36;
      ctx.font = `600 ${fontSize}px ${options.font}`;
      const measured = ctx.measureText(monogram).width;
      if (measured > size * 0.66) fontSize *= (size * 0.66) / measured;
      ctx.font = `600 ${fontSize}px ${options.font}`;
      ctx.fillText(monogram, half, half);
    }
    options.renderFace?.(ctx, size, item);
    texture.needsUpdate = true;
  };

  paint();
  const source = item.image ?? (item.icon ? iconSource(item.icon, options.iconColor) : undefined);
  if (source) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => paint(image);
    image.onerror = () => paint(undefined, true);
    image.src = source;
  }
  return texture;
}

/** Libellé d'une pièce, rendu sur une bande transparente. */
function makeLabelTexture(THREE: ThreeModule, label: string, color: string, font: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `500 48px ${font}`;
  let length = label.length;
  const cut = () => (length < label.length ? `${label.slice(0, length)}…` : label);
  while (length > 1 && ctx.measureText(cut()).width > 500) length -= 1;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cut(), 256, 48);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Textures de lumière (blanc + alpha) : la couleur vient du matériau. */
function makeGlowTexture(THREE: ThreeModule, kind: 'halo' | 'shaft') {
  const width = kind === 'halo' ? 256 : 128;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const white = (alpha: number) => `rgba(255,255,255,${alpha})`;
  if (kind === 'halo') {
    const g = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width / 2);
    [1, 0.55, 0.13, 0].forEach((alpha, i) => g.addColorStop([0, 0.22, 0.55, 1][i], white(alpha)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else {
    const column = (alpha: number) => {
      const v = ctx.createLinearGradient(0, height, 0, 0);
      v.addColorStop(0, white(alpha));
      v.addColorStop(0.16, white(alpha * 0.5));
      v.addColorStop(0.5, white(alpha * 0.13));
      v.addColorStop(1, white(0));
      return v;
    };
    ctx.fillStyle = column(0.8);
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 16; i++) {
      const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const r2 = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1;
      ctx.fillStyle = column(0.1 + r2 * 0.25);
      ctx.fillRect(Math.floor(r * width), 0, 1 + Math.floor(r2 * 4), height);
    }
    // bords latéraux fondus
    ctx.globalCompositeOperation = 'destination-in';
    const h = ctx.createLinearGradient(0, 0, width, 0);
    [0, 1, 1, 0].forEach((alpha, i) => h.addColorStop([0, 0.3, 0.7, 1][i], white(alpha)));
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, width, height);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ═══════════════════════════════ 9. CONSTRUCTEURS 3D ════════════════════════════ */

/** Éclairage de studio procédural (aucun fichier HDR externe). */
function makeEnvironment(
  THREE: ThreeModule,
  renderer: Three.WebGLRenderer,
  lighting: CoinLighting,
  resolve: (color: string) => string,
) {
  const generator = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x17181b);
  const disposables: Array<{ dispose: () => void }> = [];
  const panel = (w: number, h: number, intensity: number, position: CoinVec3, color = '#ffffff') => {
    const geometry = new THREE.PlaneGeometry(w, h);
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(resolve(color)).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    disposables.push(geometry, material);
  };
  panel(24, 14, 6.5, [0, 14, 2]); // boîte à lumière zénithale
  panel(3, 16, 11, [-14, 3, 6], lighting.left ?? '#fff3e6');
  panel(3, 16, 8, [14, 4, 5], lighting.right ?? '#e6f0ff');
  panel(9, 7, 1.3, [-9, 6, 16]);
  panel(8, 6, 4.2, [8, 9, 16]);
  panel(1.1, 12, 8, [-1.5, 5, 17]); // filet de reflet sur les tranches
  panel(26, 8, 2.4, [0, 7, -15]);
  panel(40, 40, 0.45, [0, -10, 0]);
  const target = generator.fromScene(scene, 0.035);
  disposables.forEach((resource) => resource.dispose());
  generator.dispose();
  return target;
}

/** Tranche + face + volume de clic d'une forme. */
function makeCoinGeometries(THREE: ThreeModule, shape: CoinShape) {
  const outline = coinShapeOutline(shape);
  const points = (radius: number) => outline.map(([x, y]) => new THREE.Vector2(x * radius, y * radius));

  let rim: Three.BufferGeometry;
  let face: Three.BufferGeometry;
  if (shape === 'disc') {
    // Profil rectangle arrondi, révolutionné autour de l'axe de la pièce.
    const center = (RADIUS + RIM_INNER) / 2;
    const half = (RADIUS - RIM_INNER) / 2;
    const profile = Array.from({ length: 57 }, (_, i) => {
      const angle = -(i / 56) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return new THREE.Vector2(
        center + half * Math.sign(c) * Math.abs(c) ** (2 / 2.1),
        HALF_THICKNESS * Math.sign(s) * Math.abs(s) ** (2 / 2.1),
      );
    });
    rim = new THREE.LatheGeometry(profile, 144);
    rim.rotateX(Math.PI / 2);
    face = new THREE.CircleGeometry(RIM_INNER + 0.03, 96);
  } else {
    const bevel = 0.07;
    const contour = new THREE.Shape(points(RADIUS - bevel));
    contour.holes.push(new THREE.Path(points(RIM_INNER + bevel)));
    const depth = (HALF_THICKNESS - bevel) * 2;
    rim = new THREE.ExtrudeGeometry(contour, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 6,
      curveSegments: 4,
    });
    rim.translate(0, 0, -depth / 2);
    const extent = RIM_INNER * 1.12;
    face = new THREE.ShapeGeometry(new THREE.Shape(points(RIM_INNER + 0.04)));
    const position = face.attributes.position;
    const uv = face.attributes.uv;
    for (let i = 0; i < position.count; i++) {
      uv.setXY(i, position.getX(i) / (extent * 2) + 0.5, position.getY(i) / (extent * 2) + 0.5);
    }
  }
  const hit = new THREE.CylinderGeometry(RADIUS, RADIUS, HALF_THICKNESS * 2, 20);
  hit.rotateX(Math.PI / 2);
  return { rim, face, hit };
}

/** Bloc à arêtes adoucies, sommet à y = 0. */
function makeBlockGeometry(THREE: ThreeModule, pitch: number) {
  const bevel = 0.035;
  const width = pitch - 0.035 - bevel * 2;
  const depth = 1.85 - bevel * 2;
  const x = -width / 2;
  const y = -depth / 2;
  const shape = new THREE.Shape([
    new THREE.Vector2(x, y),
    new THREE.Vector2(x + width, y),
    new THREE.Vector2(x + width, y + depth),
    new THREE.Vector2(x, y + depth),
  ]);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 9,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
  });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -bevel, 0);
  return geometry;
}

/** Socles intégrés. Les géométries partagées sont mémorisées par scène. */
function createBaseFactory(THREE: ThreeModule): Record<CoinBaseName, CoinBaseBuilder> {
  const shared = new Map<string, unknown>();
  const once = <T,>(key: string, create: () => T): T => {
    if (!shared.has(key)) shared.set(key, create());
    return shared.get(key) as T;
  };
  const metal = ({ color, track }: CoinBaseContext) =>
    once('metal', () =>
      track(new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.42, envMapIntensity: 0.8 })),
    );
  const cylinder = (context: CoinBaseContext, radius: number, height: number) => {
    const geometry = once(`cylinder:${radius}:${height}`, () => {
      const g = context.track(new THREE.CylinderGeometry(radius, radius, height, 64));
      g.translate(0, -height / 2, 0);
      return g;
    });
    const mesh = new THREE.Mesh(geometry, metal(context));
    mesh.receiveShadow = true;
    return { object: mesh };
  };

  return {
    none: () => ({ object: new THREE.Group() }),
    pedestal: (context) => cylinder(context, 0.82, 7),
    platform: (context) => cylinder(context, 1.08, 0.18),
    ring: (context) => {
      const geometry = once('ring', () => {
        const g = context.track(new THREE.TorusGeometry(0.88, 0.035, 12, 96));
        g.rotateX(Math.PI / 2);
        return g;
      });
      const material = context.track(
        new THREE.MeshBasicMaterial({ color: context.glow, transparent: true, toneMapped: false }),
      );
      return {
        object: new THREE.Mesh(geometry, material),
        update: ({ active }) => {
          material.opacity = 0.2 + 0.8 * active;
        },
      };
    },
    block: (context) => {
      const geometry = once('block', () => context.track(makeBlockGeometry(THREE, context.pitch)));
      const slotGeometry = once('slot', () => {
        const chord = 2 * Math.sqrt(RADIUS ** 2 - (RADIUS - 0.36) ** 2);
        const g = context.track(new THREE.PlaneGeometry(Math.min(chord, 1.3), HALF_THICKNESS * 2 + 0.03));
        g.rotateX(-Math.PI / 2);
        return g;
      });
      const block = new THREE.Mesh(geometry, metal(context));
      block.receiveShadow = true;
      const slot = new THREE.Mesh(
        slotGeometry,
        context.track(
          new THREE.MeshBasicMaterial({
            color: context.glow,
            toneMapped: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
        ),
      );
      slot.position.y = 0.002;
      const group = new THREE.Group();
      group.add(block, slot);
      return {
        object: group,
        update: ({ restYaw, baseYaw }) => {
          slot.rotation.y = restYaw - baseYaw;
        },
      };
    },
  };
}

/* ══════════════════════════════ 10. MOTEUR DE SCÈNE ═════════════════════════════ */

interface SceneSettings {
  items: SceneItem[];
  config: CoinRackConfig;
  interaction: Required<CoinInteraction>;
  loop: boolean;
  zoom: number;
  camera?: Partial<CoinCamera>;
  backFace: 'color' | 'face';
  renderFace?: CoinRackSelectorProps['renderFace'];
  itemLabels?: CoinRackSelectorProps['itemLabels'];
  pixelRatio?: number;
  reduced: boolean;
  font: string;
}

interface SceneHost {
  mount: HTMLDivElement;
  root: HTMLDivElement;
  /** Réglages vivants : relus à chaque image, sans reconstruire la scène. */
  settings: () => SceneSettings;
  store: { target: number; pos: number };
  insets: () => { top: number; bottom: number };
  /** Blocs de texte dont la taille influe sur le cadrage. */
  overlays: Element[];
  select: (target: number) => void;
  activate: (index: number) => void;
  setBusy: (state: { hovering?: boolean; dragging?: boolean }) => void;
}

/** Nombre d'exemplaires et bouclage effectifs d'une disposition. */
export function coinRackInstances(layout: CoinLayout, count: number, loop: boolean) {
  const loops = loop && layout.loop !== false && count > 1;
  return { loops, total: loops ? count * Math.ceil((layout.minInstances ?? count) / count) : count };
}

function mountCoinRackScene(THREE: ThreeModule, host: SceneHost): () => void {
  const { mount, root, store } = host;
  const initial = host.settings();
  const { items, config } = initial;
  const count = items.length;
  const layout = pick<CoinLayout>(coinRackLayouts, config.layout, 'rack');
  const layoutOptions = config.layoutOptions ?? {};
  const { loops, total } = coinRackInstances(layout, count, initial.loop);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const resources: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(resource: T) => {
    resources.push(resource);
    return resource;
  };

  const resolve = createColorResolver(root);
  const palette = pick<CoinPalette>(coinRackPalettes, config.palette, 'theme');
  const colors = { ...coinRackPalettes.theme, ...palette };
  const foreground = resolve(colors.foreground);
  const lightTheme = luminance(foreground) < 0.5;
  const itemColors = items.map((item) => resolve(item.color ?? colors.item));
  const glowFor = (slot: number) =>
    new THREE.Color(colors.glow === 'item' ? itemColors[slot % count] : resolve(colors.glow));

  const lighting = config.lighting ?? {};
  const effects = pick<CoinEffects>(coinRackEffects, config.effects, 'soft');
  const amount = (key: keyof CoinEffects) => Number(effects[key] ?? 0);

  renderer.setPixelRatio(Math.min(initial.pixelRatio ?? (window.devicePixelRatio || 1), 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = lighting.exposure ?? 1;
  renderer.shadowMap.enabled = Boolean(effects.shadows);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;outline:none';
  mount.appendChild(canvas);

  const scene = new THREE.Scene();
  const environment = track(makeEnvironment(THREE, renderer, lighting, resolve));
  scene.environment = environment.texture;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);

  const key = new THREE.DirectionalLight(resolve(lighting.keyColor ?? '#ffffff'), lighting.key ?? 2.4);
  key.position.set(-3.5, 9, -4.5);
  key.castShadow = Boolean(effects.shadows);
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 9, bottom: -7, near: 1, far: 34 });
  Object.assign(key.shadow, { bias: -0.0005, normalBias: 0.03, radius: 5 });
  scene.add(key, key.target);

  /* — matériaux des pièces — */
  const geometries = makeCoinGeometries(THREE, config.shape ?? 'disc');
  resources.push(geometries.rim, geometries.face, geometries.hit);

  const physical = (material: CoinMaterial, glow: Three.Color) => {
    const { color, emissive, opacity, ...rest } = material;
    return new THREE.MeshPhysicalMaterial({
      ...rest,
      color: resolve(color ?? '#ffffff'),
      ...(emissive ? { emissive: emissive === 'glow' ? glow : new THREE.Color(resolve(emissive)) } : {}),
      ...(opacity !== undefined && opacity < 1 ? { opacity, transparent: true } : {}),
      ...(rest.transmission ? { thickness: 0.4, ior: 1.45 } : {}),
    });
  };
  const rimMaterial = pick<CoinMaterial>(coinRackFinishes, config.finish, 'chrome');
  const rimMaterials = items.map((_, i) => track(physical(rimMaterial, glowFor(i))));

  const face = pick<CoinFaceMaterial>(coinRackFaceFinishes, config.faceFinish, 'enamel');
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures = items.map((item, i) =>
    track(
      makeFaceTexture(THREE, item, {
        color: itemColors[i],
        iconColor: item.iconColor ? resolve(item.iconColor) : luminance(itemColors[i]) > 0.62 ? '#16181d' : '#ffffff',
        font: initial.font,
        face,
        anisotropy,
        renderFace: initial.renderFace,
      }),
    ),
  );
  const faceMaterials = textures.map((map) => {
    if (face.unlit) return track(new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    const { unlit: _unlit, sheen: _sheen, rings: _rings, opacity, ...rest } = face;
    return track(
      new THREE.MeshPhysicalMaterial({
        envMapIntensity: 0.9,
        ...rest,
        map,
        emissive: 0xffffff,
        emissiveMap: map,
        ...(opacity !== undefined && opacity < 1 ? { opacity, transparent: true } : {}),
      }),
    );
  });
  const backMaterials =
    initial.backFace === 'face'
      ? faceMaterials
      : itemColors.map((color) => track(new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3 })));
  const hitMaterial = track(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));

  const labelOptions = typeof initial.itemLabels === 'object' ? initial.itemLabels : {};
  const labelWidth = labelOptions.width ?? 2.4;
  const labelMaterials = initial.itemLabels
    ? items.map((item) =>
        track(
          new THREE.SpriteMaterial({
            map: track(makeLabelTexture(THREE, String(item.label ?? ''), foreground, initial.font)),
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
        ),
      )
    : [];

  /* — effets partagés — */
  const haloTexture = track(makeGlowTexture(THREE, 'halo'));
  const shaftTexture = track(makeGlowTexture(THREE, 'shaft'));
  const haloGeometry = track(new THREE.PlaneGeometry(1, 1));
  haloGeometry.rotateX(-Math.PI / 2);
  const shaftGeometry = track(new THREE.PlaneGeometry(1, 1));
  shaftGeometry.translate(0, 0.5, 0);
  // Sur fond clair, l'addition de lumière est invisible : mélange normal.
  const blending = lightTheme ? THREE.NormalBlending : THREE.AdditiveBlending;
  const strength = lightTheme ? 0.7 : 1;
  const lightMaterial = (map: Three.Texture, color: Three.Color, extra: Three.MeshBasicMaterialParameters = {}) =>
    track(
      new THREE.MeshBasicMaterial({
        map,
        color,
        blending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0,
        ...extra,
      }),
    );

  /* — emplacements — */
  const builtIn = createBaseFactory(THREE);
  const buildBase: CoinBaseBuilder =
    typeof config.base === 'function' ? config.base : (builtIn[config.base ?? 'none'] ?? builtIn.none);
  const baseColor = new THREE.Color(resolve(colors.base));
  const restHeight = layout.restHeight?.(layoutOptions) ?? RADIUS;
  const particleCount = 48;

  const slots = Array.from({ length: total }, (_, j) => {
    const itemIndex = j % count;
    const glow = glowFor(j);
    const anchor = new THREE.Group(); // socle et lumières (position de repos)
    const coin = new THREE.Group(); // la pièce (position animée)

    const base = buildBase({
      THREE,
      radius: RADIUS,
      pitch: RACK_PITCH * (layoutOptions.spacing ?? 1),
      color: baseColor,
      glow,
      slot: j,
      track,
    });
    anchor.add(base.object);

    const lights = new THREE.Group();
    anchor.add(lights);
    let halo: Three.MeshBasicMaterial | undefined;
    if (amount('halo') > 0) {
      halo = lightMaterial(haloTexture, glow, {
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(haloGeometry, halo);
      mesh.position.y = 0.004;
      mesh.scale.set(2.4, 1, config.base === 'block' ? 1.4 : 1.8);
      lights.add(mesh);
    }
    const shaft = (material: Three.MeshBasicMaterial, width: number) => {
      const mesh = new THREE.Mesh(shaftGeometry, material);
      mesh.scale.x = width;
      lights.add(mesh);
      return mesh;
    };
    let beam: Three.MeshBasicMaterial | undefined;
    let beams: Three.Mesh[] = [];
    if (amount('beam') > 0) {
      beam = lightMaterial(shaftTexture, glow, { side: THREE.DoubleSide });
      beams = [shaft(beam, 1.5), shaft(beam, 1.05)];
    }
    let spot: Three.MeshBasicMaterial | undefined;
    if (amount('spotlight') > 0) {
      spot = lightMaterial(shaftTexture, glow, { side: THREE.DoubleSide });
      const mesh = shaft(spot, 2.8);
      mesh.rotation.z = Math.PI; // le faisceau descend
      mesh.position.set(0, 5.4, -0.4);
      mesh.scale.y = 5.4;
    }
    let bloom: Three.SpriteMaterial | undefined;
    if (amount('bloom') > 0) {
      bloom = track(
        new THREE.SpriteMaterial({
          map: haloTexture,
          color: glow,
          blending,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          toneMapped: false,
          opacity: 0,
        }),
      );
      const sprite = new THREE.Sprite(bloom);
      sprite.scale.set(3.4, 1.9, 1);
      sprite.renderOrder = 10;
      coin.add(sprite);
    }

    const pivot = new THREE.Group();
    const rim = new THREE.Mesh(geometries.rim, rimMaterials[itemIndex]);
    rim.castShadow = rim.receiveShadow = true;
    const frontFace = new THREE.Mesh(geometries.face, faceMaterials[itemIndex]);
    frontFace.position.z = HALF_THICKNESS * 0.7;
    frontFace.receiveShadow = true;
    const back = new THREE.Mesh(geometries.face, backMaterials[itemIndex]);
    back.position.z = -HALF_THICKNESS * 0.7;
    back.rotation.y = Math.PI;
    back.castShadow = true;
    pivot.add(rim, frontFace, back);
    const hit = new THREE.Mesh(geometries.hit, hitMaterial);
    hit.userData.slot = j;
    coin.add(pivot, hit);
    if (labelMaterials[itemIndex]) {
      const name = new THREE.Sprite(labelMaterials[itemIndex]);
      name.scale.set(labelWidth, (labelWidth * 96) / 512, 1);
      name.position.y = -(labelOptions.offset ?? RADIUS + 0.36);
      coin.add(name);
    }

    let mirror: Three.Group | undefined;
    let reflected: Three.Object3D | undefined;
    if (amount('reflection') > 0) {
      reflected = pivot.clone(true);
      reflected.traverse((object) => {
        const mesh = object as Three.Mesh;
        if (!mesh.isMesh) return;
        const material = track((mesh.material as Three.Material).clone());
        material.transparent = true;
        material.depthWrite = false;
        material.opacity = 0.17 * amount('reflection');
        mesh.material = material;
        mesh.castShadow = false;
      });
      mirror = new THREE.Group();
      mirror.scale.y = -1;
      mirror.add(reflected);
      scene.add(mirror);
    }

    scene.add(anchor, coin);
    return {
      anchor,
      coin,
      pivot,
      hit,
      base,
      lights,
      halo,
      beam,
      beams,
      spot,
      bloom,
      mirror,
      reflected,
      lift: 0,
      liftVelocity: 0,
      spin: 0,
    };
  });

  const underlights =
    amount('underlight') > 0 ? [new THREE.PointLight(0xffffff, 0, 8, 2), new THREE.PointLight(0xffffff, 0, 8, 2)] : [];
  underlights.forEach((light) => scene.add(light));

  let particles: Three.Points | undefined;
  if (amount('particles') > 0) {
    const geometry = track(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(particleCount * 3), 3));
    const material = track(
      new THREE.PointsMaterial({
        map: haloTexture,
        size: 0.22,
        blending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    particles = new THREE.Points(geometry, material);
    particles.frustumCulled = false;
    scene.add(particles);
  }

  /* — cadrage — */
  const framing = { ...layout.camera({ count, total, options: layoutOptions }), ...initial.camera };
  const lookAt = new THREE.Vector3(...framing.target);
  const viewPosition = new THREE.Vector3();
  let pixelsPerSlot = 100;
  const resize = () => {
    const width = mount.clientWidth || 1;
    const height = mount.clientHeight || 1;
    const { top, bottom } = host.insets();
    const free = Math.max(height - top - bottom, height * 0.35);
    renderer.setSize(width, height, false);
    camera.fov = framing.fov ?? 24;
    camera.aspect = width / height;
    // Décale l'image pour centrer la scène dans l'espace laissé par les textes.
    camera.setViewOffset(width, height, 0, -(top - bottom) / 2, width, height);
    const tan = Math.tan(rad(camera.fov) / 2);
    const distance =
      Math.max(framing.fitWidth / (2 * tan * camera.aspect), (framing.fitHeight * height) / (2 * tan * free)) /
      (host.settings().zoom || 1);
    viewPosition
      .set(...framing.direction)
      .setLength(distance)
      .add(lookAt);
    camera.position.copy(viewPosition);
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
    const project = (offset: number) => {
      const pose = layout.pose({
        offset,
        index: 0,
        count,
        total,
        lift: 0,
        time: 0,
        options: layoutOptions,
      });
      return new THREE.Vector3(...pose.position).project(camera);
    };
    const a = project(0);
    const b = project(1);
    pixelsPerSlot = Math.max(
      layout.dragAxis === 'y' ? (Math.abs(b.y - a.y) * height) / 2 : (Math.abs(b.x - a.x) * width) / 2,
      70,
    );
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(mount);
  host.overlays.forEach((element) => resizeObserver.observe(element));
  resize();

  /* — pointeur — */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  const smoothed = new THREE.Vector2();
  let hover = -1;
  let dragging = false;
  let down: { at: number; pos: number; moved: boolean; id: number } | null = null;

  const toNdc = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return ndc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  };
  const slotAt = (event: PointerEvent) => {
    raycaster.setFromCamera(toNdc(event), camera);
    const targets = slots.filter((s) => s.coin.visible).map((s) => s.hit);
    const found = raycaster.intersectObjects(targets, false)[0];
    return found ? (found.object.userData.slot as number) : -1;
  };
  const selectSlot = (slot: number) => {
    const current = mod(Math.round(store.target), total);
    host.select(loops ? store.target + wrapCentered(slot - current, total) : slot);
  };
  const axis = (event: PointerEvent) => (layout.dragAxis === 'y' ? event.clientY : event.clientX);

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    down = { at: axis(event), pos: store.pos, moved: false, id: event.pointerId };
  };
  const onMove = (event: PointerEvent) => {
    pointer.copy(toNdc(event));
    const { interaction } = host.settings();
    if (down && event.pointerId === down.id && interaction.drag) {
      const delta = axis(event) - down.at;
      if (!down.moved && Math.abs(delta) > 6) {
        down.moved = true;
        dragging = true;
        host.setBusy({ dragging: true });
        canvas.setPointerCapture(event.pointerId);
        canvas.style.cursor = 'grabbing';
      }
      if (down.moved) {
        store.pos = down.pos - delta / pixelsPerSlot;
        if (!loops) store.pos = clamp(store.pos, -0.35, count - 0.65);
        host.select(Math.round(store.pos));
      }
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const slot = slotAt(event);
    if (slot !== hover && slot >= 0 && interaction.selectOn === 'hover') selectSlot(slot);
    hover = slot;
    canvas.style.cursor = hover >= 0 ? 'pointer' : interaction.drag ? 'grab' : 'default';
  };
  const release = () => {
    down = null;
    dragging = false;
    host.setBusy({ dragging: false });
    canvas.style.cursor = host.settings().interaction.drag ? 'grab' : 'default';
  };
  const onUp = (event: PointerEvent) => {
    if (!down || event.pointerId !== down.id) return;
    const wasDrag = down.moved;
    release();
    if (wasDrag) {
      host.select(Math.round(store.pos));
      return;
    }
    const slot = slotAt(event);
    if (slot < 0) return;
    const { activateOnClick } = host.settings().interaction;
    const isActive = slot === mod(Math.round(store.target), total);
    if (!isActive) selectSlot(slot);
    if (activateOnClick === 'any' || (activateOnClick && isActive)) {
      flourishStart = performance.now();
      host.activate(slot % count);
    }
  };
  const onEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') host.setBusy({ hovering: true });
  };
  const onLeave = () => {
    hover = -1;
    pointer.set(0, 0);
    host.setBusy({ hovering: false });
  };
  let wheelSum = 0;
  const onWheel = (event: WheelEvent) => {
    if (!host.settings().interaction.wheel) return;
    event.preventDefault();
    wheelSum += Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(wheelSum) < 50) return;
    host.select(store.target + Math.sign(wheelSum));
    wheelSum = 0;
  };
  const listeners = [
    ['pointerdown', onDown],
    ['pointermove', onMove],
    ['pointerup', onUp],
    ['pointercancel', release],
    ['pointerenter', onEnter],
    ['pointerleave', onLeave],
  ] as const;
  listeners.forEach(([type, handler]) => canvas.addEventListener(type, handler as EventListener));
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.style.cursor = initial.interaction.drag ? 'grab' : 'default';

  /* — boucle de rendu — */
  let raf = 0;
  let last = performance.now();
  let slideVelocity = 0;
  let lastTarget = store.target;
  let previousSlot = -1;
  let flourishStart = -Infinity;
  const introStart = performance.now();
  if (initial.reduced) slots[mod(Math.round(store.target), total)].lift = 1;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = clamp((now - last) / 1000, 0, 1 / 30);
    last = now;
    const time = now / 1000;
    const settings = host.settings();
    const live = settings.config;
    const still = settings.reduced;
    const liveOptions = live.layoutOptions ?? {};
    const liveLayout = pick<CoinLayout>(coinRackLayouts, live.layout, 'rack');
    const motion = pick<CoinMotion>(coinRackMotions, live.motion, 'default');
    const instant = still || motion.slide[0] === 0;
    const idleList = ([] as Array<CoinIdleName | CoinIdle>).concat(live.idle ?? 'float');
    const idles = idleList.map((idle) => pick<CoinIdle>(coinRackIdles, idle, 'none'));
    const entrance = pick<CoinEntrance>(coinRackEntrances, live.entrance, 'none');
    const flourish = pick<CoinFlourish>(coinRackFlourishes, live.flourish, 'none');

    const current = mod(Math.round(store.target), total);
    if (store.target !== lastTarget) {
      const previous = mod(Math.round(lastTarget), total);
      if (previous !== current) {
        previousSlot = previous;
        flourishStart = now;
      }
      lastTarget = store.target;
    }

    if (!dragging) {
      if (instant) {
        store.pos = store.target;
        slideVelocity = 0;
      } else {
        slideVelocity += (motion.slide[0] * (store.target - store.pos) - motion.slide[1] * slideVelocity) * dt;
        store.pos += slideVelocity * dt;
      }
    } else {
      slideVelocity = 0;
    }

    const parallax = still ? 0 : settings.interaction.parallax;
    const follow = 1 - Math.exp(-dt * 5);
    smoothed.x += (pointer.x - smoothed.x) * follow;
    smoothed.y += (pointer.y - smoothed.y) * follow;

    const elapsed = now - introStart;
    const risen = still || elapsed > 420;
    const flourishProgress = clamp((now - flourishStart) / 800, 0, 1);
    let introGlow = 1;
    if (!still) introGlow = clamp(elapsed / (live.entranceDuration ?? 900), 0, 1);

    slots.forEach((slot, j) => {
      const index = j % count;
      const goal = j === current ? (risen ? 1 : 0) : j === hover ? settings.interaction.hoverLift : 0;
      if (instant) {
        slot.lift = goal;
        slot.liftVelocity = 0;
      } else {
        slot.liftVelocity += (motion.lift[0] * (goal - slot.lift) - motion.lift[1] * slot.liftVelocity) * dt;
        slot.lift += slot.liftVelocity * dt;
      }
      const offset = loops ? wrapCentered(j - store.pos, total) : j - store.pos;
      const input = { offset, index, count, total, options: liveOptions };
      const pose = liveLayout.pose({ ...input, lift: slot.lift, time: still ? 0 : time });
      const rest = liveLayout.pose({ ...input, lift: 0, time: 0 });
      const visible = pose.visible !== false;
      slot.coin.visible = visible;
      slot.anchor.visible = visible;
      if (slot.mirror) slot.mirror.visible = visible;
      if (!visible) return;

      const active = clamp(slot.lift, 0, 1);
      const idleWeight = still ? 0 : live.idleTarget === 'all' ? 1 : slot.lift;
      const extra = { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, rotZ: 0, scale: 1, spin: 0 };
      const add = (transform: CoinTransform, weight: number) => {
        extra.x += (transform.x ?? 0) * weight;
        extra.y += (transform.y ?? 0) * weight;
        extra.z += (transform.z ?? 0) * weight;
        extra.rotX += (transform.rotX ?? 0) * weight;
        extra.rotY += (transform.rotY ?? 0) * weight;
        extra.rotZ += (transform.rotZ ?? 0) * weight;
        extra.scale *= 1 + ((transform.scale ?? 1) - 1) * weight;
        extra.spin += (transform.spin ?? 0) * weight;
      };
      idles.forEach((idle) => add(idle({ time, index }), idleWeight));
      if (j === current && !still && flourishProgress < 1) add(flourish(flourishProgress), 1);

      // Rotation continue : accumulée, puis ramenée au tour le plus proche.
      if (extra.spin > 0.05) slot.spin += extra.spin * dt;
      else slot.spin += (Math.round(slot.spin / (Math.PI * 2)) * Math.PI * 2 - slot.spin) * follow;

      let gather = 1;
      if (!still) {
        const delay = Math.min(Math.abs(offset), 8) * (live.entranceStagger ?? 0);
        const progress = clamp((elapsed - delay) / (live.entranceDuration ?? 900), 0, 1);
        if (progress < 1) {
          const transform = entrance(progress, { offset, index });
          add(transform, 1);
          gather = transform.gather ?? 1;
        }
      }

      const [px, py, pz] = pose.position;
      slot.coin.position.set(px * gather + extra.x, py + extra.y, pz * gather + extra.z);
      slot.coin.scale.setScalar(Math.max((pose.scale ?? 1) * extra.scale, 0.001));
      const tilt = still ? 0 : Math.max(slot.lift, 0) * parallax;
      slot.pivot.rotation.set(
        pose.rotation[0] + extra.rotX - smoothed.y * 0.12 * tilt,
        pose.rotation[1] + extra.rotY + slot.spin + smoothed.x * 0.22 * tilt,
        pose.rotation[2] + extra.rotZ,
      );
      slot.hit.rotation.copy(slot.pivot.rotation);

      const baseYaw = rest.baseYaw ?? 0;
      slot.anchor.position.set(rest.position[0] * gather, rest.position[1] - restHeight, rest.position[2] * gather);
      slot.anchor.rotation.y = baseYaw;
      const restYaw = rest.rotation[1];
      slot.lights.rotation.y = restYaw - baseYaw;
      slot.base.update?.({ active, time, restYaw, baseYaw });

      const flicker = still ? 1 : 0.93 + 0.07 * Math.sin(time * 3.1 + j * 1.7);
      if (slot.halo) slot.halo.opacity = (0.18 + 0.34 * active) * amount('halo') * strength * introGlow;
      if (slot.beam) {
        slot.beam.opacity = (0.08 + 0.6 * active) * amount('beam') * strength * introGlow * flicker;
        const height = 0.6 + 2.2 * active;
        slot.beams[0].scale.y = height;
        slot.beams[1].scale.y = height * 0.85;
        slot.beams[1].rotation.y = -slot.lights.rotation.y - baseYaw;
      }
      if (slot.spot) slot.spot.opacity = 0.42 * active * amount('spotlight') * introGlow;
      if (slot.bloom) slot.bloom.opacity = 0.2 * active * amount('bloom') * strength * introGlow;

      if (slot.mirror && slot.reflected) {
        const floor = slot.anchor.position.y;
        slot.mirror.position.y = floor;
        slot.reflected.position.set(slot.coin.position.x, slot.coin.position.y - floor, slot.coin.position.z);
        slot.reflected.rotation.copy(slot.pivot.rotation);
        slot.reflected.scale.copy(slot.coin.scale);
      }
    });

    [current, previousSlot].forEach((j, i) => {
      const light = underlights[i];
      if (!light || j < 0 || !slots[j]) return;
      light.color.copy(glowFor(j));
      light.position.copy(slots[j].anchor.position).add(new THREE.Vector3(0.1, 0.25, 1.35));
      light.intensity = 5 * clamp(slots[j].lift, 0, 1) * amount('underlight') * introGlow;
    });

    if (particles) {
      const activeSlot = slots[current];
      const attribute = particles.geometry.attributes.position as Three.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const seed = Math.abs(Math.sin(i * 91.7) * 43758.5453) % 1;
        const phase = mod(seed * 7 + (still ? 0 : time * (0.12 + seed * 0.2)), 1);
        const angle = i * 2.39996 + (still ? 0 : time * 0.3);
        const radius = 0.7 + seed * 0.8;
        attribute.setXYZ(
          i,
          activeSlot.coin.position.x + Math.cos(angle) * radius,
          activeSlot.coin.position.y - 1.3 + phase * 3,
          activeSlot.coin.position.z + Math.sin(angle) * radius * 0.6,
        );
      }
      attribute.needsUpdate = true;
      const material = particles.material as Three.PointsMaterial;
      material.color.copy(glowFor(current));
      material.opacity = 0.85 * clamp(activeSlot.lift, 0, 1) * amount('particles') * introGlow;
    }

    if (lighting.drift !== false && !still) scene.environmentRotation.y = Math.sin(time * 0.28) * 0.3;
    camera.position.set(
      viewPosition.x + smoothed.x * 0.5 * parallax,
      viewPosition.y + smoothed.y * 0.2 * parallax,
      viewPosition.z,
    );
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  };

  // Le rendu s'arrête quand le composant sort de l'écran.
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!entry.isIntersecting && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  visibility.observe(mount);

  return () => {
    cancelAnimationFrame(raf);
    visibility.disconnect();
    resizeObserver.disconnect();
    listeners.forEach(([type, handler]) => canvas.removeEventListener(type, handler as EventListener));
    canvas.removeEventListener('wheel', onWheel);
    host.setBusy({ hovering: false, dragging: false });
    resources.forEach((resource) => resource.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

/* ═════════════════════════════ 11. COMPOSANT REACT ══════════════════════════════ */

const DEFAULT_INTERACTION: Required<CoinInteraction> = {
  drag: true,
  wheel: false,
  keyboard: true,
  hoverLift: 0.1,
  parallax: 1,
  selectOn: 'click',
  activateOnClick: true,
};

const DEFAULT_LABELS = { list: 'Options', previous: 'Précédent', next: 'Suivant', goTo: 'Aller à' };

const DEFAULT_FONT = 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)';

const EDGE_MASKS: Record<NonNullable<CoinBackdrop['edgeFade']>, string | undefined> = {
  x: 'linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)',
  bottom: 'linear-gradient(180deg, #000 76%, transparent)',
  both: 'linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent), linear-gradient(180deg, #000 76%, transparent)',
  none: undefined,
};

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current';
const CONTROL = cn('border border-current/15 bg-current/5 transition-colors hover:bg-current/10', FOCUS_RING);

function useReducedMotion(mode: 'auto' | 'always' | 'never') {
  const [preferred, setPreferred] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    const update = () => setPreferred(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return mode === 'auto' ? preferred : mode === 'always';
}

/** Change de valeur quand le thème de la page change (classe, attributs, styles injectés). */
function useThemeSignature(root: React.RefObject<HTMLDivElement | null>, colors: string[]) {
  const [signature, setSignature] = React.useState('');
  const key = colors.join('|');
  React.useEffect(() => {
    const host = root.current;
    if (!host) return;
    const resolve = createColorResolver(host);
    let frame = 0;
    const read = () => setSignature(key.split('|').map(resolve).join('|'));
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    const observer = new MutationObserver(schedule);
    const attributes = { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] };
    observer.observe(document.documentElement, attributes);
    observer.observe(document.body, attributes);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [key, root]);
  return signature;
}

function CoinRackSelectorInner<TData = unknown>(
  props: CoinRackSelectorProps<TData>,
  ref: React.ForwardedRef<CoinRackHandle>,
) {
  const {
    items,
    variant,
    layout,
    layoutOptions,
    base,
    shape,
    finish,
    faceFinish,
    effects,
    idle,
    idleTarget,
    entrance,
    entranceDuration,
    entranceStagger,
    flourish,
    motion,
    palette,
    lighting,
    backdrop,
    activeIndex,
    defaultIndex,
    onActiveIndexChange,
    onActiveChange,
    onSelect,
    loop = true,
    autoPlay = true,
    interaction,
    reducedMotion = 'auto',
    title,
    description,
    header,
    footer,
    label = 'pill',
    renderLabel,
    controls = 'none',
    renderControls,
    renderLink,
    contentPosition = 'top',
    labels,
    emptyState = null,
    height = 640,
    headingFont = DEFAULT_FONT,
    classNames = {},
    zoom = 1,
    camera,
    backFace = 'color',
    renderFace,
    itemLabels,
    pixelRatio,
    revision,
    className,
    style,
    onKeyDown,
    onFocus,
    onBlur,
    ...rest
  } = props;

  const config = resolveCoinRackConfig(variant, {
    layout,
    layoutOptions,
    base,
    shape,
    finish,
    faceFinish,
    effects,
    idle,
    idleTarget,
    entrance,
    entranceDuration,
    entranceStagger,
    flourish,
    motion,
    palette,
    lighting,
    backdrop,
  });
  const activeLayout = pick<CoinLayout>(coinRackLayouts, config.layout, 'rack');
  const colors = { ...coinRackPalettes.theme, ...pick<CoinPalette>(coinRackPalettes, config.palette, 'theme') };
  const options = { ...DEFAULT_INTERACTION, ...interaction };
  const text = { ...DEFAULT_LABELS, ...labels };
  const reduced = useReducedMotion(reducedMotion);

  const count = items.length;
  const loops = coinRackInstances(activeLayout, count, loop).loops;
  const bound = (index: number) => clamp(Math.round(index), 0, Math.max(count - 1, 0));
  // `null` tant que rien n'a été choisi : des `items` chargés plus tard gardent le bon index initial.
  const [active, setActive] = React.useState<number | null>(null);
  const [failed, setFailed] = React.useState(false);
  const index = bound(activeIndex ?? active ?? defaultIndex ?? Math.floor(count / 2));

  const rootRef = React.useRef<HTMLDivElement>(null);
  const mountRef = React.useRef<HTMLDivElement>(null);
  const topRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const linkRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const store = React.useRef({ target: index, pos: index });
  const ready = React.useRef(count > 0);
  const busy = React.useRef({ hovering: false, dragging: false, focused: false });
  const direction = React.useRef<1 | -1>(1);

  /* — navigation : source unique de vérité, avec ou sans WebGL — */
  const commit = (target: number) => {
    store.current.target = target;
    setActive(mod(target, count));
  };
  const select = (raw: number) => {
    if (!count) return;
    const target = loops ? Math.round(raw) : bound(raw);
    const next = mod(target, count);
    if (activeIndex !== undefined) {
      if (next !== index) onActiveIndexChange?.(next);
      return;
    }
    if (next !== index) onActiveIndexChange?.(next);
    commit(target);
  };
  const goTo = (to: number) => {
    const from = mod(store.current.target, count);
    select(loops ? store.current.target + wrapCentered(to - from, count) : to);
  };
  const step = (by: 1 | -1) => {
    for (let distance = 1; distance <= count; distance++) {
      const target = store.current.target + by * distance;
      if (!loops && (target < 0 || target > count - 1)) return;
      if (!items[mod(target, count)]?.disabled) return select(target);
    }
  };
  const next = () => step(1);
  const prev = () => step(-1);
  const activate = (at: number) => {
    const link = linkRefs.current[at]?.firstElementChild as HTMLElement | null;
    link?.click();
  };

  // Mode contrôlé et changements de liste : réaligne la cible sur l'index demandé.
  React.useEffect(() => {
    if (!count) return;
    if (!ready.current) {
      ready.current = true;
      store.current = Object.assign(store.current, { target: index, pos: index });
      return;
    }
    const current = mod(store.current.target, count);
    if (current === index && (loops || store.current.target === index)) return;
    commit(loops ? store.current.target + wrapCentered(index - current, count) : index);
  }, [index, count, loops]);

  const previousIndex = React.useRef(count ? index : -1);
  React.useEffect(() => {
    if (!items[index]) return;
    if (previousIndex.current === -1) previousIndex.current = index;
    if (previousIndex.current === index) return;
    previousIndex.current = index;
    onActiveChange?.(items[index], index);
  }, [index]);

  /* — lecture automatique — */
  const autoplay: CoinAutoPlay | null = autoPlay ? (autoPlay === true ? {} : autoPlay) : null;
  const autoplayInterval = autoplay?.interval ?? 2800;
  const tickRef = React.useRef<() => void>(() => {});
  tickRef.current = () => {
    if (!autoplay) return;
    const state = busy.current;
    if (state.dragging || (state.hovering && autoplay.pauseOnHover !== false)) return;
    if (state.focused && autoplay.pauseOnFocus !== false) return;
    if (autoplay.mode === 'random') {
      const candidates = items.map((item, i) => (item.disabled || i === index ? -1 : i)).filter((i) => i >= 0);
      if (candidates.length) goTo(candidates[Math.floor(Math.random() * candidates.length)]);
      return;
    }
    if (autoplay.mode === 'pingpong' || (!loops && !autoplay.mode)) {
      if (index >= count - 1) direction.current = -1;
      else if (index <= 0) direction.current = 1;
    } else {
      direction.current = autoplay.direction ?? 1;
    }
    step(direction.current);
  };
  React.useEffect(() => {
    if (!autoPlay || reduced || count < 2) return;
    const timer = window.setInterval(() => tickRef.current(), autoplayInterval);
    return () => window.clearInterval(timer);
  }, [Boolean(autoPlay), autoplayInterval, reduced, count, index]);

  React.useImperativeHandle(ref, () => ({
    next,
    prev,
    goTo,
    activate: () => activate(index),
    getIndex: () => index,
  }));

  /* — icônes fournies comme éléments React : rendues hors écran puis sérialisées en SVG — */
  const iconRefs = React.useRef<Record<string, HTMLSpanElement | null>>({});
  const [iconMarkup, setIconMarkup] = React.useState<Record<string, string>>({});
  React.useLayoutEffect(() => {
    const next: Record<string, string> = {};
    for (const item of items) {
      const svg = React.isValidElement(item.icon) ? iconRefs.current[item.id]?.querySelector('svg') : null;
      if (svg) next[item.id] = svg.outerHTML.replace(/\s(width|height)="[^"]*"/g, '');
    }
    if (signatureOf(next) !== signatureOf(iconMarkup)) setIconMarkup(next);
  });
  const sceneItems: SceneItem[] = items.map((item) => ({
    ...item,
    icon: typeof item.icon === 'string' ? item.icon : iconMarkup[item.id],
  }));

  /* — scène 3D — */
  const settings = React.useRef<SceneSettings>(null as unknown as SceneSettings);
  settings.current = {
    items: sceneItems,
    config,
    interaction: options,
    loop,
    zoom,
    camera,
    backFace,
    renderFace: renderFace as CoinRackSelectorProps['renderFace'],
    itemLabels,
    pixelRatio,
    reduced,
    font: DEFAULT_FONT,
  };
  const selectRef = React.useRef(select);
  selectRef.current = select;
  const activateRef = React.useRef(activate);
  activateRef.current = activate;

  const overlay = contentPosition === 'top' || contentPosition === 'bottom';
  const themeSignature = useThemeSignature(rootRef, [
    colors.foreground,
    colors.glow === 'item' ? colors.item : colors.glow,
    colors.base,
    colors.item,
    ...items.map((item) => item.color ?? colors.item),
  ]);
  const sceneSignature = signatureOf([
    sceneItems.map(({ id, label: name, color, icon, image, text: monogram, iconColor }) => [
      id,
      name,
      color,
      icon,
      image,
      monogram,
      iconColor,
    ]),
    itemLabels,
    config.layout,
    config.layoutOptions,
    config.base,
    config.shape,
    config.finish,
    config.faceFinish,
    config.effects,
    config.lighting,
    config.palette,
    loop,
    zoom,
    camera,
    backFace,
    renderFace,
    pixelRatio,
    headingFont,
    contentPosition,
    revision,
  ]);

  React.useEffect(() => {
    const mount = mountRef.current;
    const root = rootRef.current;
    if (!mount || !root || !count || !themeSignature) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;

    import('three')
      .then((THREE) => {
        if (cancelled) return;
        const family = getComputedStyle(mount).fontFamily || 'sans-serif';
        dispose = mountCoinRackScene(THREE, {
          mount,
          root,
          settings: () => ({ ...settings.current, font: family }),
          store: store.current,
          overlays: [topRef.current, bottomRef.current].filter((element) => element !== null),
          insets: () => ({
            top: overlay ? (topRef.current?.offsetHeight ?? 0) : 0,
            bottom: overlay ? (bottomRef.current?.offsetHeight ?? 0) : 0,
          }),
          select: (target) => selectRef.current(target),
          activate: (at) => activateRef.current(at),
          setBusy: (state) => Object.assign(busy.current, state),
        });
        setFailed(false);
      })
      .catch(() => !cancelled && setFailed(true));

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [sceneSignature, themeSignature]);

  if (!count) return <>{emptyState}</>;

  const current = items[index];
  const state: CoinRackState<TData> = { index, item: current, count, next, prev, goTo };

  /* — rendu DOM — */
  const link = (item: CoinItem<TData>, at: number, linkClass: string | undefined, children: React.ReactNode) => {
    const linkProps: CoinRackLinkProps = {
      href: item.disabled ? undefined : item.href,
      target: item.target,
      rel: item.rel ?? (item.target === '_blank' ? 'noreferrer' : undefined),
      className: linkClass,
      'aria-current': at === index ? 'true' : undefined,
      'aria-disabled': item.disabled ? true : undefined,
      onClick: (event) => {
        if (item.disabled) return event.preventDefault();
        onSelect?.(item, at);
      },
      onFocus: () => goTo(at),
      children,
    };
    if (renderLink && linkProps.href) return renderLink(linkProps, item);
    if (linkProps.href) return <a {...linkProps} />;
    const { href: _href, target: _target, rel: _rel, ...buttonProps } = linkProps;
    return <button type="button" {...buttonProps} />;
  };

  const dot = (
    <span
      className="h-2 w-2 shrink-0 rounded-full transition-colors duration-500"
      style={{ background: current.color ?? colors.item, boxShadow: `0 0 10px ${current.color ?? colors.item}` }}
    />
  );
  const arrow = (
    <ChevronRight aria-hidden className="h-4 w-4 opacity-50 transition-transform group-hover:translate-x-0.5" />
  );
  const labelContent =
    label === 'card' ? (
      <>
        {dot}
        <span className="flex min-w-0 flex-col text-left">
          <span className="font-medium">{current.label}</span>
          {current.description && <span className="text-xs opacity-60">{current.description}</span>}
        </span>
        {arrow}
      </>
    ) : (
      <>
        {label === 'pill' && dot}
        <span>{current.label}</span>
        {arrow}
      </>
    );
  const labelClasses = cn(
    'group pointer-events-auto inline-flex max-w-full items-center gap-2 text-sm',
    FOCUS_RING,
    label === 'pill' && cn(CONTROL, 'rounded-full py-1.5 pr-2.5 pl-3 backdrop-blur-md'),
    label === 'card' && cn(CONTROL, 'gap-3 rounded-2xl px-4 py-3 backdrop-blur-md'),
    label === 'text' && 'rounded-sm underline-offset-4 hover:underline',
    classNames.label,
  );

  const headingBlock =
    header !== undefined ? (
      typeof header === 'function' ? (
        header(state)
      ) : (
        header
      )
    ) : (
      <>
        {title && (
          <h2
            className={cn(
              'max-w-xl text-4xl leading-[1.04] font-medium tracking-[-0.02em] text-balance sm:text-5xl',
              classNames.title,
            )}
            style={{ fontFamily: headingFont }}
          >
            {title}
          </h2>
        )}
        {description && (
          <p className={cn('max-w-md text-sm text-balance opacity-65', classNames.description)}>{description}</p>
        )}
      </>
    );
  const labelBlock = renderLabel
    ? renderLabel(state)
    : label !== 'none' && link(current, index, labelClasses, labelContent);

  const headerElement = (headingBlock || labelBlock) && (
    <div
      className={cn(
        'pointer-events-none flex flex-col items-center gap-4 px-6 text-center [&_a]:pointer-events-auto [&_button]:pointer-events-auto',
        classNames.header,
      )}
    >
      {headingBlock}
      {labelBlock}
    </div>
  );

  const arrowButton = (by: 1 | -1, Icon: typeof ChevronLeft, name: string) => (
    <button
      type="button"
      aria-label={name}
      disabled={!loops && (by < 0 ? index <= 0 : index >= count - 1)}
      onClick={() => step(by)}
      className={cn(CONTROL, 'grid h-9 w-9 place-items-center rounded-full disabled:opacity-30', classNames.arrow)}
    >
      <Icon aria-hidden className="h-4 w-4" />
    </button>
  );
  const controlsElement = renderControls
    ? renderControls(state)
    : controls !== 'none' && (
        <div className={cn('pointer-events-auto flex items-center justify-center gap-3 px-6', classNames.controls)}>
          {controls !== 'dots' && arrowButton(-1, ChevronLeft, text.previous)}
          {controls !== 'arrows' && (
            <div className="flex flex-wrap items-center justify-center gap-1">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${text.goTo} ${item.label}`}
                  aria-current={i === index ? 'true' : undefined}
                  disabled={item.disabled}
                  onClick={() => goTo(i)}
                  className={cn('group grid h-6 min-w-4 place-items-center rounded-full', FOCUS_RING, classNames.dot)}
                >
                  <span
                    className={cn(
                      'h-1.5 rounded-full bg-current transition-all',
                      i === index ? 'w-5' : 'w-1.5 opacity-30 group-hover:opacity-70',
                    )}
                  />
                </button>
              ))}
            </div>
          )}
          {controls !== 'dots' && arrowButton(1, ChevronRight, text.next)}
        </div>
      );
  const footerContent = typeof footer === 'function' ? footer(state) : footer;
  const footerElement = footerContent && (
    <div className={cn('pointer-events-auto flex justify-center px-6', classNames.footer)}>{footerContent}</div>
  );

  const fade = config.backdrop?.edgeFade ?? 'x';
  const mask = EDGE_MASKS[fade];
  const stage = !failed && (
    <div
      ref={mountRef}
      aria-hidden
      className={cn('select-none', overlay ? 'absolute inset-0' : 'relative min-h-80 flex-1', classNames.stage)}
      style={{
        fontFamily: headingFont,
        touchAction: activeLayout.dragAxis === 'y' ? 'pan-x' : 'pan-y',
        maskImage: mask,
        WebkitMaskImage: mask,
        maskComposite: fade === 'both' ? 'intersect' : undefined,
        WebkitMaskComposite: fade === 'both' ? 'source-in' : undefined,
      }}
    />
  );

  // Repli sans WebGL ET navigation clavier / lecteur d'écran.
  const list = (
    <nav
      aria-label={text.list}
      className={failed ? 'relative z-10 my-auto flex flex-wrap justify-center gap-2 px-6 py-6' : 'sr-only'}
    >
      {items.map((item, i) => (
        <span key={item.id} ref={(element) => void (linkRefs.current[i] = element)}>
          {link(item, i, failed ? cn(CONTROL, 'inline-block rounded-full px-4 py-2 text-sm') : undefined, item.label)}
        </span>
      ))}
    </nav>
  );

  return (
    <div
      {...rest}
      ref={rootRef}
      className={cn(
        'relative isolate flex w-full overflow-hidden',
        overlay ? 'flex-col' : contentPosition === 'left' ? 'flex-col md:flex-row' : 'flex-col md:flex-row-reverse',
        classNames.root,
        className,
      )}
      style={{ minHeight: height, background: colors.background, color: colors.foreground, ...style }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || !options.keyboard) return;
        const vertical = activeLayout.dragAxis === 'y';
        if (event.key === 'ArrowRight' || (vertical && event.key === 'ArrowDown')) next();
        else if (event.key === 'ArrowLeft' || (vertical && event.key === 'ArrowUp')) prev();
        else if (event.key === 'Home') goTo(0);
        else if (event.key === 'End') goTo(count - 1);
        else return;
        event.preventDefault();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        busy.current.focused = true;
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node)) busy.current.focused = false;
      }}
    >
      {config.backdrop?.ambient && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'radial-gradient(70% 45% at 50% 0%, color-mix(in oklab, currentColor 8%, transparent), transparent 70%), radial-gradient(50% 30% at 50% 62%, color-mix(in oklab, currentColor 5%, transparent), transparent 75%)',
          }}
        />
      )}
      {stage}
      <span hidden aria-hidden>
        {items.map((item) =>
          React.isValidElement(item.icon) ? (
            <span key={item.id} ref={(element) => void (iconRefs.current[item.id] = element)}>
              {item.icon}
            </span>
          ) : null,
        )}
      </span>
      {config.backdrop?.vignette && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(120% 85% at 50% 48%, transparent 55%, color-mix(in oklab, ${colors.background} 75%, transparent) 100%)`,
          }}
        />
      )}
      {config.backdrop?.grain && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
          style={{ backgroundImage: GRAIN }}
        />
      )}

      {overlay ? (
        <>
          <div ref={topRef} className="pointer-events-none absolute inset-x-0 top-0 z-10">
            {contentPosition === 'top' && headerElement && <div className="pt-12">{headerElement}</div>}
          </div>
          {list}
          <div
            ref={bottomRef}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-4"
          >
            {contentPosition === 'bottom' && headerElement}
            {controlsElement}
            {footerElement}
            <span className="block h-2" />
          </div>
        </>
      ) : (
        <div className="relative z-10 flex flex-col justify-center gap-6 py-10 md:w-2/5">
          {headerElement}
          {list}
          {controlsElement}
          {footerElement}
        </div>
      )}
    </div>
  );
}

export const CoinRackSelector = React.forwardRef(CoinRackSelectorInner) as <TData = unknown>(
  props: CoinRackSelectorProps<TData> & React.RefAttributes<CoinRackHandle>,
) => React.ReactElement | null;

export default CoinRackSelector;
