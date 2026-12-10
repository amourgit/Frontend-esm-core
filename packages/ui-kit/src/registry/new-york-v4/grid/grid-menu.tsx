'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

// =============================================================================
//  GridMenu — grille de liens à révélation directionnelle (@egen-civitas/ui-kit,
//  registry new-york-v4/grid)
//
//  Portage du « ClipPathLinks » (grille de liens sociaux à clip-path) sur les
//  conventions du kit : composant composé GridMenu > GridMenuRow > GridMenuItem,
//  variants cva, contexte de défauts, animations WAAPI (zéro dépendance hors
//  React).
//
//  Au survol (ou au focus clavier), un calque superposé balaie la case dans le
//  sens du point d'entrée le plus proche — triangle clip-path animé vers le
//  rectangle plein — puis se replie vers le coin opposé au départ. `hover="fade"`
//  remplace le balayage par un fondu ; `hover="none"` désactive le calque.
//
//  ── Bascule clair/sombre 100 % thème ────────────────────────────────────────
//  `flip="inverse"` (défaut) : le calque prend --surface-inverse /
//  --surface-inverse-foreground (repli --foreground / --background) — en thème
//  clair il devient sombre, en thème sombre il devient clair, et suit le thème
//  en direct (variables CSS, aucune détection JS). `flip="primary"` et
//  `flip="accent"` habillent le calque aux couleurs d'accent du thème.
//
//  ── Rayons : `--radius` du thème (light/dark) ────────────────────────────────
//  Cadre = var(--radius) ; tuiles = var(--radius) - 4px (plancher 0) : les deux
//  dérivent du rayon du mode courant, aucune valeur en dur ni token de section.
//
//  ── Personnalisation (tout est optionnel) ───────────────────────────────────
//  GridMenu    variant (default | plain) · divided · size · flip · hover ·
//              direction : valeurs par défaut héritées par les items.
//  GridMenuRow columns (nombre | "auto")
//  GridMenuItem icon · imgSrc · caption · children · href · onSelect ·
//              external · size · flip · hover · direction · reducedMotion
// =============================================================================

type GridMenuItemSize = 'sm' | 'md' | 'lg';
/** Teinte du calque de survol : inverse clair/sombre, primaire ou accent du thème. */
type GridMenuItemFlip = 'inverse' | 'primary' | 'accent';
/** Effet de survol : balayage clip-path directionnel, fondu, ou désactivé. */
type GridMenuItemHover = 'clip' | 'fade' | 'none';
/** Sens du balayage : `auto` = côté le plus proche du pointeur. */
type GridMenuItemDirection = 'auto' | 'left' | 'right' | 'top' | 'bottom';
type GridMenuMotion = 'auto' | 'always' | 'never';

/* =============================================================================
 *  Polygones clip-path — identiques à la source d'origine : chaque côté est
 *  « effondré » sur un triangle de coin et s'ouvre vers le rectangle plein.
 * ========================================================================== */

const NO_CLIP = 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)';
const TRI_BOTTOM_RIGHT = 'polygon(0 0, 100% 0, 0 0, 0% 100%)';
const TRI_TOP_RIGHT = 'polygon(0 0, 0 100%, 100% 100%, 0% 100%)';
const TRI_BOTTOM_LEFT = 'polygon(100% 100%, 100% 0, 100% 100%, 0 100%)';
const TRI_TOP_LEFT = 'polygon(0 0, 100% 0, 100% 100%, 100% 0)';

type ClipSide = Exclude<GridMenuItemDirection, 'auto'>;

/** Keyframes [depart, arrivée] : entrée = triangle → plein ; sortie = plein → triangle opposé. */
const SIDE_CLIPS: Record<ClipSide, { enter: [string, string]; exit: [string, string] }> = {
  left: { enter: [TRI_BOTTOM_RIGHT, NO_CLIP], exit: [NO_CLIP, TRI_TOP_RIGHT] },
  bottom: { enter: [TRI_BOTTOM_RIGHT, NO_CLIP], exit: [NO_CLIP, TRI_TOP_RIGHT] },
  top: { enter: [TRI_BOTTOM_RIGHT, NO_CLIP], exit: [NO_CLIP, TRI_TOP_RIGHT] },
  right: { enter: [TRI_TOP_LEFT, NO_CLIP], exit: [NO_CLIP, TRI_BOTTOM_LEFT] },
};

const ENTER_MS = 480;
const EXIT_MS = 380;
const EASING = 'cubic-bezier(.22,1,.36,1)';

/* =============================================================================
 *  Variants & contexte
 * ========================================================================== */

const gridMenuVariants = cva('egen-gm flex w-fit max-w-full flex-col', {
  variants: {
    variant: {
      /** Cadre bordé arrondi, cellules séparées par des filets (rendu d'origine). */
      default: 'overflow-hidden rounded-[var(--radius,0.625rem)] border border-border',
      /** Sans cadre ni rayon : pour intégrer la grille dans une carte existante. */
      plain: '',
    },
    divided: {
      true: 'divide-y divide-border',
      /** Tuiles : filets remplacés par un espace, chaque cellule devient une carte arrondie. */
      false: 'gap-2',
    },
  },
  defaultVariants: {
    variant: 'default',
    divided: true,
  },
});

const gridMenuItemVariants = cva(
  'group/gm-item relative grid place-items-center overflow-hidden text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
  {
    variants: {
      size: {
        sm: 'h-20 [&_svg]:size-6 [&_svg]:shrink-0 [&_img]:max-h-8',
        md: 'h-28 [&_svg]:size-8 [&_svg]:shrink-0 [&_img]:max-h-12',
        lg: 'h-36 [&_svg]:size-10 [&_svg]:shrink-0 [&_img]:max-h-16',
      },
      tile: {
        true: 'rounded-[max(0px,calc(var(--radius,0.625rem)_-_4px))] border border-border bg-card',
        false: '',
      },
      disabled: {
        true: 'pointer-events-none opacity-50',
        false: '',
      },
      hoverNone: {
        true: 'hover:bg-accent/60',
        false: '',
      },
    },
    defaultVariants: {
      size: 'md',
      tile: false,
      disabled: false,
      hoverNone: false,
    },
  },
);

/** Teinte du calque selon `flip` — les variables suivent le thème clair/sombre en direct. */
const FLIP_CLASSES: Record<GridMenuItemFlip, string> = {
  inverse: 'bg-(--surface-inverse,var(--foreground)) text-(--surface-inverse-foreground,var(--background))',
  primary: 'bg-primary text-primary-foreground',
  accent: 'bg-accent text-accent-foreground',
};

interface GridMenuContextValue {
  divided: boolean;
  size: GridMenuItemSize;
  flip: GridMenuItemFlip;
  hover: GridMenuItemHover;
  direction: GridMenuItemDirection;
}

const GridMenuContext = React.createContext<GridMenuContextValue>({
  divided: true,
  size: 'md',
  flip: 'inverse',
  hover: 'clip',
  direction: 'auto',
});

/* =============================================================================
 *  GridMenu — racine : cadre, filets de séparation, défauts des items
 * ========================================================================== */

type GridMenuProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof gridMenuVariants> & {
    /** Valeurs par défaut des items (surcoucheables par item). */
    size?: GridMenuItemSize;
    flip?: GridMenuItemFlip;
    hover?: GridMenuItemHover;
    direction?: GridMenuItemDirection;
  };

function GridMenu({
  className,
  variant,
  divided: dividedProp,
  size = 'md',
  flip = 'inverse',
  hover = 'clip',
  direction = 'auto',
  children,
  ...props
}: GridMenuProps) {
  const divided = dividedProp ?? true;
  const context = React.useMemo<GridMenuContextValue>(
    () => ({ divided, size, flip, hover, direction }),
    [divided, size, flip, hover, direction],
  );
  return (
    <GridMenuContext.Provider value={context}>
      <div
        data-slot="grid-menu"
        data-variant={variant ?? 'default'}
        data-divided={divided ? 'true' : undefined}
        className={cn(gridMenuVariants({ variant, divided }), className)}
        {...props}
      >
        {children}
      </div>
    </GridMenuContext.Provider>
  );
}

/* =============================================================================
 *  GridMenuRow — une rangée : grille à `columns` colonnes, filets verticaux
 * ========================================================================== */

type GridMenuRowProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Nombre de colonnes, ou "auto" (auto-fit, minimum ~7rem par cellule). Défaut "auto". */
  columns?: number | 'auto';
};

function GridMenuRow({ columns = 'auto', className, style, children, ...props }: GridMenuRowProps) {
  const { divided } = React.useContext(GridMenuContext);
  const template =
    columns === 'auto'
      ? 'repeat(auto-fit, minmax(min(100%, 7rem), 1fr))'
      : `repeat(${Math.max(1, Math.floor(columns))}, minmax(0, 1fr))`;
  return (
    <div
      data-slot="grid-menu-row"
      className={cn('grid', divided ? 'divide-x divide-border' : 'gap-2', className)}
      style={{ gridTemplateColumns: template, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

/* =============================================================================
 *  GridMenuItem — une case : glyphe (icône / image / children) + calque de
 *  survol dont le sens est calculé depuis le point d'entrée du pointeur.
 * ========================================================================== */

type GridMenuItemProps = Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> & {
  /** Icône (composant recevant `className` : lucide, icônes du framework…). */
  icon?: React.ElementType;
  /** Logo image (remplace l'icône) — ex. icônes de marque en PNG/SVG. */
  imgSrc?: string;
  imgAlt?: string;
  /** Nom accessible de la case (aria-label). */
  label?: string;
  /** Légende affichée sous le glyphe (ex. nom du réseau). */
  caption?: React.ReactNode;
  /** Contenu entièrement personnalisé (remplace icône et image). */
  children?: React.ReactNode;
  /** Lien de la case ; `onSelect` devient un simple clic complémentaire. */
  href?: string;
  /** Action sans navigation (rend un <button>). */
  onSelect?: () => void;
  /** Ouvre dans un nouvel onglet — défaut : automatique si href est http(s). */
  external?: boolean;
  target?: string;
  rel?: string;
  disabled?: boolean;
  size?: GridMenuItemSize;
  flip?: GridMenuItemFlip;
  hover?: GridMenuItemHover;
  direction?: GridMenuItemDirection;
  /** `auto` suit prefers-reduced-motion ; `always` = pas d'animation ; `never` = force. */
  reducedMotion?: GridMenuMotion;
};

/** Côté du rectangle le plus proche du pointeur (porté de la source). */
function nearestSide(el: HTMLElement, clientX: number, clientY: number): ClipSide {
  const box = el.getBoundingClientRect();
  const proximities: { proximity: number; side: ClipSide }[] = [
    { proximity: Math.abs(box.left - clientX), side: 'left' },
    { proximity: Math.abs(box.right - clientX), side: 'right' },
    { proximity: Math.abs(box.top - clientY), side: 'top' },
    { proximity: Math.abs(box.bottom - clientY), side: 'bottom' },
  ];
  proximities.sort((a, b) => a.proximity - b.proximity);
  return proximities[0].side;
}

function GridMenuItem({
  icon: Icon,
  imgSrc,
  imgAlt = '',
  label,
  caption,
  children,
  href,
  onSelect,
  external,
  target,
  rel,
  disabled = false,
  size,
  flip,
  hover,
  direction,
  reducedMotion = 'auto',
  className,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}: GridMenuItemProps) {
  const ctx = React.useContext(GridMenuContext);
  const resolvedSize = size ?? ctx.size;
  const resolvedFlip = flip ?? ctx.flip;
  const resolvedHover = hover ?? ctx.hover;
  const resolvedDirection = direction ?? ctx.direction;
  const overlayRef = React.useRef<HTMLSpanElement>(null);
  const animRef = React.useRef<Animation | null>(null);

  const isExternal = external ?? (typeof href === 'string' && /^https?:\/\//.test(href));
  const interactive = !disabled && (href !== undefined || onSelect !== undefined);

  const media =
    children ??
    (imgSrc ? <img src={imgSrc} alt={imgAlt} draggable={false} /> : Icon ? <Icon aria-hidden="true" /> : null);

  const content = (
    <span className="flex flex-col items-center justify-center gap-1 text-center">
      {media}
      {caption != null ? (
        <span className="max-w-full truncate text-[0.625rem] font-medium tracking-wide opacity-80">{caption}</span>
      ) : null}
    </span>
  );

  /* ---- animation du calque (WAAPI ; la style cible est toujours écrite —
     l'animation ne fait que l'interpolation visuelle par-dessus, et sert de
     repli quand WAAPI est indisponible ou le mouvement réduit) ---- */
  const isReduced = React.useCallback(() => {
    if (reducedMotion === 'always') return true;
    if (reducedMotion === 'never') return false;
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  }, [reducedMotion]);

  const play = React.useCallback(
    (frames: Keyframe[] | null, duration: number, finalStyle: Record<string, string>) => {
      const el = overlayRef.current;
      if (!el) return;
      const prev = animRef.current;
      if (prev) {
        animRef.current = null;
        // finished rejette en AbortError à l'annulation : la promesse est gérée.
        prev.finished?.catch(() => {});
        prev.cancel();
      }
      Object.assign(el.style, finalStyle);
      if (isReduced() || !frames || typeof el.animate !== 'function') return;
      const anim = el.animate(frames, { duration, easing: EASING, fill: 'forwards' });
      anim.finished?.catch(() => {});
      animRef.current = anim;
    },
    [isReduced],
  );

  const reveal = React.useCallback(
    (side: ClipSide) => {
      if (resolvedHover === 'fade') {
        play([{ opacity: 0 }, { opacity: 1 }], ENTER_MS, { opacity: '1' });
      } else {
        const clips = SIDE_CLIPS[side];
        play([{ clipPath: clips.enter[0] }, { clipPath: clips.enter[1] }], ENTER_MS, {
          clipPath: clips.enter[1],
        });
      }
    },
    [resolvedHover, play],
  );

  const conceal = React.useCallback(
    (side: ClipSide) => {
      if (resolvedHover === 'fade') {
        play([{ opacity: 1 }, { opacity: 0 }], EXIT_MS, { opacity: '0' });
      } else {
        const clips = SIDE_CLIPS[side];
        play([{ clipPath: clips.exit[0] }, { clipPath: clips.exit[1] }], EXIT_MS, {
          clipPath: clips.exit[1],
        });
      }
    },
    [resolvedHover, play],
  );

  const sideFor = React.useCallback(
    (clientX?: number, clientY?: number): ClipSide => {
      if (resolvedDirection !== 'auto') return resolvedDirection;
      const el = overlayRef.current?.parentElement;
      if (!el || clientX === undefined || clientY === undefined) return 'bottom';
      return nearestSide(el, clientX, clientY);
    },
    [resolvedDirection],
  );

  const handleEnter = (e: React.MouseEvent<HTMLElement>) => {
    onMouseEnter?.(e);
    if (resolvedHover !== 'none') reveal(sideFor(e.clientX, e.clientY));
  };
  const handleLeave = (e: React.MouseEvent<HTMLElement>) => {
    onMouseLeave?.(e);
    if (resolvedHover !== 'none') conceal(sideFor(e.clientX, e.clientY));
  };
  const handleFocus = (e: React.FocusEvent<HTMLElement>) => {
    onFocus?.(e);
    if (resolvedHover !== 'none') reveal(sideFor());
  };
  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    onBlur?.(e);
    if (resolvedHover !== 'none') conceal(sideFor());
  };

  const cls = cn(
    gridMenuItemVariants({
      size: resolvedSize,
      tile: !ctx.divided,
      disabled,
      hoverNone: resolvedHover === 'none',
    }),
    interactive && 'cursor-pointer',
    className,
  );

  const dataAttrs = {
    'data-slot': 'grid-menu-item',
    'data-size': resolvedSize,
    'data-flip': resolvedFlip,
    'data-hover': resolvedHover,
    'data-direction': resolvedDirection,
    'aria-label': label,
    'aria-disabled': disabled || undefined,
  };

  const inner = (
    <>
      {content}
      {resolvedHover !== 'none' ? (
        <span
          ref={overlayRef}
          aria-hidden="true"
          className={cn(
            'absolute inset-0 z-[1] flex items-center justify-center',
            FLIP_CLASSES[resolvedFlip],
            resolvedHover === 'fade' && 'opacity-0',
          )}
          style={
            resolvedHover === 'clip'
              ? {
                  clipPath: resolvedDirection === 'auto' ? TRI_BOTTOM_RIGHT : SIDE_CLIPS[resolvedDirection].enter[0],
                }
              : undefined
          }
        >
          {content}
        </span>
      ) : null}
    </>
  );

  if (href !== undefined) {
    return (
      <a
        {...dataAttrs}
        href={disabled ? undefined : href}
        target={target ?? (isExternal ? '_blank' : undefined)}
        rel={rel ?? (isExternal ? 'noopener noreferrer' : undefined)}
        onClick={onSelect}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cls}
        {...props}
      >
        {inner}
      </a>
    );
  }
  if (onSelect !== undefined) {
    return (
      <button
        {...dataAttrs}
        type="button"
        disabled={disabled}
        onClick={onSelect}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cls}
        {...props}
      >
        {inner}
      </button>
    );
  }
  return (
    <div {...dataAttrs} onMouseEnter={handleEnter} onMouseLeave={handleLeave} className={cls} {...props}>
      {inner}
    </div>
  );
}

export { GridMenu, GridMenuRow, GridMenuItem, gridMenuVariants, gridMenuItemVariants };
export type {
  GridMenuProps,
  GridMenuRowProps,
  GridMenuItemProps,
  GridMenuItemSize,
  GridMenuItemFlip,
  GridMenuItemHover,
  GridMenuItemDirection,
  GridMenuMotion,
};
