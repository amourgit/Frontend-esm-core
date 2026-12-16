import { useTranslation } from 'react-i18next';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  RegionGroup,
  RegionsProvider,
  useConfig,
  useRegions,
  type AssignedExtension,
  type RegionSettings,
} from '@egen-civitas/esm-framework';
import { type ConfigSchema } from '../config-schema';
import { TopBarUiProvider, type TopBarUi } from './context';
import { TOPBAR_PREFIX, TOPBAR_SLOT, useTopBarRegions } from './regions';
import { TransientLevels } from './transient/TransientLevels.component';
import { useActiveAppModules } from './useActiveAppModules';
import { useIsDesktop, useIsMobile } from './useMediaQuery';
import styles from './topbar.module.css';

/** Publie la hauteur réelle de la barre dans `--egen-topnav-height`. */
function useTopNavHeightVariable(ref: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    let frame = 0;
    // Écriture différée : évite « ResizeObserver loop completed with undelivered notifications ».
    const publish = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty('--egen-topnav-height', `${Math.round(element.getBoundingClientRect().height)}px`);
      });
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.style.removeProperty('--egen-topnav-height');
    };
  }, [ref]);
}

/** État d'interface partagé avec les options injectées (reçu en `state`). */
function useUiState(ref: React.RefObject<HTMLDivElement>): TopBarUi {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const isMobile = useIsMobile();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setActiveMenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [ref]);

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

/** En édition, une barre vide n'offre rien à cliquer : ce bouton crée la première région. */
const FirstRegion: React.FC = () => {
  const { system, state, tree, viewport } = useRegions();
  const { t } = useTranslation();
  if (!state.draft || tree.roots.some((node) => node.id.startsWith(TOPBAR_PREFIX))) return null;
  return (
    <button
      type="button"
      data-region-editor-ui=""
      className="m-1 rounded-md border border-dashed border-(--border) px-3 py-1 text-sm"
      onClick={() =>
        system.execute({ type: 'create', id: `${TOPBAR_PREFIX}${Date.now().toString(36)}`, parent: null }, viewport)
      }
    >
      {t('regionAddFirst', '+ New region')}
    </button>
  );
};

/**
 * Barre neutre : aucune zone, aucun niveau, aucun élément figé. Elle affiche les régions `topbar.*` sans parent ;
 * tout le reste se compose à l'écran.
 */
const TopBar: React.FC = () => {
  const config = useConfig<ConfigSchema>().topbar;
  const ref = useRef<HTMLDivElement>(null);
  const ui = useUiState(ref);
  const regions = useTopBarRegions(config);
  const active = useActiveAppModules();
  // Hors édition : l'option d'une app inactive est masquée. L'app le propose (`meta.global`), l'UI a le dernier mot
  // (réglage `visibility.requiresActiveApp`).
  const isAvailable = useCallback(
    (extension: AssignedExtension, settings: RegionSettings) =>
      !(settings.visibility?.requiresActiveApp ?? (extension.meta as { global?: boolean })?.global !== true) ||
      active.has(extension.moduleName),
    [active],
  );
  useTopNavHeightVariable(ref);

  return (
    <div ref={ref} className="relative z-50 w-full shrink-0 font-sans text-(--foreground)">
      <TopBarUiProvider value={ui}>
        <RegionsProvider
          system={regions}
          elementSlot={TOPBAR_SLOT}
          elementState={ui as unknown as Record<string, unknown>}
          isElementAvailable={isAvailable}
          newRegionPrefix={TOPBAR_PREFIX}
          sortChord={config.sortShortcut}
        >
          <header className={styles.bar}>
            <RegionGroup prefix={TOPBAR_PREFIX} />
          </header>
          <FirstRegion />
          <TransientLevels dateRules={config.announcements} />
        </RegionsProvider>
      </TopBarUiProvider>
    </div>
  );
};

export default TopBar;
