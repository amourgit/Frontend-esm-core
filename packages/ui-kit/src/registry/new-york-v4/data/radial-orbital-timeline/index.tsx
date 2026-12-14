'use client';

// =============================================================================
//  RadialOrbitalTimeline — chronologie radiale neutre, pilotée par les props.
//
//  Organisation (un seul fichier) :
//    1. Types publics
//    2. Tons du thème et statuts
//    3. Dispositions : fonctions PURES « indice + rotation → point »
//    4. Préréglages (variantes)
//    5. Hooks : mesure, rotation
//    6. Parties : décor, centre, nœud, détail
//    7. Composant racine
//
//  Toutes les couleurs viennent des tokens du thème. Aucune donnée embarquée.
// =============================================================================

import * as React from 'react';
import { useReducedMotion } from 'motion/react';

import { cn } from '../../lib/utils';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Progress } from '../../ui/progress';

// -----------------------------------------------------------------------------
//  1. Types publics
// -----------------------------------------------------------------------------

export type OrbitalTone =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'muted'
  | 'success'
  | 'warning'
  | 'info'
  | 'destructive'
  | 'chart-1'
  | 'chart-2'
  | 'chart-3'
  | 'chart-4'
  | 'chart-5';

export type OrbitalId = string | number;

export interface OrbitalTimelineAction {
  label: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
}

export interface OrbitalTimelineItem<TData = unknown> {
  id: OrbitalId;
  title: string;
  date?: React.ReactNode;
  content?: React.ReactNode;
  /** Regroupe les nœuds (anneaux de la disposition `rings`). */
  category?: string;
  icon?: React.ElementType;
  image?: string;
  relatedIds?: OrbitalId[];
  /** Clé de `statuses`. */
  status?: string;
  /** Mesure libre de 0 à 100 (avancement, intensité…). */
  energy?: number;
  tone?: OrbitalTone;
  actions?: OrbitalTimelineAction[];
  data?: TData;
}

export interface OrbitalTimelineStatus {
  label: React.ReactNode;
  tone: OrbitalTone;
}

export interface OrbitalLayoutArgs {
  i: number;
  count: number;
  /** Rotation courante en degrés. */
  rotation: number;
  /** Rayon disponible en pixels. */
  radius: number;
  /** Anneau du nœud et nombre d'anneaux. */
  ring: number;
  rings: number;
}

export interface OrbitalPoint {
  x: number;
  y: number;
  /** Profondeur de 0 (arrière) à 1 (avant) : taille, opacité et empilement. */
  depth?: number;
}

export interface OrbitalLayout {
  /** Position relative au centre. */
  point: (args: OrbitalLayoutArgs) => OrbitalPoint;
  /** Tracés SVG (attribut `d`) relatifs au centre. */
  tracks?: (args: Pick<OrbitalLayoutArgs, 'count' | 'radius' | 'rings'>) => string[];
  /** Rotation qui amène le nœud `i` en position de lecture. Absent : pas de recentrage. */
  focus?: (args: Pick<OrbitalLayoutArgs, 'i' | 'count' | 'ring' | 'rings'>) => number;
  /** Décalage vertical du centre, en fraction du rayon. */
  centerShift?: number;
  /** `false` : la rotation automatique n'a pas de sens. */
  rotates?: boolean;
  /** Disposition de repli sur les scènes étroites (moins de 640 px). */
  compact?: OrbitalLayout;
}

export type OrbitalLayoutName = 'orbit' | 'ellipse' | 'arc' | 'rings' | 'spiral' | 'star';
export type OrbitalNodeVariant = 'circle' | 'square' | 'diamond' | 'pill' | 'card' | 'dot';
export type OrbitalCenterVariant = 'pulse' | 'solid' | 'halo' | 'glass' | 'none';
export type OrbitalTrackVariant = 'solid' | 'dashed' | 'glow' | 'none';
export type OrbitalConnectionVariant = 'none' | 'lines' | 'curves';
export type OrbitalBackground = 'plain' | 'card' | 'dots' | 'grid' | 'glow' | 'transparent';
export type OrbitalDetailPlacement = 'popover' | 'side' | 'bottom' | 'center' | 'none';
export type OrbitalPresetName =
  'orbit' | 'galaxy' | 'radar' | 'horizon' | 'strata' | 'spiral' | 'constellation' | 'minimal';

export interface OrbitalLook {
  layout?: OrbitalLayoutName | OrbitalLayout;
  node?: OrbitalNodeVariant;
  center?: OrbitalCenterVariant;
  track?: OrbitalTrackVariant;
  connections?: OrbitalConnectionVariant;
  background?: OrbitalBackground;
  detail?: OrbitalDetailPlacement;
  /** Balayage radar. */
  sweep?: boolean;
  /** Halo proportionnel à `energy`. */
  halo?: boolean;
  showLabels?: boolean;
}

export interface OrbitalTimelineLabels {
  region: string;
  close: string;
  energy: string;
  related: string;
}

export interface OrbitalTimelineClassNames {
  stage: string;
  track: string;
  center: string;
  node: string;
  activeNode: string;
  label: string;
  detail: string;
}

export interface RadialOrbitalTimelineProps<TData = unknown> extends OrbitalLook {
  items: OrbitalTimelineItem<TData>[];
  variant?: OrbitalPresetName;
  statuses?: Record<string, OrbitalTimelineStatus>;
  /** Ton des éléments qui n'en définissent pas (ni eux ni leur statut). */
  tone?: OrbitalTone;

  selectedId?: OrbitalId | null;
  defaultSelectedId?: OrbitalId | null;
  onSelectedChange?: (id: OrbitalId | null, item: OrbitalTimelineItem<TData> | null) => void;

  autoRotate?: boolean;
  /** Degrés par seconde ; négatif pour inverser. */
  speed?: number;
  pauseOnHover?: boolean;
  draggable?: boolean;
  startAngle?: number;
  /** Rayon maximal en pixels. */
  maxRadius?: number;

  centerContent?: React.ReactNode;
  emptyState?: React.ReactNode;
  renderNode?: (item: OrbitalTimelineItem<TData>, state: { active: boolean; related: boolean }) => React.ReactNode;
  renderDetail?: (
    item: OrbitalTimelineItem<TData>,
    api: { select: (id: OrbitalId | null) => void; related: OrbitalTimelineItem<TData>[] },
  ) => React.ReactNode;

  labels?: Partial<OrbitalTimelineLabels>;
  className?: string;
  classNames?: Partial<OrbitalTimelineClassNames>;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}

// -----------------------------------------------------------------------------
//  2. Tons du thème et statuts
// -----------------------------------------------------------------------------

/** Chaque ton désigne une variable du thème et la couleur lisible posée dessus. */
export const orbitalTones: Record<OrbitalTone, { color: string; on: string }> = {
  primary: { color: 'var(--primary)', on: 'var(--primary-foreground)' },
  secondary: { color: 'var(--secondary)', on: 'var(--secondary-foreground)' },
  accent: { color: 'var(--accent)', on: 'var(--accent-foreground)' },
  muted: { color: 'var(--muted-foreground)', on: 'var(--background)' },
  success: { color: 'var(--success)', on: 'var(--background)' },
  warning: { color: 'var(--warning)', on: 'var(--background)' },
  info: { color: 'var(--info)', on: 'var(--background)' },
  destructive: { color: 'var(--destructive)', on: 'var(--background)' },
  'chart-1': { color: 'var(--chart-1)', on: 'var(--background)' },
  'chart-2': { color: 'var(--chart-2)', on: 'var(--background)' },
  'chart-3': { color: 'var(--chart-3)', on: 'var(--background)' },
  'chart-4': { color: 'var(--chart-4)', on: 'var(--background)' },
  'chart-5': { color: 'var(--chart-5)', on: 'var(--background)' },
};

export const orbitalTimelineStatuses: Record<string, OrbitalTimelineStatus> = {
  completed: { label: 'Terminé', tone: 'success' },
  'in-progress': { label: 'En cours', tone: 'primary' },
  pending: { label: 'En attente', tone: 'muted' },
};

// -----------------------------------------------------------------------------
//  3. Dispositions
// -----------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const polar = (degrees: number, radius: number) => ({
  x: Math.cos(rad(degrees)) * radius,
  y: Math.sin(rad(degrees)) * radius,
});
const circle = (rx: number, ry = rx) => `M ${-rx} 0 A ${rx} ${ry} 0 1 0 ${rx} 0 A ${rx} ${ry} 0 1 0 ${-rx} 0`;
const spread = (i: number, count: number) => (i / Math.max(1, count)) * 360;
const front = (degrees: number) => (1 + Math.sin(rad(degrees))) / 2;
const ringRadius = (radius: number, ring: number, rings: number) =>
  rings <= 1 ? radius : radius * (0.48 + (0.52 * ring) / (rings - 1));
/** Le nœud sélectionné est amené au sommet. */
const toTop = (i: number, count: number) => 270 - spread(i, count);
const spiralPoint = (t: number, radius: number, rotation: number) =>
  polar(t * 540 + rotation, radius * (0.3 + 0.7 * t));

export const orbitalLayouts: Record<OrbitalLayoutName, OrbitalLayout> = {
  orbit: {
    point: ({ i, count, rotation, radius }) => {
      const angle = spread(i, count) + rotation;
      return { ...polar(angle, radius), depth: 0.5 + front(angle) / 2 };
    },
    tracks: ({ radius }) => [circle(radius)],
    focus: ({ i, count }) => toTop(i, count),
  },
  /** Orbite inclinée, avec perspective. */
  ellipse: {
    point: ({ i, count, rotation, radius }) => {
      const angle = spread(i, count) + rotation;
      const { x, y } = polar(angle, radius);
      return { x: x * 1.3, y: y * 0.48, depth: front(angle) };
    },
    tracks: ({ radius }) => [circle(radius * 1.3, radius * 0.48)],
    focus: ({ i, count }) => 90 - spread(i, count),
  },
  /** Demi-cercle d'horizon : ordre chronologique de gauche à droite. */
  arc: {
    point: ({ i, count, radius }) => polar(180 + (count <= 1 ? 90 : (i / (count - 1)) * 180), radius * 1.15),
    tracks: ({ radius }) => [`M ${-radius * 1.15} 0 A ${radius * 1.15} ${radius * 1.15} 0 0 1 ${radius * 1.15} 0`],
    centerShift: 0.5,
    rotates: false,
  },
  /** Anneaux concentriques par catégorie. */
  rings: {
    point: ({ i, count, rotation, radius, ring, rings }) => {
      const angle = spread(i, count) + rotation;
      return polar(angle, ringRadius(radius, ring, rings));
    },
    tracks: ({ radius, rings }) =>
      Array.from({ length: Math.max(1, rings) }, (_, ring) => circle(ringRadius(radius, ring, rings))),
    focus: ({ i, count }) => toTop(i, count),
  },
  /** Spirale : le temps s'éloigne du centre. */
  spiral: {
    point: ({ i, count, rotation, radius }) => spiralPoint(count <= 1 ? 1 : i / (count - 1), radius, rotation),
    tracks: ({ radius }) => [
      Array.from({ length: 91 }, (_, k) => {
        const { x, y } = spiralPoint(k / 90, radius, 0);
        return `${k ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      }).join(' '),
    ],
    focus: ({ i, count }) => 270 - (count <= 1 ? 1 : i / (count - 1)) * 540,
  },
  /** Étoile : rayons alternativement longs et courts. */
  star: {
    point: ({ i, count, rotation, radius }) => polar(spread(i, count) + rotation, radius * (i % 2 ? 0.6 : 1)),
    tracks: ({ radius, count }) =>
      Array.from({ length: count }, (_, i) => {
        const { x, y } = polar(spread(i, count), radius * (i % 2 ? 0.6 : 1));
        return `M 0 0 L ${x} ${y}`;
      }),
    focus: ({ i, count }) => toTop(i, count),
  },
};

// Trop aplatie sur une scène étroite, l’ellipse y redevient un cercle.
orbitalLayouts.ellipse.compact = orbitalLayouts.orbit;

// -----------------------------------------------------------------------------
//  4. Préréglages
// -----------------------------------------------------------------------------

export const orbitalPresets: Record<OrbitalPresetName, OrbitalLook> = {
  orbit: { layout: 'orbit', node: 'circle', center: 'pulse', track: 'solid', connections: 'lines', halo: true },
  galaxy: { layout: 'ellipse', node: 'circle', center: 'halo', track: 'glow', background: 'glow', halo: true },
  radar: {
    layout: 'orbit',
    node: 'dot',
    center: 'solid',
    track: 'dashed',
    background: 'grid',
    sweep: true,
    detail: 'side',
  },
  horizon: { layout: 'arc', node: 'square', center: 'glass', track: 'solid', background: 'card', detail: 'bottom' },
  strata: { layout: 'rings', node: 'diamond', center: 'solid', track: 'dashed', connections: 'curves', detail: 'side' },
  spiral: { layout: 'spiral', node: 'circle', center: 'none', track: 'dashed', background: 'dots', detail: 'side' },
  constellation: {
    layout: 'star',
    node: 'pill',
    center: 'glass',
    track: 'solid',
    connections: 'curves',
    background: 'dots',
    detail: 'side',
    showLabels: false,
  },
  minimal: {
    layout: 'orbit',
    node: 'card',
    center: 'none',
    track: 'none',
    background: 'transparent',
    detail: 'center',
  },
};

const DEFAULT_LABELS: OrbitalTimelineLabels = {
  region: 'Chronologie',
  close: 'Fermer',
  energy: 'Intensité',
  related: 'Éléments liés',
};

// -----------------------------------------------------------------------------
//  5. Hooks
// -----------------------------------------------------------------------------

function useStage() {
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [size, setSize] = React.useState({ width: 800, height: 600 });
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
  return { setNode, size };
}

/** Rotation continue, ou glissement par le plus court chemin vers `target`. */
function useRotation(start: number, speed: number, spinning: boolean, target: number | null, reduced: boolean) {
  const [rotation, setRotation] = React.useState(start);

  React.useEffect(() => {
    if (target === null && !spinning) return;
    let frame = 0;
    let previous: number | null = null;
    let done = false;
    const tick = (now: number) => {
      const elapsed = previous === null ? 0 : Math.min(64, now - previous);
      previous = now;
      setRotation((angle) => {
        if (target === null) return (angle + (speed * elapsed) / 1000) % 360;
        const delta = ((((target - angle) % 360) + 540) % 360) - 180;
        done = Math.abs(delta) < 0.2;
        return done ? target : angle + delta * Math.min(1, elapsed / 140);
      });
      if (!done) frame = window.requestAnimationFrame(tick);
    };
    if (target !== null && reduced) {
      setRotation(target);
      return;
    }
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, spinning, speed, reduced]);

  return [rotation, setRotation] as const;
}

// -----------------------------------------------------------------------------
//  6. Parties
// -----------------------------------------------------------------------------

const toneStyle = (tone: OrbitalTone) =>
  ({ '--node': orbitalTones[tone].color, '--on-node': orbitalTones[tone].on }) as React.CSSProperties;

const BACKGROUNDS: Record<OrbitalBackground, { className: string; image?: string }> = {
  plain: { className: 'bg-background' },
  card: { className: 'bg-card text-card-foreground rounded-xl border' },
  dots: { className: 'bg-background', image: 'radial-gradient(var(--border) 1px, transparent 1px)' },
  grid: {
    className: 'bg-background',
    image:
      'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
  },
  glow: {
    className: 'bg-background',
    image: 'radial-gradient(circle at center, color-mix(in oklab, var(--primary) 18%, transparent), transparent 65%)',
  },
  transparent: { className: '' },
};

function Center({ variant, children }: { variant: OrbitalCenterVariant; children?: React.ReactNode }) {
  if (variant === 'none') return <>{children}</>;
  return (
    <div
      className={cn(
        'relative flex size-20 items-center justify-center rounded-full text-center text-xs font-semibold',
        variant === 'glass'
          ? 'bg-card/60 text-card-foreground border backdrop-blur-md'
          : 'bg-primary text-primary-foreground',
        variant === 'halo' && 'shadow-[0_0_60px_10px_color-mix(in_oklab,var(--primary)_45%,transparent)]',
      )}
    >
      {variant === 'pulse' && (
        <span
          aria-hidden
          className="border-primary/40 absolute -inset-2 rounded-full border motion-safe:animate-ping"
        />
      )}
      {children}
    </div>
  );
}

const NODE_SHAPES: Record<OrbitalNodeVariant, string> = {
  circle: 'size-11 rounded-full',
  square: 'size-11 rounded-md',
  diamond: 'size-9 rotate-45 rounded-sm',
  pill: 'h-9 gap-1.5 rounded-full px-3',
  card: 'min-w-28 gap-2 rounded-lg px-3 py-2',
  dot: 'size-4 rounded-full',
};
/** Formes qui affichent le titre à l'intérieur. */
const INLINE_TITLE: OrbitalNodeVariant[] = ['pill', 'card'];

function NodeShape({
  item,
  variant,
  active,
  related,
  className,
}: {
  item: OrbitalTimelineItem;
  variant: OrbitalNodeVariant;
  active: boolean;
  related: boolean;
  className?: string;
}) {
  const Icon = item.icon;
  const inline = INLINE_TITLE.includes(variant);
  return (
    <span
      className={cn(
        'relative flex items-center justify-center overflow-hidden border-2 border-(--node) text-xs font-medium whitespace-nowrap transition-[background-color,color,box-shadow,scale]',
        NODE_SHAPES[variant],
        variant === 'dot' || active ? 'bg-(--node) text-(--on-node)' : 'bg-card text-card-foreground',
        active && 'scale-110 shadow-[0_0_24px_var(--node)]',
        related && 'ring-ring/60 ring-4 motion-safe:animate-pulse',
        className,
      )}
    >
      <span className={cn('flex items-center justify-center gap-1.5', variant === 'diamond' && '-rotate-45')}>
        {variant !== 'dot' && item.image ? (
          <img src={item.image} alt="" draggable={false} className="size-7 rounded-[inherit] object-cover" />
        ) : (
          variant !== 'dot' && Icon && <Icon className="size-4 shrink-0" aria-hidden />
        )}
        {inline && <span>{item.title}</span>}
      </span>
    </span>
  );
}

interface DetailProps {
  item: OrbitalTimelineItem;
  status?: OrbitalTimelineStatus;
  related: OrbitalTimelineItem[];
  labels: OrbitalTimelineLabels;
  select: (id: OrbitalId | null) => void;
}

function Detail({ item, status, related, labels, select }: DetailProps) {
  return (
    <>
      <div className="flex items-center gap-2">
        {status && (
          <Badge variant="outline" className="border-(--node) text-foreground">
            <span aria-hidden className="size-1.5 rounded-full bg-(--node)" />
            {status.label}
          </Badge>
        )}
        {item.date && <span className="text-muted-foreground text-xs tabular-nums">{item.date}</span>}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto size-7 p-0"
          aria-label={labels.close}
          onClick={() => select(null)}
        >
          ✕
        </Button>
      </div>
      <h3 className="text-sm font-semibold">{item.title}</h3>
      {item.content && <div className="text-muted-foreground text-sm">{item.content}</div>}
      {item.energy !== undefined && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span>{labels.energy}</span>
            <span className="tabular-nums">{item.energy}%</span>
          </div>
          <Progress value={clamp(item.energy, 0, 100)} aria-label={labels.energy} />
        </div>
      )}
      {related.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-muted-foreground text-xs font-medium">{labels.related}</p>
          <div className="flex flex-wrap gap-1.5">
            {related.map((other) => (
              <Button key={other.id} type="button" variant="outline" size="sm" onClick={() => select(other.id)}>
                {other.title}
              </Button>
            ))}
          </div>
        </div>
      )}
      {!!item.actions?.length && (
        <div className="flex flex-wrap gap-2">
          {item.actions.map((action, i) =>
            action.href ? (
              <Button key={i} asChild size="sm" variant={action.variant ?? 'default'}>
                <a href={action.href} onClick={action.onClick}>
                  {action.label}
                </a>
              </Button>
            ) : (
              <Button key={i} type="button" size="sm" variant={action.variant ?? 'default'} onClick={action.onClick}>
                {action.label}
              </Button>
            ),
          )}
        </div>
      )}
    </>
  );
}

// -----------------------------------------------------------------------------
//  7. Composant racine
// -----------------------------------------------------------------------------

export function RadialOrbitalTimeline<TData = unknown>(props: RadialOrbitalTimelineProps<TData>) {
  const look: OrbitalLook = {
    ...orbitalPresets[props.variant ?? 'orbit'],
    // Une prop `undefined` ne doit pas effacer la valeur du préréglage.
    ...(Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) as OrbitalLook),
  };
  const {
    node = 'circle',
    center = 'pulse',
    track = 'solid',
    connections = 'none',
    background = 'plain',
    detail = 'popover',
    sweep = false,
    halo = false,
    showLabels = true,
  } = look;
  const {
    items,
    statuses = orbitalTimelineStatuses,
    tone = 'primary',
    selectedId: controlled,
    defaultSelectedId = null,
    onSelectedChange,
    autoRotate = true,
    speed = 6,
    pauseOnHover = true,
    draggable = true,
    startAngle = -90,
    maxRadius = 320,
    centerContent,
    emptyState = null,
    renderNode,
    renderDetail,
    className,
    classNames = {},
    style,
    children,
  } = props;

  const chosen = typeof look.layout === 'object' ? look.layout : orbitalLayouts[look.layout ?? 'orbit'];
  const labels = { ...DEFAULT_LABELS, ...props.labels };
  const reduced = !!useReducedMotion();
  const { setNode, size } = useStage();
  const compact = size.width < 640;
  const layout = (compact && chosen.compact) || chosen;

  // --- Sélection ---
  const [own, setOwn] = React.useState<OrbitalId | null>(defaultSelectedId);
  const selectedId = controlled === undefined ? own : controlled;
  const activeIndex = items.findIndex((item) => item.id === selectedId);
  const active = activeIndex < 0 ? null : items[activeIndex]!;
  const select = (id: OrbitalId | null) => {
    if (id === selectedId) return;
    if (controlled === undefined) setOwn(id);
    onSelectedChange?.(id, items.find((item) => item.id === id) ?? null);
  };
  const relatedTo = active ? items.filter((item) => active.relatedIds?.includes(item.id)) : [];

  // --- Rotation ---
  const categories = Array.from(new Set(items.map((item) => item.category ?? '')));
  const ringOf = (item: OrbitalTimelineItem<TData>) => categories.indexOf(item.category ?? '');
  const rotates = layout.rotates !== false;
  const [held, setHeld] = React.useState(false);
  const target =
    active && rotates && layout.focus
      ? layout.focus({ i: activeIndex, count: items.length, ring: ringOf(active), rings: categories.length })
      : null;
  const [rotation, setRotation] = useRotation(
    startAngle,
    speed,
    autoRotate && rotates && !reduced && !held && !active && items.length > 1,
    target,
    reduced,
  );
  const drag = React.useRef<{ x: number; rotation: number; moved: boolean } | null>(null);

  const rootClass = cn(
    'text-foreground relative isolate flex h-full min-h-[28rem] w-full overflow-hidden',
    BACKGROUNDS[background].className,
    className,
  );
  if (items.length === 0) {
    return (
      <div className={rootClass} style={style}>
        {emptyState}
      </div>
    );
  }

  // --- Géométrie ---
  const placement: OrbitalDetailPlacement = compact && detail !== 'none' ? 'bottom' : detail;
  const sidePanel = placement === 'side' && active ? 320 : 0;
  const width = size.width - sidePanel;
  // Le panneau du bas a sa place réservée : il ne recouvre aucun nœud.
  const bottomPanel = placement === 'bottom' && active ? clamp(size.height * 0.45, 220, 320) : 0;
  const height = size.height - bottomPanel;
  const margin = node === 'card' || node === 'pill' ? 90 : 60;
  const reach = layout === orbitalLayouts.ellipse ? 1.3 : layout === orbitalLayouts.arc ? 1.15 : 1;
  const radius = clamp(Math.min((width / 2 - margin) / reach, height / 2 - margin), 60, maxRadius);
  const cx = width / 2;
  const cy = height / 2 + radius * (layout.centerShift ?? 0);

  const points = items.map((item, i) =>
    layout.point({ i, count: items.length, rotation, radius, ring: ringOf(item), rings: categories.length }),
  );
  const tracks = layout.tracks?.({ count: items.length, radius, rings: categories.length }) ?? [];
  // La spirale et l'étoile tournent avec leurs nœuds.
  const trackRotation = layout === orbitalLayouts.spiral || layout === orbitalLayouts.star ? rotation : 0;

  const statusOf = (item: OrbitalTimelineItem) => (item.status ? statuses[item.status] : undefined);
  const toneOf = (item: OrbitalTimelineItem) => item.tone ?? statusOf(item)?.tone ?? tone;

  const detailNode = active && placement !== 'none' && (
    <div
      className={cn(
        'bg-popover text-popover-foreground absolute z-[300] flex max-h-[70%] flex-col gap-3 overflow-y-auto rounded-xl border p-4 shadow-lg',
        placement === 'side' && 'top-3 right-3 bottom-3 max-h-none w-[19rem]',
        placement === 'bottom' && 'inset-x-3 bottom-3 mx-auto max-h-none max-w-lg',
        placement === 'center' && 'top-1/2 left-1/2 w-72 -translate-x-1/2 -translate-y-1/2',
        placement === 'popover' && 'w-72',
        classNames.detail,
      )}
      style={{
        ...toneStyle(toneOf(active)),
        ...(bottomPanel ? { height: bottomPanel - 12 } : undefined),
        ...(placement === 'popover'
          ? {
              // Du côté opposé au nœud, sans jamais sortir de la scène.
              left: clamp(cx + points[activeIndex]!.x - 144, 12, Math.max(12, size.width - 300)),
              ...(points[activeIndex]!.y < 0
                ? { top: clamp(cy + points[activeIndex]!.y + 44, 12, size.height * 0.45) }
                : { bottom: clamp(size.height - cy - points[activeIndex]!.y + 44, 12, size.height * 0.45) }),
              maxHeight: '55%',
            }
          : undefined),
      }}
    >
      {renderDetail ? (
        renderDetail(active, { select, related: relatedTo })
      ) : (
        <Detail item={active} status={statusOf(active)} related={relatedTo} labels={labels} select={select} />
      )}
    </div>
  );

  return (
    <div
      ref={setNode}
      role="region"
      aria-label={labels.region}
      className={rootClass}
      style={style}
      onPointerEnter={() => pauseOnHover && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') return select(null);
        const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!move || !(event.target as HTMLElement).closest('[data-orbital-node]')) return;
        event.preventDefault();
        const from = items.findIndex(
          (_, i) =>
            i ===
            Number((event.target as HTMLElement).closest('[data-orbital-node]')!.getAttribute('data-orbital-node')),
        );
        const next = (from + move + items.length) % items.length;
        event.currentTarget.querySelector<HTMLElement>(`[data-orbital-node="${next}"]`)?.focus();
        if (active) select(items[next]!.id);
      }}
    >
      {BACKGROUNDS[background].image && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{
            backgroundImage: BACKGROUNDS[background].image,
            backgroundSize: background === 'glow' ? undefined : '28px 28px',
          }}
        />
      )}

      <div
        className={cn('absolute inset-y-0 left-0', draggable && rotates && 'cursor-grab touch-pan-y', classNames.stage)}
        style={{ width }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, rotation, moved: false };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || !draggable || !rotates || event.buttons !== 1) return;
          const delta = event.clientX - start.x;
          if (Math.abs(delta) < 6) return;
          start.moved = true;
          select(null);
          setRotation(start.rotation + delta * 0.3);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !drag.current?.moved) select(null);
        }}
      >
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <g transform={`translate(${cx} ${cy})`}>
            {sweep && !reduced && (
              <g className="animate-[spin_6s_linear_infinite]">
                <path
                  d={`M 0 0 L ${radius} 0 A ${radius} ${radius} 0 0 0 ${radius * 0.5} ${-radius * 0.866} Z`}
                  className="fill-primary/10"
                />
                <line x1={0} y1={0} x2={radius} y2={0} className="stroke-primary/60" />
              </g>
            )}
            {track !== 'none' &&
              tracks.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="none"
                  transform={`rotate(${trackRotation})`}
                  strokeWidth={track === 'glow' ? 2 : 1}
                  strokeDasharray={track === 'dashed' ? '4 6' : undefined}
                  className={cn(
                    track === 'glow' ? 'stroke-primary/50 drop-shadow-[0_0_8px_var(--primary)]' : 'stroke-border',
                    classNames.track,
                  )}
                />
              ))}
            {connections !== 'none' &&
              active &&
              relatedTo.map((other) => {
                const from = points[activeIndex]!;
                const to = points[items.indexOf(other)]!;
                return (
                  <path
                    key={other.id}
                    data-connection
                    fill="none"
                    strokeDasharray="6 4"
                    className="stroke-primary"
                    d={
                      connections === 'curves'
                        ? `M ${from.x} ${from.y} Q 0 0 ${to.x} ${to.y}`
                        : `M ${from.x} ${from.y} L ${to.x} ${to.y}`
                    }
                  />
                );
              })}
          </g>
        </svg>

        <div
          className={cn('pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2', classNames.center)}
          style={{ left: cx, top: cy }}
        >
          <Center variant={center}>{centerContent}</Center>
        </div>

        {items.map((item, i) => {
          const point = points[i]!;
          const depth = point.depth ?? 1;
          const isActive = item.id === selectedId;
          const related = relatedTo.includes(item);
          const glow = 44 + (item.energy ?? 0) * 0.4;
          return (
            <button
              key={item.id}
              type="button"
              data-orbital-node={i}
              aria-label={item.title}
              aria-expanded={isActive}
              onFocus={() => setHeld(true)}
              onBlur={() => setHeld(false)}
              onClick={() => {
                if (!drag.current?.moved) select(isActive ? null : item.id);
                drag.current = null;
              }}
              className={cn(
                'focus-visible:ring-ring absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md outline-none focus-visible:ring-2',
                classNames.node,
                isActive && classNames.activeNode,
              )}
              style={{
                ...toneStyle(toneOf(item)),
                left: cx + point.x,
                top: cy + point.y,
                scale: String(0.8 + depth * 0.2),
                opacity: isActive || related ? 1 : 0.5 + depth * 0.5,
                zIndex: isActive ? 200 : 20 + Math.round(depth * 50),
              }}
            >
              {halo && item.energy !== undefined && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--node)_35%,transparent),transparent_70%)]"
                  style={{ width: glow, height: glow }}
                />
              )}
              {renderNode ? (
                renderNode(item, { active: isActive, related })
              ) : (
                <NodeShape item={item} variant={node} active={isActive} related={related} />
              )}
              {showLabels && !INLINE_TITLE.includes(node) && (
                <span
                  className={cn(
                    'pointer-events-none absolute top-full mt-1 text-xs font-medium whitespace-nowrap',
                    isActive ? 'text-foreground' : 'text-muted-foreground',
                    classNames.label,
                  )}
                >
                  {item.title}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {detailNode}
      {children}
    </div>
  );
}
