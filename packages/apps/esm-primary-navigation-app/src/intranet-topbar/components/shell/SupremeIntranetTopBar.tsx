import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useIsDesktop, useIsMobile } from '../../hooks/useMediaQuery';
import { TopBarLevels, TopBarUiProvider, type TopBarUi } from '../../kit';
import { useConfig } from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../../../config-schema';

// =============================================================================
//  TOPBAR — hôte
//
//  Ne contient AUCUN élément : il porte l'état d'interface partagé (panneau ouvert, recherche, taille d'écran),
//  la navigation, et délègue la pile de niveaux à <TopBarLevels> (régions imbriquées issues de la composition). Tout ce qui s'affiche vient d'extensions d'apps attachées au slot `topbar-slot`.
//  Contrat : kit/placement.ts (apps), kit/composition/ (organisation), kit/layout-store.ts (règles d'app).
// =============================================================================
export function SupremeIntranetTopBar() {
  const config = useConfig<ConfigSchema>();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const isMobile = useIsMobile();
  const isDesktop = useIsDesktop();
  const menuRef = useRef<HTMLDivElement>(null);

  // Clic à l'extérieur : ferme panneaux et recherche
  useEffect(() => {
    function onDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const ui = useMemo<TopBarUi>(
    () => ({
      activeMenu,
      isActivePanel: (name) => activeMenu === name,
      togglePanel: (name) => {
        setActiveMenu((prev) => (prev === name ? null : name));
      },
      hidePanel: (name) => () => setActiveMenu((prev) => (prev === name ? null : prev)),
      closePanels: () => setActiveMenu(null),
      searchOpen,
      setSearchOpen,
      isMobile,
      isDesktop,
    }),
    [activeMenu, searchOpen, isMobile, isDesktop],
  );

  return (
    <div
      ref={menuRef}
      className="w-full shrink-0 z-50 select-none relative font-sans text-(--foreground) overflow-visible bg-transparent"
    >
      <TopBarUiProvider value={ui}>
        <header className="w-full bg-transparent transition-colors overflow-visible flex flex-col">
          {/* Pile de niveaux (1…N) : nombre et contenu déduits des éléments, extensions et de `topbar.levels` */}
          <TopBarLevels
            config={config.topbar?.levels}
            layout={config.topbar?.layout}
            customizable={config.topbar?.customizable}
            dragShortcut={config.topbar?.dragShortcut}
            dateRules={config.topbar?.announcements}
          />
        </header>
      </TopBarUiProvider>
    </div>
  );
}
