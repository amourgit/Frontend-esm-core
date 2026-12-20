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
  positionOfGroupRegion,
  proposedOpenMode,
  railLayoutStore,
  type RailLayoutState,
  type RailOpenMode,
  type RailPosition,
} from './rail-layout';
import {
  emptyRailIndex,
  isEngineRestricted,
  proposedGroupName,
  proposedSide,
  railIndexStore,
  readVisibility,
  type RailIndex,
} from './rail-regions';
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
  /** Emplacement courant : le groupe où l'arbre de régions a placé l'option (la proposition tant qu'elle n'y est pas). */
  position: RailPosition;
  /**
   * Visible pour le moteur de régions (`meta.visibility` : règle, dimensions, masquage). Une option non disponible garde son
   * élément de rail (le moteur le masque, le mode édition le montre) mais n'ouvre plus sa zone.
   */
  available: boolean;
  /** Région de groupe qui contient l'option, ou `null` tant que l'arbre ne l'a pas placée dans un groupe. */
  groupId: string | null;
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
  /** Index des rails dans l'arbre de régions : où chaque option est réellement placée. */
  index: RailIndex = emptyRailIndex(),
): { tools: Map<string, ToolWindow>; list: ToolWindow[] } {
  const seen = new Set<string>();
  const ranked: Array<{ tool: ToolWindow; rank: number; index: number }> = [];
  let position = 0;
  for (const slot of SLOT_ANCHORS) {
    for (const extension of declared[slot] ?? []) {
      const at = position++;
      if (!isToolWindowMeta(extension.meta) || seen.has(extension.name)) continue;
      const meta = extension.meta;
      if (!isVisible(slot, extension, meta)) continue;
      seen.add(extension.name);
      const proposed: RailPosition = {
        rail: proposedSide(slot, meta.rail),
        group: proposedGroupName(slot, (meta as { group?: unknown }).group),
      };
      const groupId = index.groupOf[extension.name] ?? null;
      const current = positionOfGroupRegion(groupId ?? undefined) ?? proposed;
      const { zone, source: zoneSource } = resolveOpening({
        id: extension.name,
        position: current,
        groupId,
        proposal: readOpeningProposal(meta),
        opening,
      });
      const available = !isEngineRestricted(readVisibility(meta)) || index.present.includes(extension.name);
      const proposedMode = proposedOpenMode(meta);
      const openMode = layout.modes[extension.name] ?? proposedMode;
      ranked.push({
        rank: meta.order ?? at,
        index: at,
        tool: {
          id: extension.name,
          moduleName: extension.moduleName,
          meta,
          slot,
          proposed,
          position: current,
          groupId,
          available,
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
  const list = ranked.map(({ tool }) => tool);
  return { tools: new Map(list.map((tool) => [tool.id, tool])), list };
}

/**
 * Visibilité d'une fenêtre d'outils : elle dépend de sa **déclaration**, pas de son emplacement. Déclarée sur le
 * rail droit : toujours visible (global). Ailleurs : visible si son app est montée ou si elle déclare `meta.global`.
 */
function visibleFor(activeModules: ReadonlySet<string>) {
  return (slot: ToolWindowAnchor, extension: Declared, meta: ToolWindowMeta) =>
    // `visibility.requiresActiveApp` (règles des régions) l'emporte sur la proposition `meta.global`.
    !(readVisibility(meta)?.requiresActiveApp ?? (slot !== 'right' && meta.global !== true)) ||
    activeModules.has(extension.moduleName);
}

/** Toutes les fenêtres d'outils visibles, avec leur place dans l'arbre de régions et la zone qu'elles ouvrent. */
export function useRailLayout() {
  const left = useAssignedExtensions(TOOL_WINDOW_SLOTS.left);
  const right = useAssignedExtensions(TOOL_WINDOW_SLOTS.right);
  const bottom = useAssignedExtensions(TOOL_WINDOW_SLOTS.bottom);
  const activeModules = useActiveAppModules();
  const { modes } = useStore(railLayoutStore);
  const { options: openingOptions, groups: openingGroups } = useStore(zoneOpeningStore);
  const { groups: indexGroups, groupOf, present } = useStore(railIndexStore);
  // Nouvelle liste à chaque (re)chargement de traductions : les boutons mémorisés relisent alors leur titre.
  const translations = useModuleTranslations([...left, ...right, ...bottom].map((extension) => extension.moduleName));
  return useMemo(
    () =>
      buildToolWindows(
        { left, right, bottom },
        { modes },
        visibleFor(activeModules),
        { options: openingOptions, groups: openingGroups },
        { groups: indexGroups, groupOf, present },
      ),
    [
      left,
      right,
      bottom,
      activeModules,
      modes,
      openingOptions,
      openingGroups,
      indexGroups,
      groupOf,
      present,
      translations,
    ],
  );
}

/** Fenêtres d'outils qui s'ouvrent dans la zone `anchor`, dans l'ordre de leurs déclarations. */
export function useToolWindows(anchor: ToolWindowAnchor): ToolWindow[] {
  const { list } = useRailLayout();
  return useMemo(() => list.filter((tool) => tool.available && tool.zone === anchor), [list, anchor]);
}

/**
 * Résolution hors React (actions du store, appels d'une app) : fenêtre d'outils `id` placée selon l'arbre de régions
 * courant, sans filtre de visibilité. `undefined` si aucune app ne la déclare (encore).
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
  return buildToolWindows(
    declared,
    railLayoutStore.getState(),
    undefined,
    zoneOpeningStore.getState(),
    railIndexStore.getState(),
  ).tools.get(id);
}
