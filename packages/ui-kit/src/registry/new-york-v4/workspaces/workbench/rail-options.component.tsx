import React, { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { RegionItem, useEditMode, useRegions, type RegionsDocument } from '@egen-civitas/esm-regions';
import { isSafeToolWindowIconUrl } from '@egen-civitas/esm-extensions';
import { useStore } from '@egen-civitas/esm-react-utils';
import { getGlobalStore } from '@egen-civitas/esm-state';
import { registerRegionContributor } from '../../lib/region-contributors';
import { RailContextMenu, type RailMenuAnchor, type RailMenuTarget } from './rail-context-menu.component';
import {
  groupName,
  indexRails,
  isRailGroupRegion,
  optionElementId,
  proposedGroupRegion,
  railIndexStore,
  RAIL_REGION_IDS,
  railSideOfRegion,
  readVisibility,
  sameRailIndex,
  type IndexedNode,
} from './rail-regions';
import { resolveWorkbenchIcon } from './workbench-icons';
import { toolWindowTitle, useRailLayout, type ToolWindow } from './use-tool-windows';
import {
  getOpenCompartments,
  syncOpenToolWindows,
  toggleCompartment,
  toggleToolWindow,
  workbenchStore,
  type SideAnchor,
} from './workbench.store';
import { formatToolWindowBadge, workbenchBadgeStore } from './workbench-badges';
import styles from './workbench.module.css';

/**
 * Les options de rail dans l'arbre de régions : chaque option est un **élément** de la région de son groupe
 * (`page.rail-gauche.groupe.haut`…), placé et déplacé par le moteur de régions. Ce composant vit dans le fournisseur
 * de régions du shell. Il ne place rien : il pose les éléments, indexe l'arbre pour la configuration d'ouverture de
 * zones (`rail-regions.ts`) et affiche le menu du clic droit (option ou groupe), en mode édition.
 */

type MenuState = { target: RailMenuTarget; anchor: RailMenuAnchor } | null;
const railMenuStore = getGlobalStore<{ menu: MenuState }>('workbench-rail-menu', { menu: null });
const openMenu = (menu: NonNullable<MenuState>) => railMenuStore.setState({ menu });
const closeMenu = () => railMenuStore.setState({ menu: null });

/** Bouton d'une option : icône (ou initiale), pastille, ouverture de sa zone au clic, menu au clic droit. */
const RailButton = React.memo(function RailButton({ tool }: { tool: ToolWindow }) {
  const title = toolWindowTitle(tool);
  const Icon = resolveWorkbenchIcon(tool.meta.icon);
  const iconUrl = isSafeToolWindowIconUrl(tool.meta.iconUrl) ? tool.meta.iconUrl : undefined;
  // NB : `useStore` retourne l'état étalé (clé = id de fenêtre d'outils).
  const badge = useStore(workbenchBadgeStore)[tool.id];
  const state = useStore(workbenchStore);
  const editing = useEditMode();
  const active = tool.compartment
    ? getOpenCompartments(tool.zone as SideAnchor, state).includes(tool.id)
    : state.active[tool.zone] === tool.id;

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      data-active={active}
      data-rail-option={tool.id}
      className={styles.railButton}
      onClick={() => {
        // Compartiment propre : s'ouvre/se ferme sans toucher au compartiment par défaut de la zone.
        if (tool.compartment) toggleCompartment(tool.zone as SideAnchor, tool.id);
        else toggleToolWindow(tool.zone, tool.id);
      }}
      onContextMenu={(event) => {
        if (!editing) return;
        event.preventDefault();
        // Le menu se cale sur le bouton (pas sur le pointeur) : même placement à la souris et au clavier.
        const { top, bottom, left, right } = event.currentTarget.getBoundingClientRect();
        openMenu({ target: { kind: 'tool', tool }, anchor: { top, bottom, left, right } });
      }}
    >
      {iconUrl ? (
        <span
          aria-hidden="true"
          className={styles.railIconMask}
          style={{ '--egen-rail-icon': `url("${iconUrl.replace(/"/g, '%22')}")` } as CSSProperties}
        />
      ) : Icon ? (
        <Icon size={18} aria-hidden="true" />
      ) : (
        <span aria-hidden="true">{title.charAt(0).toUpperCase()}</span>
      )}
      {badge !== undefined && (
        <span className={styles.railBadge} data-testid={`workbench-badge-${tool.id}`}>
          {formatToolWindowBadge(badge)}
        </span>
      )}
    </button>
  );
});

/** `meta.visibility` devient la visibilité par défaut de l'élément : le moteur de régions l'évalue et les couches la remplacent. */
function visibilitySettings(tool: ToolWindow) {
  const visibility = readVisibility(tool.meta);
  return visibility ? { visibility } : undefined;
}

/** Publie l'index des rails (groupes et groupe de chaque option) à chaque changement de l'arbre. */
function RailIndexer() {
  const { tree } = useRegions();
  useEffect(() => {
    const next = indexRails(tree.roots as unknown as readonly IndexedNode[]);
    if (!sameRailIndex(next, railIndexStore.getState())) railIndexStore.setState(next, true);
  }, [tree]);
  return null;
}

/** Les groupes nommés par `meta.group` existent même si aucune app n'a déclaré leur région : proposition de rang bas. */
function useProposedGroupRegions(list: readonly ToolWindow[]) {
  const { system } = useRegions();
  const document = useMemo(() => {
    const regions: NonNullable<RegionsDocument['regions']> = {};
    for (const tool of list) {
      const id = proposedGroupRegion(tool.slot, tool.meta);
      const side = railSideOfRegion(id)!;
      regions[id] = {
        parent: RAIL_REGION_IDS[side],
        order: 50,
        layout: { mode: 'flex', direction: 'column', align: 'center', gap: '0.25rem' },
      };
    }
    return JSON.stringify({ regions });
  }, [list]);
  useEffect(() => system.propose('rails:groups', JSON.parse(document) as RegionsDocument, -20), [system, document]);
}

/** Clic droit sur un groupe (hors d'un bouton), en mode édition : règle la zone que le groupe ouvre. */
function useGroupContextMenu(list: readonly ToolWindow[]) {
  const editing = useEditMode();
  const onContextMenu = useCallback(
    (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!editing || !target || target.closest('button, [data-region-editor-ui]')) return;
      const region = target.closest<HTMLElement>('[data-region-id]');
      const id = region?.dataset.regionId;
      if (!id || !isRailGroupRegion(id)) return;
      event.preventDefault();
      const { clientX: x, clientY: y } = event;
      openMenu({
        target: {
          kind: 'group',
          key: id,
          label: `Groupe : ${groupName(id)}`,
          tools: list.filter((tool) => tool.groupId === id),
        },
        anchor: { top: y, bottom: y, left: x, right: x },
      });
    },
    [editing, list],
  );
  useEffect(() => {
    document.addEventListener('contextmenu', onContextMenu);
    return () => document.removeEventListener('contextmenu', onContextMenu);
  }, [onContextMenu]);
}

/** À poser une fois dans le fournisseur de régions : options, index des rails et menus. */
export function RailOptionElements() {
  const { list } = useRailLayout();
  const { menu } = useStore(railMenuStore);
  useProposedGroupRegions(list);
  useGroupContextMenu(list);

  // Une option déjà ouverte suit sa zone quand l'arbre ou la configuration la change.
  const signature = list.map((tool) => `${tool.id}:${tool.zone}:${tool.openMode}`).join('|');
  useEffect(() => syncOpenToolWindows(list), [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  // La barre se ferme avec Échap ou quand le menu n'a plus de cible (option retirée).
  const target = useMemo(() => {
    if (!menu) return null;
    if (menu.target.kind === 'tool') {
      const fresh = list.find((tool) => tool.id === (menu.target as { tool: ToolWindow }).tool.id);
      return fresh ? { ...menu, target: { kind: 'tool' as const, tool: fresh } } : null;
    }
    return menu;
  }, [menu, list]);

  return (
    <>
      <RailIndexer />
      {list.map((tool, index) => (
        <RegionItem
          key={tool.id}
          id={optionElementId(tool.id)}
          region={proposedGroupRegion(tool.slot, tool.meta)}
          order={(index + 1) * 10}
          label={toolWindowTitle(tool)}
          settings={visibilitySettings(tool)}
        >
          <RailButton tool={tool} />
        </RegionItem>
      ))}
      {target && <RailContextMenu target={target.target} anchor={target.anchor} onClose={closeMenu} />}
    </>
  );
}

// `RegionsRoot` (couche `layout`) ne peut pas importer ce module (`workspaces`) : on s'enregistre comme
// contribution de l'arbre, rendue par le fournisseur de régions — voir `lib/region-contributors`.
registerRegionContributor(RailOptionElements);
