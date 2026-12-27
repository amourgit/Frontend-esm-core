'use client';

import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { RandomLetterSwap } from '../ui/random-letter-swap';
import { OverlayPortal, StaggeredDropdown } from '@egen/ui-kit';
import { Card } from '@egen/ui-kit/components/ui/card';

export type NavSubMenuItem = {
  label: string;
  description?: string;
  icon: React.ElementType;
  onClick?: () => void;
  /** Lien affiché (href) ; la navigation réelle passe par `onClick`. */
  link?: string;
  /** Route SPA ciblée, sans base ni slash initial (ex. `annuaire/contacts`). */
  route?: string;
  /** Nom de l'extension (routes.json) qui a déclaré cette entrée : cible d'un `registerNavBehavior({ entry })`. */
  entryName?: string;
};

export type NavSubMenu = {
  /** Titre de la colonne ; vide pour une colonne sans titre (entrées déclarées sans `group`). */
  title: string;
  items: NavSubMenuItem[];
};

export type NavItem = {
  id: number;
  label: string;
  subMenus?: NavSubMenu[];
  link?: string;
  onClick?: () => void;
  /** Identifiant de la section (`NavEntryMeta.section`) : cible d'un `registerNavBehavior({ section })`. */
  sectionKey?: string;
  /** Route SPA du bouton lui-même (`sectionRoute`, ou route de l'entrée unique), sans base ni slash initial. */
  route?: string;
  /** Nom de l'extension qui a déclaré l'entrée, pour un bouton direct (section à entrée unique). */
  entryName?: string;
};

type Props = {
  navItems: NavItem[];
};

export function DropdownNavigation({ navItems }: Props) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [activeNavItem, setActiveNavItem] = useState<NavItem | null>(null);
  const [menuCoords, setMenuCoords] = useState<{ top: number; left: number } | null>(null);
  const [isHover, setIsHover] = useState<number | null>(null);

  // References
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Free Drag-to-Scroll state with full window tracking
  const [isDragging, setIsDragging] = useState(false);
  const dragInfoRef = useRef({
    startX: 0,
    scrollStartLeft: 0,
  });
  const [hasDraggedFar, setHasDraggedFar] = useState(false);

  // Update dropdown portal position based on trigger button bounding rect
  const updateMenuPosition = useCallback((menuLabel: string, subMenusCount: number = 2) => {
    const btn = buttonRefs.current[menuLabel];
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const columnWidth = 150;
    const estimatedMenuWidth = Math.min(window.innerWidth - 32, subMenusCount * columnWidth + 32);
    let targetLeft = rect.left;

    // Boundary check so dropdown doesn't spill off the right edge of viewport
    if (targetLeft + estimatedMenuWidth > window.innerWidth - 16) {
      targetLeft = Math.max(12, window.innerWidth - estimatedMenuWidth - 16);
    }

    setMenuCoords({
      top: rect.bottom + 4,
      left: Math.max(12, targetLeft),
    });
  }, []);

  // Free mouse wheel horizontal scrolling
  const handleWheel = (e: React.WheelEvent) => {
    const el = scrollContainerRef.current;
    if (!el) return;

    if (el.scrollWidth > el.clientWidth) {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta !== 0) {
        el.scrollLeft += delta;
        if (openMenu) updateMenuPosition(openMenu, activeNavItem?.subMenus?.length || 2);
      }
    }
  };

  // Free Drag-to-scroll handlers (souris & main)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    setIsDragging(true);
    setHasDraggedFar(false);
    dragInfoRef.current = {
      startX: e.clientX,
      scrollStartLeft: el.scrollLeft,
    };
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = scrollContainerRef.current;
      if (!el) return;

      const deltaX = e.clientX - dragInfoRef.current.startX;
      if (Math.abs(deltaX) > 4) {
        setHasDraggedFar(true);
        if (openMenu) {
          setOpenMenu(null);
          setActiveNavItem(null);
        }
      }

      el.scrollLeft = dragInfoRef.current.scrollStartLeft - deltaX;
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setTimeout(() => {
        setHasDraggedFar(false);
      }, 60);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, openMenu]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const handleScroll = () => {
      if (openMenu) {
        updateMenuPosition(openMenu, activeNavItem?.subMenus?.length || 2);
      }
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
    };
  }, [openMenu, activeNavItem, updateMenuPosition]);

  // Hover & Open handlers with graceful debounce
  const handleItemMouseEnter = (navItem: NavItem) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsHover(navItem.id);
    if (navItem.subMenus && navItem.subMenus.length > 0) {
      setOpenMenu(navItem.label);
      setActiveNavItem(navItem);
      updateMenuPosition(navItem.label, navItem.subMenus.length);
    } else {
      setOpenMenu(null);
      setActiveNavItem(null);
    }
  };

  const handleItemMouseLeave = () => {
    setIsHover(null);
    closeTimeoutRef.current = setTimeout(() => {
      setOpenMenu(null);
      setActiveNavItem(null);
    }, 180);
  };

  const handleMenuMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  };

  const handleMenuMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setOpenMenu(null);
      setActiveNavItem(null);
    }, 180);
  };

  // Bascule verticale : si le menu déborde sous le bord bas du viewport, on
  // l'ouvre au-dessus du déclencheur ; s'il est plus grand que l'écran, on le
  // plaque en haut avec hauteur plafonnée (scroll interne).
  useLayoutEffect(() => {
    if (!openMenu || !menuCoords) return;
    const el = dropdownRef.current;
    const trigger = buttonRefs.current[openMenu];
    if (!el || !trigger) return;
    const margin = 16;
    const rect = el.getBoundingClientRect();
    if (rect.bottom <= window.innerHeight - margin) return;
    const triggerRect = trigger.getBoundingClientRect();
    const aboveTop = triggerRect.top - rect.height - 4;
    const nextTop = aboveTop >= margin ? aboveTop : Math.max(margin, window.innerHeight - rect.height - margin);
    if (Math.abs(nextTop - menuCoords.top) > 1) {
      setMenuCoords((current) => (current ? { ...current, top: nextTop } : current));
    }
  }, [openMenu, menuCoords]);

  // Outside click listener to dismiss dropdown
  useEffect(() => {
    const handlePointerDownOutside = (e: MouseEvent) => {
      if (!openMenu) return;
      const target = e.target as Node;
      if (dropdownRef.current && dropdownRef.current.contains(target)) return;

      const activeBtn = openMenu ? buttonRefs.current[openMenu] : null;
      if (activeBtn && activeBtn.contains(target)) return;

      setOpenMenu(null);
      setActiveNavItem(null);
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [openMenu]);

  return (
    <div className="relative w-full max-w-full flex items-center justify-start overflow-hidden select-none">
      {/* Conteneur défilable et glissable */}
      <div
        ref={scrollContainerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        className={`w-full flex items-center space-x-1 sm:space-x-1.5 overflow-x-auto no-scrollbar py-0.5 px-0.5 touch-pan-x ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <motion.ul layout className="relative flex items-center space-x-1 sm:space-x-1.5 shrink-0">
          <AnimatePresence mode="popLayout">
            {navItems.map((navItem) => {
              const isItemHovered = isHover === navItem.id || openMenu === navItem.label;
              const hasSubMenus = Boolean(navItem.subMenus && navItem.subMenus.length > 0);

              return (
                <motion.li
                  key={`${navItem.id}-${navItem.label}`}
                  layout
                  initial={{ opacity: 0, y: -3, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 3, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="relative shrink-0"
                  onMouseEnter={() => handleItemMouseEnter(navItem)}
                  onMouseLeave={handleItemMouseLeave}
                >
                  {' '}
                  <button
                    ref={(el) => {
                      buttonRefs.current[navItem.label] = el;
                    }}
                    type="button"
                    className="text-xs sm:text-sm py-1 sm:py-1.5 px-2.5 sm:px-3 flex cursor-pointer group transition-colors duration-200 items-center justify-center gap-1.5 text-(--foreground) hover:text-(--foreground) relative font-medium select-none rounded-lg whitespace-nowrap shrink-0"
                    onClick={(e) => {
                      if (hasDraggedFar) {
                        e.preventDefault();
                        return;
                      }
                      if (hasSubMenus) {
                        if (openMenu === navItem.label) {
                          setOpenMenu(null);
                          setActiveNavItem(null);
                        } else {
                          setOpenMenu(navItem.label);
                          setActiveNavItem(navItem);
                          updateMenuPosition(navItem.label, navItem.subMenus?.length || 2);
                        }
                      }
                      if (navItem.onClick) navItem.onClick();
                    }}
                  >
                    {' '}
                    <RandomLetterSwap
                      label={navItem.label}
                      forceHover={isItemHovered}
                      disableDefaultNavigation={true}
                      className="relative z-10 whitespace-nowrap text-(--foreground) group-hover:text-(--foreground) font-medium text-xs sm:text-sm tracking-tight"
                      staggerDuration={0.02}
                      transition={{ duration: 0.5, type: 'spring' }}
                    />{' '}
                    {hasSubMenus && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-(--muted-foreground) group-hover:text-(--foreground) duration-200 transition-transform relative z-10 shrink-0 ${
                          openMenu === navItem.label ? 'rotate-180 text-(--primary)' : ''
                        }`}
                      />
                    )}{' '}
                    {isItemHovered && (
                      <motion.div
                        layoutId="hover-bg-intranet"
                        className="absolute inset-0 size-full bg-muted rounded-lg"
                        transition={{ duration: 0.15 }}
                      />
                    )}{' '}
                  </button>{' '}
                </motion.li>
              );
            })}{' '}
          </AnimatePresence>{' '}
        </motion.ul>{' '}
      </div>{' '}
      {/* Floating SubMenu rendered via Portal in pure Glassmorphism, ultra-compact */}{' '}
      {typeof document !== 'undefined' && activeNavItem && activeNavItem.subMenus && openMenu && menuCoords && (
        <OverlayPortal
          container=".egen-modals-container"
          onClose={() => {
            setOpenMenu(null);
            setActiveNavItem(null);
          }}
        >
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: `${menuCoords.top}px`,
              left: `${menuCoords.left}px`,
              maxHeight: 'calc(100vh - 32px)',
              overflowY: 'auto',
            }}
            onMouseEnter={handleMenuMouseEnter}
            onMouseLeave={handleMenuMouseLeave}
            className="w-auto"
          >
            {/* Mega-menu : une colonne StaggeredDropdown (panneau seul) par NavSubMenu —
                même animation en cascade et rendu d'options que le fil d'Ariane.
                Le portal fixe, les coords et l'intention de survol restent gérés ici. */}
            <div className="flex items-start gap-2.5 sm:gap-3.5">
              {activeNavItem.subMenus.map((sub, idx) => (
                <StaggeredDropdown
                  key={`${idx}-${sub.title}`}
                  panelOnly
                  defaultOpen
                  header={sub.title || undefined}
                  renderPanel={(content: React.ReactNode) => (
                    <Card
                      variant="glass"
                      padding="xs"
                      gap="none"
                      className="w-auto min-w-[130px] max-w-[185px] max-h-[60vh] overflow-y-auto"
                    >
                      {content}
                    </Card>
                  )}
                  items={sub.items.map((item, itemIdx) => ({
                    key: item.entryName ?? `${item.label}-${itemIdx}`,
                    label: item.label,
                    description: item.description,
                    icon: item.icon,
                    onSelect: () => {
                      item.onClick?.();
                      setOpenMenu(null);
                      setActiveNavItem(null);
                    },
                  }))}
                />
              ))}
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
