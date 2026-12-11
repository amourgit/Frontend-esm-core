import { useMemo } from 'react';
import {
  getAssignedExtensions,
  getToolWindowCompartment,
  isToolWindowMeta,
  type ResolvedToolWindowCompartment,
  TOOL_WINDOW_SLOTS,
  type ToolWindowAnchor,
  type ToolWindowMeta,
} from '@egen-civitas/esm-extensions';
import { useAssignedExtensions, useStore } from '@egen-civitas/esm-react-utils';
import { translateFrom } from '@egen-civitas/esm-translations';
import { useActiveAppModules } from '../../lib/active-app-modules';
import {
  proposedRailPosition,
  railLayoutStore,
  RAIL_GROUP_KEYS,
  resolveRailGroups,
  zoneForPosition,
  type RailGroupKey,
  type RailLayoutState,
  type RailPosition,
} from './rail-layout';

export interface ToolWindow {
  /** Nom de l'extension : identifiant de la fenêtre d'outils. */
  id: string;
  moduleName: string;
  meta: ToolWindowMeta;
  /** Zone du slot où l'app a **déclaré** la fenêtre : c'est ce slot qui rend son contenu, où qu'elle soit placée. */
  slot: ToolWindowAnchor;
  /** Emplacement proposé par l'app (déduit de sa déclaration). */
  proposed: RailPosition;
  /** Emplacement courant (proposition, ou choix de l'utilisateur). */
  position: RailPosition;
  /** Zone ouverte par la fenêtre, déduite de `position`. */
  zone: ToolWindowAnchor;
  /**
   * Hauteurs du compartiment propre demandé par la fenêtre quand elle s'ouvre dans une zone latérale, ou `null` :
   * elle s'affiche dans le compartiment par défaut de la zone (toujours le cas dans la zone basse).
   */
  compartment: ResolvedToolWindowCompartment | null;
}

/** Titre affiché (traduit si `titleKey` a une traduction dans le module de l'app). */
export function toolWindowTitle({ moduleName, meta }: Pick<ToolWindow, 'moduleName' | 'meta'>): string {
  return meta.titleKey ? translateFrom(moduleName, meta.titleKey, meta.title) : meta.title;
}

const SLOT_ANCHORS: readonly ToolWindowAnchor[] = ['left', 'right', 'bottom'];

interface Declared {
  name: string;
  moduleName: string;
  meta: unknown;
}

/**
 * Construit toutes les fenêtres d'outils déclarées (les trois slots de rail), placées selon la disposition.
 * Ordre de base : `meta.order`, puis ordre du slot ; un nom déclaré dans plusieurs slots n'est gardé qu'une fois.
 */
export function buildToolWindows(
  declared: Readonly<Record<ToolWindowAnchor, readonly Declared[]>>,
  layout: RailLayoutState,
  isVisible: (slot: ToolWindowAnchor, extension: Declared, meta: ToolWindowMeta) => boolean = () => true,
): { tools: Map<string, ToolWindow>; groups: Record<RailGroupKey, ToolWindow[]> } {
  const seen = new Set<string>();
  const ranked: Array<{ tool: ToolWindow; rank: number; index: number }> = [];
  let index = 0;
  for (const slot of SLOT_ANCHORS) {
    for (const extension of declared[slot] ?? []) {
      const position = index++;
      if (!isToolWindowMeta(extension.meta) || seen.has(extension.name)) continue;
      const meta = extension.meta;
      if (!isVisible(slot, extension, meta)) continue;
      seen.add(extension.name);
      const proposed = proposedRailPosition(slot, meta);
      const current = layout.placements[extension.name] ?? proposed;
      const zone = zoneForPosition(current);
      ranked.push({
        rank: meta.order ?? position,
        index: position,
        tool: {
          id: extension.name,
          moduleName: extension.moduleName,
          meta,
          slot,
          proposed,
          position: current,
          zone,
          compartment: zone === 'bottom' ? null : getToolWindowCompartment(meta),
        },
      });
    }
  }
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  const tools = new Map(ranked.map(({ tool }) => [tool.id, tool]));
  const ids = resolveRailGroups(
    ranked.map(({ tool }) => ({ id: tool.id, proposed: tool.proposed })),
    layout,
  );
  const pick = (key: RailGroupKey) => ids[key].map((id) => tools.get(id)!);
  const groups: Record<RailGroupKey, ToolWindow[]> = {
    'left:top': pick('left:top'),
    'left:bottom': pick('left:bottom'),
    'right:top': pick('right:top'),
    'right:bottom': pick('right:bottom'),
  };
  return { tools, groups };
}

/**
 * Visibilité d'une fenêtre d'outils : elle dépend de sa **déclaration**, pas de son emplacement. Déclarée sur le
 * rail droit : toujours visible (global). Ailleurs : visible si son app est montée ou si elle déclare `meta.global`.
 */
function visibleFor(activeModules: ReadonlySet<string>) {
  return (slot: ToolWindowAnchor, extension: Declared, meta: ToolWindowMeta) =>
    slot === 'right' || meta.global === true || activeModules.has(extension.moduleName);
}

/** Toutes les fenêtres d'outils visibles, réparties dans les quatre groupes des rails. */
export function useRailLayout() {
  const left = useAssignedExtensions(TOOL_WINDOW_SLOTS.left);
  const right = useAssignedExtensions(TOOL_WINDOW_SLOTS.right);
  const bottom = useAssignedExtensions(TOOL_WINDOW_SLOTS.bottom);
  const activeModules = useActiveAppModules();
  const layout = useStore(railLayoutStore);
  const { placements, order } = layout;
  return useMemo(
    () => buildToolWindows({ left, right, bottom }, { placements, order }, visibleFor(activeModules)),
    [left, right, bottom, activeModules, placements, order],
  );
}

/**
 * Fenêtres d'outils qui s'ouvrent dans la zone `anchor`, dans l'ordre de leurs rails. Avec `rail` (zone basse),
 * seulement celles portées par ce rail.
 */
export function useToolWindows(anchor: ToolWindowAnchor, rail?: 'left' | 'right'): ToolWindow[] {
  const { groups } = useRailLayout();
  return useMemo(
    () =>
      RAIL_GROUP_KEYS.flatMap((key) => groups[key]).filter(
        (tool) => tool.zone === anchor && (!rail || tool.position.rail === rail),
      ),
    [groups, anchor, rail],
  );
}

/**
 * Résolution hors React (actions du store, appels d'une app) : fenêtre d'outils `id` placée selon la disposition
 * courante, sans filtre de visibilité. `undefined` si aucune app ne la déclare (encore).
 */
export function resolveToolWindow(id: string): ToolWindow | undefined {
  const declared = { left: [], right: [], bottom: [] } as Record<ToolWindowAnchor, Declared[]>;
  for (const slot of SLOT_ANCHORS) {
    try {
      declared[slot] = getAssignedExtensions(TOOL_WINDOW_SLOTS[slot]);
    } catch {
      // slot pas encore enregistré (appel d'une app avant le montage des rails)
    }
  }
  return buildToolWindows(declared, railLayoutStore.getState()).tools.get(id);
}
