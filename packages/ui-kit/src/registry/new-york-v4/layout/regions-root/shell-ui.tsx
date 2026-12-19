/** @module @category Layout */
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useMediaQuery } from './use-media-query';

/**
 * État d'interface partagé par les éléments posés dans l'arbre (menus ouverts, recherche, taille d'écran). Transmis
 * à chaque extension placée comme `state` : leurs composants lisent `togglePanel`, `isActivePanel`, etc.
 */
export interface ShellUi {
  activeMenu: string | null;
  isActivePanel: (name: string) => boolean;
  togglePanel: (name: string) => void;
  hidePanel: (name: string) => () => void;
  closePanels: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  isMobile: boolean;
  isDesktop: boolean;
}

const ShellUiContext = createContext<ShellUi | null>(null);

export const ShellUiProvider: React.FC<{ value: ShellUi; children: React.ReactNode }> = ({ value, children }) => (
  <ShellUiContext.Provider value={value}>{children}</ShellUiContext.Provider>
);

export function useShellUi(): ShellUi {
  const ctx = useContext(ShellUiContext);
  if (!ctx) throw new Error('useShellUi doit être utilisé dans <RegionsRoot>.');
  return ctx;
}

/** Un clic hors de tout élément posé dans l'arbre (hors pages) referme menus et recherche.
 *  `[data-overlay-portal]` : les panneaux portalés (menus de topbar…) vivent hors du DOM de
 *  leur élément mais restent « inside » — sinon leur propre contenu fermerait le menu au mousedown. */
const INSIDE_ELEMENT = "[data-element-id]:not([data-element-id^='page:']), [data-overlay-portal]";

export function useShellUiState(): ShellUi {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const isMobile = !useMediaQuery('(min-width: 640px)');
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (!(event.target as Element | null)?.closest?.(INSIDE_ELEMENT)) {
        setActiveMenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  return useMemo(
    () => ({
      activeMenu,
      isActivePanel: (name) => activeMenu === name,
      togglePanel: (name) => setActiveMenu((previous) => (previous === name ? null : name)),
      hidePanel: (name) => () => setActiveMenu((previous) => (previous === name ? null : previous)),
      closePanels: () => setActiveMenu(null),
      searchOpen,
      setSearchOpen,
      isMobile,
      isDesktop,
    }),
    [activeMenu, searchOpen, isMobile, isDesktop],
  );
}
