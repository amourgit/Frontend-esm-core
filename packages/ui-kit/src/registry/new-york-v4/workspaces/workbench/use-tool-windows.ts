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
import { translateModule, useModuleTranslations } from '../../lib/module-translations';
import { useActiveAppModules } from '../../lib/active-app-modules';
import {
  proposedOpenMode,
  proposedRailPosition,
  railLayoutStore,
  RAIL_GROUP_KEYS,
  partitionByOpening,
  railGroupKey,
  resolveRailGroups,
  type RailGroupKey,
  type RailLayoutState,
  type RailOpenMode,
  type RailPosition,
} from './rail-layout';
import { useRailGroupKeys } from './rail-groups';
import {
  emptyZoneOpening,
  readOpeningProposal,
  resolveOpening,
  zoneOpeningStore,
  type OpeningSource,
  type ZoneOpeningState,
  type ZoneTarget,
} from './zone-opening';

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
  /** Zone ouverte par la fenêtre : voir `resolveOpening` (choix utilisateur, configuration de l'app, position). */
  zone: ToolWindowAnchor;
  /** D'où vient `zone` : choix pour l'option, choix pour son groupe, configuration de l'app ou position. */
  zoneSource: OpeningSource;
  /** Choix de l'utilisateur pour cette option seule, ou `null`. */
  zoneOverride: ZoneTarget | null;
  /** Mode d'ouverture proposé par l'app (`meta.compartment`). */
  proposedMode: RailOpenMode;
  /** Mode d'ouverture courant (proposition, ou choix de l'utilisateur) ; mémorisé même en zone basse. */
  openMode: RailOpenMode;
  /**
   * Hauteurs du compartiment propre quand la fenêtre s'ouvre en mode séparé dans une zone latérale, ou `null` :
   * elle s'affiche dans le compartiment par défaut de la zone (toujours le cas dans la zone basse).
   */
  compartment: ResolvedToolWindowCompartment | null;
}

/** Titre affiché (traduit si `titleKey` a une traduction dans le module de l'app). */
export function toolWindowTitle({ moduleName, meta }: Pick<ToolWindow, 'moduleName' | 'meta'>): string {
  return translateModule(moduleName, meta.titleKey, meta.title);
}

const SLOT_ANCHORS: readonly ToolWindowAnchor[] = ['left', 'right', 'bottom'];

interface Declared {
  name: string;
  moduleName: string;
  meta: unknown;
}

/** Hauteurs du compartiment propre : celles déclarées par l'app, sinon les hauteurs par défaut (choix utilisateur). */
function separateCompartment(meta: ToolWindowMeta): ResolvedToolWindowCompartment {
  return getToolWindowCompartment(meta) ?? getToolWindowCompartment({ compartment: {} })!;
}

/**
 * Construit toutes les fenêtres d'outils déclarées (les trois slots de rail), placées selon la disposition.
 * Ordre de base : `meta.order`, puis ordre du slot ; un nom déclaré dans plusieurs slots n'est gardé qu'une fois.
 */
export function buildToolWindows(
  declared: Readonly<Record<ToolWindowAnchor, readonly Declared[]>>,
  layout: RailLayoutState,
  isVisible: (slot: ToolWindowAnchor, extension: Declared, meta: ToolWindowMeta) => boolean = () => true,
  opening: ZoneOpeningState = emptyZoneOpening(),
  /** Groupes de rail déclarés (`registerRailGroup`), présents même sans option. */
  declaredGroups: readonly RailGroupKey[] = [],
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
      const { zone, source: zoneSource } = resolveOpening({
        id: extension.name,
        position: current,
        groupKey: railGroupKey(current),
        proposal: readOpeningProposal(meta),
        opening,
      });
      const proposedMode = proposedOpenMode(meta);
      const openMode = layout.modes[extension.name] ?? proposedMode;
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
          zoneSource,
          zoneOverride: opening.options[extension.name] ?? null,
          proposedMode,
          openMode,
          compartment: zone === 'bottom' || openMode === 'default' ? null : separateCompartment(meta),
        },
      });
    }
  }
  ranked.sort((a, b) => a.rank - b.rank || a.index - b.index);
  const tools = new Map(ranked.map(({ tool }) => [tool.id, tool]));
  const ids = resolveRailGroups(
    ranked.map(({ tool }) => ({ id: tool.id, proposed: tool.proposed })),
    layout,
    declaredGroups,
  );
  // Dans chaque groupe : zone par défaut d'abord, compartiments séparés ensuite (séparés visuellement par le rail).
  const pick = (key: RailGroupKey) =>
    partitionByOpening(ids[key], (id) => tools.get(id)!.compartment !== null).map((id) => tools.get(id)!);
  const groups = Object.fromEntries(
    (Object.keys(ids) as RailGroupKey[]).map((key) => [key, pick(key)]),
  ) as Record<RailGroupKey, ToolWindow[]>;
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
  const declaredGroupKeys = useRailGroupKeys();
  const { options: openingOptions, groups: openingGroups } = useStore(zoneOpeningStore);
  const { placements, modes, order } = layout;
  // Nouvelle liste à chaque (re)chargement de traductions : les boutons mémorisés relisent alors leur titre.
  const translations = useModuleTranslations([...left, ...right, ...bottom].map((extension) => extension.moduleName));
  return useMemo(
    () => buildToolWindows({ left, right, bottom }, { placements, modes, order }, visibleFor(activeModules), {
        options: openingOptions,
        groups: openingGroups,
      }, declaredGroupKeys),
    [left, right, bottom, activeModules, placements, modes, order, openingOptions, openingGroups, declaredGroupKeys, translations],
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
  return buildToolWindows(declared, railLayoutStore.getState(), undefined, zoneOpeningStore.getState()).tools.get(id);
}
