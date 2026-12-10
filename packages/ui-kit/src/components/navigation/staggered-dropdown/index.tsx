import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { cn } from 'cn';

// =============================================================================
//  StaggeredDropdown — menu déroulant à apparition en cascade (@egen-civitas/ui-kit)
//
//  Bouton déclencheur + panneau d'options : le panneau se déplie (`scaleY`),
//  chaque option apparaît en cascade (`staggerChildren`) avec son icône, et le
//  chevron du déclencheur pivote. Comportement fidèle au composant de
//  référence « StaggeredDropDown » (motion + icônes par option).
//
//  Le composant ne porte AUCUN design de surface : il fournit uniquement
//  l'enveloppe animée (100 % en x/y) et le contenu. C'est le consommateur qui
//  habille le panneau via `renderPanel` — typiquement un Card du registry
//  (`variant`, dimensions, padding de son choix) — ce qui rend le composant
//  réutilisable tel quel partout sans copie dédiée.
//
//  Usage :
//    <StaggeredDropdown
//      label="Actions"
//      items={[
//        { key: 'edit', label: 'Modifier', icon: Pencil, onSelect: edit },
//        { key: 'share', label: 'Partager', icon: Share },
//      ]}
//    />
//
//  Déclencheur sur mesure (ex. le « … » d'un fil d'Ariane) via `trigger`,
//  ouverture au survol via `openOnHover`, panneau contrôlé via `open` /
//  `onOpenChange`.
// =============================================================================

/** Composant d'icône d'option : fonction, forwardRef, memo… (lucide, tabler, maison). */
export type StaggeredDropdownIcon = React.ElementType;

export interface StaggeredDropdownItem {
  key: string;
  label: React.ReactNode;
  /** Ligne secondaire sous le label. */
  description?: React.ReactNode;
  /** Icône affichée avant le label (composant recevant `className`). */
  icon?: StaggeredDropdownIcon;
  /** Action au clic ; absente = option en lecture seule. */
  onSelect?: () => void;
  disabled?: boolean;
  /** Indentation hiérarchique en plus (ex. profondeur d'un fil d'Ariane). */
  depth?: number;
  /** Option correspondant à la page/cible courante. */
  current?: boolean;
  /** Titre de section affiché avant l'option quand il change (regroupement). */
  group?: string;
}

export interface StaggeredDropdownProps {
  /** Options du panneau ; ignorée quand `children` est fourni (mode `panelOnly`). */
  items?: StaggeredDropdownItem[];
  /** Libellé du bouton par défaut (« Options »). */
  label?: React.ReactNode;
  /**
   * Déclencheur sur mesure : fonction recevant `{ open, toggle }` et rendant
   * l'élément cliquable. Prioritaire sur `label`.
   */
  trigger?: (api: { open: boolean; toggle: () => void }) => React.ReactNode;
  /** Mode contrôlé : état d'ouverture piloté par le parent. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** En-tête affiché en haut du panneau. */
  header?: React.ReactNode;
  /** Alignement horizontal du panneau sous le déclencheur. */
  align?: 'left' | 'center' | 'right';
  /** Ouvre aussi au survol (fermeture différée de 150 ms après la sortie). */
  openOnHover?: boolean;
  /**
   * Mode « panneau seul » : rend uniquement le panneau d'options (sans
   * déclencheur ni wrapper), pour les hôtes qui gèrent eux-mêmes
   * positionnement, portail et état d'ouverture (ex. mega-menu en portal).
   * `open`/`defaultOpen` pilotent toujours l'animation.
   * Avec `children`, le contenu arbitraire remplace la liste `items`
   * (ex. panneaux alimentés par des slots d'extensions).
   */
  panelOnly?: boolean;
  /**
   * `panelOnly` uniquement : ref de l'élément déclencheur. Le panneau est alors
   * positionné en `fixed` sous le déclencheur (bord droit aligné), recalculé à
   * l'ouverture, au scroll et au resize — insensible au bloc de containment.
   */
  anchorRef?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
  className?: string;
  /**
   * Surface du panneau : fonction recevant le contenu (liste `items` ou
   * `children`) et retournant l'enveloppe visuelle — typiquement un Card du
   * registry, avec la variante, le padding et les dimensions voulus
   * (`w-fit` pour épouser le contenu, tailles explicites sinon). Le composant
   * ne définit ni surface ni taille : tout vient du consommateur.
   * Sans `renderPanel`, le contenu est rendu dans une enveloppe neutre
   * occupant 100 % en x et y de son parent.
   */
  renderPanel?: (content: React.ReactNode) => React.ReactNode;
  /** Classes de l'enveloppe animée (ex. `z-[9999]`) — pas de la surface. */
  panelClassName?: string;
  /** Classes de chaque option. */
  itemClassName?: string;
}

// Variantes de motion — mêmes timings que la référence (stagger 0.1 s).
const wrapperVariants = {
  open: {
    scaleY: 1,
    transition: { when: 'beforeChildren' as const, staggerChildren: 0.1 },
  },
  closed: {
    scaleY: 0,
    transition: { when: 'afterChildren' as const, staggerChildren: 0.1 },
  },
};

const iconVariants = {
  open: { rotate: 180 },
  closed: { rotate: 0 },
};

const itemVariants = {
  open: { opacity: 1, y: 0, transition: { when: 'beforeChildren' as const } },
  closed: { opacity: 0, y: -15, transition: { when: 'afterChildren' as const } },
};

const actionIconVariants = {
  open: { scale: 1, y: 0 },
  closed: { scale: 0, y: -7 },
};

const ALIGN_CLASSES = {
  left: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-0',
} as const;

const HOVER_CLOSE_DELAY = 150;

export function StaggeredDropdown({
  items = [],
  label = 'Options',
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  header,
  align = 'center',
  openOnHover = false,
  panelOnly = false,
  anchorRef,
  children,
  className,
  renderPanel,
  panelClassName,
  itemClassName,
}: StaggeredDropdownProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);

  const cancelHoverClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (!openOnHover) return;
    cancelHoverClose();
    if (!open) setOpen(true);
  }, [openOnHover, open, setOpen, cancelHoverClose]);

  const handleMouseLeave = useCallback(() => {
    if (!openOnHover) return;
    cancelHoverClose();
    closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY);
  }, [openOnHover, setOpen, cancelHoverClose]);

  // Ancrage sur le déclencheur : position `fixed` calculée depuis son rect.
  const [anchorBox, setAnchorBox] = useState<{ top: number; right: number } | null>(null);
  const measureAnchor = useCallback(() => {
    const el = anchorRef?.current;
    if (!el) {
      setAnchorBox(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setAnchorBox({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
  }, [anchorRef]);

  useLayoutEffect(() => {
    if (!panelOnly || !anchorRef || !open) return;
    measureAnchor();
    window.addEventListener('resize', measureAnchor);
    window.addEventListener('scroll', measureAnchor, true);
    return () => {
      window.removeEventListener('resize', measureAnchor);
      window.removeEventListener('scroll', measureAnchor, true);
    };
  }, [panelOnly, anchorRef, open, measureAnchor]);

  // En-têtes de groupe : affichés quand `item.group` change d'une option à l'autre.
  let lastGroup: string | undefined;

  const anchored = panelOnly && anchorRef !== undefined;
  if (anchored && open && anchorBox === null) return null;

  // Contenu du panneau : `children` prime sur la liste `items` (mode panelOnly).
  const body = children ? (
    <>
      {header && <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-primary">{header}</div>}
      {children}
    </>
  ) : (
    <ul className="flex w-full flex-col gap-2 text-popover-foreground">
      {header && <li className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-primary">{header}</li>}
      {items.map((item) => {
        const Icon = item.icon;
        const heading = item.group && item.group !== lastGroup ? item.group : null;
        lastGroup = item.group;
        return (
          <React.Fragment key={item.key}>
            {heading && (
              <li className="px-2 pb-0.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {heading}
              </li>
            )}
            <motion.li
              variants={itemVariants}
              onClick={() => {
                if (item.disabled) return;
                setOpen(false);
                item.onSelect?.();
              }}
              aria-current={item.current ? 'page' : undefined}
              style={item.depth ? { paddingLeft: `${8 + item.depth * 12}px` } : undefined}
              className={cn(
                'flex w-full items-center gap-2 whitespace-nowrap rounded-md p-2 text-xs font-medium transition-colors',
                item.disabled
                  ? 'cursor-default opacity-50'
                  : 'cursor-pointer hover:bg-accent hover:text-accent-foreground',
                item.current && 'bg-accent font-semibold text-primary',
                itemClassName,
              )}
            >
              {Icon && (
                <motion.span variants={actionIconVariants} className="flex shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </motion.span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{item.label}</span>
                {item.description && (
                  <span className="truncate text-[10px] font-normal text-muted-foreground">{item.description}</span>
                )}
              </span>
            </motion.li>
          </React.Fragment>
        );
      })}
    </ul>
  );

  // Enveloppe animée neutre : aucune surface ni taille imposée — le
  // consommateur les fournit via `renderPanel` (Card du registry, etc.).
  const panel = (
    <motion.div
      initial="closed"
      animate={open ? 'open' : 'closed'}
      variants={wrapperVariants}
      style={{
        originY: 'top',
        ...(anchorBox ? { position: 'fixed' as const, top: anchorBox.top, right: anchorBox.right } : {}),
      }}
      aria-hidden={!open}
      className={panelClassName}
    >
      {renderPanel ? renderPanel(body) : <div className="h-full w-full">{body}</div>}
    </motion.div>
  );

  // Panneau seul : l'hôte gère positionnement, portail et ouverture.
  if (panelOnly) return panel;

  return (
    <div
      className={cn('relative inline-flex', className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {trigger ? (
        trigger({ open, toggle })
      ) : (
        <button
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={open}
          className="flex cursor-pointer items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <span>{label}</span>
          <motion.span variants={iconVariants} animate={open ? 'open' : 'closed'}>
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </button>
      )}

      {/* Le panneau reste monté pour l'animation de fermeture : sans
          pointer-events-none à l'état fermé, sa boîte absolute (pleine
          taille, scaleY(0) ne change pas le layout) capte le survol et les
          clics sur tout ce qui se trouve dessous — « couverture » invisible. */}
      <div
        className={cn('absolute top-[120%] z-50', ALIGN_CLASSES[align])}
        style={{ pointerEvents: open ? 'auto' : 'none' }}
      >
        {panel}
      </div>
    </div>
  );
}
