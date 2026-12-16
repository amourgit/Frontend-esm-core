import React, { createContext, useContext, useMemo } from 'react';
import { getDimensionContextStore } from '@egen-civitas/esm-dimensions';
import { useStore } from '@egen-civitas/esm-react-utils';
import { translateModule, useModuleTranslations } from '@egen/ui-kit/internal';
import { type NavItem } from '../components/shell/DropdownNavigation';
import { useSlotNavEntries } from '../hooks/useSlotNavEntries';
import { buildNavItemsFromSlot } from '../utils/buildNavItemsFromSlot';

// =============================================================================
//  NAVIGATION DU CONTEXTE ACTIF
//
//  Le framework ne livre sur `topbar-nav-slot` que les entrées visibles dans le contexte de dimensions actif : la TopBar
//  ne filtre rien et ne connaît aucune dimension. `contextId` (instance active du premier template) n'est transmis qu'aux
//  comportements de clic déclarés par les apps.
// =============================================================================

interface NavigationContextType {
  navItems: NavItem[];
  contextId: string;
  /** Noms des instances actives, dans l'ordre de la hiérarchie. */
  contextLabel: string;
}

const NavigationContext = createContext<NavigationContextType | null>(null);

export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const slotEntries = useSlotNavEntries();
  // Charge les traductions des apps déclarantes et recalcule les libellés quand elles arrivent ou que la langue change.
  const translations = useModuleTranslations(slotEntries.map((entry) => entry.moduleName));
  const { templates, instances, selection } = useStore(getDimensionContextStore());
  const contextId = selection[templates[0]?.id] ?? '';

  const contextLabel = templates
    .map((template) => instances.find((instance) => instance.id === selection[template.id])?.name)
    .filter(Boolean)
    .join(' · ');

  const value = useMemo(
    () => ({
      navItems: buildNavItemsFromSlot(slotEntries, translateModule),
      contextId,
      contextLabel,
    }),
    [slotEntries, contextId, contextLabel, translations],
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigationContext() {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigationContext must be used within a NavigationProvider');
  }
  return context;
}
