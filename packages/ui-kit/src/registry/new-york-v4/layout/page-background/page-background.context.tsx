/** @category Page Background */
import React, { useMemo, useSyncExternalStore } from 'react';
import type { PageBackgroundProps } from './page-background.component';
import {
  pageBackgroundStore,
  selectPageBackground,
  setGlobalPageBackground,
  type PageBackgroundLevel,
} from './page-background.store';

interface PageBackgroundContextValue {
  config: PageBackgroundProps | null;
  setPageBackground: (config: PageBackgroundProps | null) => void;
}

/**
 * @deprecated N'a plus aucun effet : l'état de l'arrière-plan est désormais un
 * store global (`@egen-civitas/esm-state`), partagé entre toutes les racines
 * React des apps. Le shell monte l'unique `<GlobalPageBackground>` ; une app
 * n'a plus qu'à utiliser `<PageBackground>`. Conservé pour compatibilité :
 * il se contente de rendre ses enfants.
 */
export function PageBackgroundProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/**
 * Accès direct au gestionnaire d'arrière-plan global. Utilisé en interne par
 * `<GlobalPageBackground>` ; à réserver aux cas où le composant déclaratif
 * `<PageBackground>` ne suffit pas.
 */
export function usePageBackground(level?: PageBackgroundLevel): PageBackgroundContextValue {
  const select = () => {
    const state = pageBackgroundStore.getState();
    return level ? selectPageBackground(state, level) : state.config;
  };
  const config = useSyncExternalStore(pageBackgroundStore.subscribe, select, select);
  return useMemo(() => ({ config, setPageBackground: setGlobalPageBackground }), [config]);
}
