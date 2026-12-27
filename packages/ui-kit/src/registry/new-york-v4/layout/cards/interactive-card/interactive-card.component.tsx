/** @category InteractiveCard */
import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../../lib/utils';
import type { InteractiveCardProps } from './interactive-card.types';

const ALIGN_CLASS = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
} as const;

const TONE_CLASS = {
  default: 'border-t-border',
  success: 'border-t-success-500',
  info: 'border-t-info-500',
  warning: 'border-t-warning-500',
  danger: 'border-t-destructive',
} as const;

/**
 * `InteractiveCard` — conteneur générique au design de carte, 100 % flexible :
 * fond transparent, bordure supérieure uniquement (couleur pilotée par `tone`),
 * radius conservé. Son contenu arrive par props (`media` + `children`,
 * n'importe quel ReactNode) et la carte reste en `fit-content`, sans taille imposée.
 *
 * Deux interactions, contrôlées par le consommateur :
 * - CLIC GAUCHE → navigation : `href` (ancre native) ou `onNavigate` (SPA,
 *   se comporte comme un bouton : Entrée/Espace inclus) ;
 * - CLIC DROIT → menu contextuel : `contextMenuContent` (nœud fourni par le
 *   consommateur, qui garde la main sur son contenu et ses états via
 *   `contextMenuOpen`/`onContextMenuOpenChange`, ou laisser la carte gérer
 *   l'ouverture — clic droit alterne, clic ailleurs / Échap / scroll ferme).
 *
 * @example
 * ```tsx
 * <InteractiveCard
 *   media={<Avatar src={person.photoUrl} alt={person.name} />}
 *   onNavigate={() => navigate(`/rh/personnes/${person.id}`)}
 *   contextMenuContent={<PersonMenu person={person} />}
 * >
 *   <div className="font-medium">{person.name}</div>
 *   <div className="text-xs text-muted-foreground">{person.position}</div>
 * </InteractiveCard>
 * ```
 */
export const InteractiveCard = forwardRef<HTMLDivElement, InteractiveCardProps>(function InteractiveCard(
  {
    media,
    mediaPosition = 'start',
    align = 'start',
    tone = 'default',
    children,
    href,
    onNavigate,
    contextMenuContent,
    contextMenuOpen,
    onContextMenuOpenChange,
    contextMenuClassName,
    className,
    style,
    onClick,
    onContextMenu,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [innerOpen, setInnerOpen] = useState(false);
  const menuOpen = contextMenuOpen ?? innerOpen;
  const hasMenu = contextMenuContent !== undefined && contextMenuContent !== null;
  const interactive = href !== undefined || onNavigate !== undefined;

  const setMenuOpen = useCallback(
    (open: boolean) => {
      onContextMenuOpenChange?.(open);
      if (contextMenuOpen === undefined) setInnerOpen(open);
    },
    [contextMenuOpen, onContextMenuOpenChange],
  );

  // Fermeture du menu : clic en dehors, Échap, scroll (le plus proche ancêtre
  // scrollable ou la fenêtre). Désactivé en mode contrôlé sans menu fourni.
  useEffect(() => {
    if (!menuOpen || !hasMenu) return;
    const root = rootRef.current;
    const onPointerDown = (event: PointerEvent) => {
      if (root && !root.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onScroll = () => setMenuOpen(false);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [menuOpen, hasMenu, setMenuOpen]);

  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [ref],
  );

  const handleActivate = (event: React.MouseEvent<HTMLElement>) => {
    onClick?.(event as React.MouseEvent<HTMLDivElement>);
    if (onNavigate) {
      event.preventDefault();
      onNavigate();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event as React.KeyboardEvent<HTMLDivElement>);
    if (!interactive || event.defaultPrevented) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onNavigate?.();
    }
  };

  const handleContextMenu = (event: React.MouseEvent<HTMLElement>) => {
    onContextMenu?.(event as React.MouseEvent<HTMLDivElement>);
    if (hasMenu && !event.defaultPrevented) {
      event.preventDefault();
      setMenuOpen(!menuOpen);
    }
  };

  const surfaceClass = cn(
    'flex w-fit max-w-full items-start gap-3 rounded-2xl border-t bg-transparent p-3 text-left text-foreground transition-all duration-200',
    TONE_CLASS[tone],
    ALIGN_CLASS[align],
    interactive &&
      'cursor-pointer hover:bg-accent/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    className,
  );

  const mediaStart = mediaPosition === 'start' ? media : null;
  const mediaEnd = mediaPosition === 'end' ? media : null;

  const surface = href ? (
    <a
      href={href}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      onContextMenu={handleContextMenu}
      className={surfaceClass}
      style={style}
    >
      {mediaStart}
      <div className="min-w-0 flex-1">{children}</div>
      {mediaEnd}
    </a>
  ) : (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? handleActivate : onClick}
      onKeyDown={interactive ? handleKeyDown : onKeyDown}
      onContextMenu={handleContextMenu}
      className={surfaceClass}
      style={style}
    >
      {mediaStart}
      <div className="min-w-0 flex-1">{children}</div>
      {mediaEnd}
    </div>
  );

  return (
    // className est reporté sur le conteneur aussi : les classes de mise en
    // page (w-full, w-52…) doivent dimensionner le wrapper, sinon la surface
    // en w-full resterait bloquée en fit-content.
    <div ref={mergedRef} className={cn('relative w-fit max-w-full', className)}>
      {surface}
      {menuOpen && hasMenu ? (
        <div
          className={cn('absolute left-0 top-full z-50 mt-1', contextMenuClassName)}
          onClick={(event) => event.stopPropagation()}
        >
          {contextMenuContent}
        </div>
      ) : null}
    </div>
  );
});
