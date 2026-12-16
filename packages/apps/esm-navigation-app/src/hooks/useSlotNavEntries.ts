import { useMemo } from 'react';
import { isNavEntryMeta, type NavEntryMeta, TOPBAR_NAV_SLOT, useAssignedExtensions } from '@egen-civitas/esm-framework';

/** Une entrée déclarée sur le slot : le nom de l'extension (routes.json), son module et sa `meta` validée. */
export interface SlotNavEntry {
  /** Nom de l'extension dans `routes.json` : sert de cible à `registerNavBehavior({ entry })`. */
  name: string;
  /** App qui déclare l'entrée : ses libellés (`labelKey`…) se traduisent dans SON espace de noms. */
  moduleName: string;
  meta: NavEntryMeta;
}

/**
 * Entrées de navigation de la TopBar déclarées par toutes les apps (slot neutre `topbar-nav-slot`).
 * Les `meta` invalides sont ignorées (le script `verify:nav` les signale à la compilation).
 */
export function useSlotNavEntries(): SlotNavEntry[] {
  const extensions = useAssignedExtensions(TOPBAR_NAV_SLOT);
  return useMemo(
    () =>
      extensions
        .filter(({ meta }) => isNavEntryMeta(meta))
        .map(({ name, moduleName, meta }) => ({ name, moduleName, meta: meta as NavEntryMeta })),
    [extensions],
  );
}
