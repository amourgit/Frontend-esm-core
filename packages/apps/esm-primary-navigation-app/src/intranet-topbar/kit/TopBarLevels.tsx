import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@egen-civitas/esm-framework';
import { useActiveAppModules } from '../hooks/useActiveAppModules';
import { useTopBarUi } from './context';
import { computeLevels, type TopBarLevelsConfig } from './levels';
import { useTopBarExtensions } from './extensions';
import { isAllowedByRule, useTopBarLayout } from './layout-store';
import { TopBarSlotRegistrar } from './TopBarSlotRegistrar';
import { TransientLevels } from './TransientLevels';
import type { TransientDateRules } from './transient-time';
import type { Command, Kind } from './composition/commands';
import { type Composition, type Device, sanitize } from './composition/model';
import { buildTree, type DiscoveredItem, levelOfItem } from './composition/tree';
import { createCompositionSystem, getCompositionStore } from './composition/system';
import { ItemHosts, type Hosts } from './composition/ItemHosts';
import { LevelView } from './composition/LevelView';
import { Toolbox, type Selection } from './composition/Toolbox';
import { useComposer } from './composition/useComposer';
import { useFlip } from './composition/useFlip';
import { useDragAndDrop } from './composition/useDragAndDrop';
import { registerShortcutActions, useBindings } from './shortcuts/registry';
import { TOPBAR_ACTION_LIST, TOPBAR_ACTIONS } from './shortcuts/topbar-actions';
import { useShortcuts } from './shortcuts/useShortcuts';
import styles from './composition/composition.module.css';

// =============================================================================
//  <TopBarLevels> — la pile de niveaux (neutre)
//
//  Les apps déposent des OPTIONS et proposent un niveau. Tout le reste (régions imbriquées, disposition, tailles,
//  apparence, visibilité, ordre) vient de la COMPOSITION : couche configuration puis couche utilisateur.
// =============================================================================

const pickBackground = (level: string, sources: string[], map: Record<string, string>) =>
  [level, ...sources.filter((x) => x !== level).reverse()].map((n) => map[n]).find(Boolean);

export const TopBarLevels: React.FC<{
  config?: Partial<TopBarLevelsConfig>;
  /** Composition de base (configuration du déploiement). */
  layout?: unknown;
  /** Autorise la personnalisation par l'utilisateur. */
  customizable?: boolean;
  /** Surcharges de raccourcis du déploiement : `{ "<action>": ["ControlLeft", "AltLeft"] }`. */
  shortcuts?: unknown;
  dateRules?: Partial<TransientDateRules>;
}> = ({ config, layout, customizable = true, shortcuts, dateRules }) => {
  const ui = useTopBarUi();
  const extensions = useTopBarExtensions();
  const active = useActiveAppModules();
  const appLayout = useTopBarLayout();
  const [system] = useState(() => createCompositionSystem());
  const state = useStore(getCompositionStore());
  useEffect(() => system.start(), [system]);

  const base = useMemo(() => sanitize(layout), [layout]);
  const doc: Composition = useMemo(
    () => (customizable ? system.effective(base) : base),
    // `state.user` : la composition effective change avec lui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [base, customizable, state.user, system],
  );
  const editing = customizable && state.editing;
  const device: Device = ui.isMobile ? 'mobile' : ui.isDesktop ? 'desktop' : 'tablet';

  // Options visibles : apps actives (ou `meta.global`), moins les règles posées par les apps actives.
  const visible = useMemo(
    () =>
      extensions.filter(
        (e) =>
          (e.global || active.has(e.moduleName)) &&
          isAllowedByRule(e.name, e.global, appLayout.ruleFor(e.placement.level)),
      ),
    [extensions, active, appLayout],
  );
  const items = useMemo<DiscoveredItem[]>(
    () =>
      visible
        .filter((e) => !e.placement.background)
        .map((e) => ({ id: e.id, level: e.placement.level, order: e.placement.order })),
    [visible],
  );

  const resolution = useMemo(() => {
    const declared = visible.map((e) => {
      const id = levelOfItem(doc, { id: e.id, level: e.placement.level, order: 0 });
      return { id, rank: id === e.placement.level ? e.placement.rank : undefined };
    });
    const entries = Object.entries(doc.levels);
    return computeLevels({ ...config, order: doc.levelOrder ?? config?.order }, declared, {
      keep: [...appLayout.levels.keep, ...entries.filter(([, l]) => l.custom).map(([id]) => id)],
      hide: [...appLayout.levels.hide, ...(editing ? [] : entries.filter(([, l]) => l.hidden).map(([id]) => id))],
    });
  }, [visible, doc, config, appLayout.levels, editing]);

  const tree = useMemo(() => buildTree(doc, resolution.levels, items, resolution.resolve), [doc, resolution, items]);
  const view = useMemo(() => ({ base, items, levels: resolution.levels }), [base, items, resolution.levels]);

  const root = useRef<HTMLDivElement>(null);
  const hosts = useRef<Hosts>(new Map()).current;
  const [selection, setSelection] = useState<Selection | null>(null);
  // Référence stable : un geste (glisser, redimensionner) en cours ne doit pas perdre ses écouteurs à chaque écriture.
  const latestView = useRef(view);
  latestView.current = view;
  const run = useCallback(
    (command: Command, coalesce?: string) => void system.execute(command, latestView.current, coalesce),
    [system],
  );
  const [picked, setPicked] = useState<string[]>([]);
  const pick = useCallback(
    (key: string) => setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key])),
    [],
  );
  const open = useCallback((kind: Kind, id: string, x: number, y: number) => setSelection({ kind, id, x, y }), []);
  // Fermer la boîte quitte le mode édition : les options redeviennent cliquables.
  const close = useCallback(() => {
    setSelection(null);
    setPicked([]);
    system.setEditing(false);
  }, [system]);
  useComposer(root, { enabled: customizable, editing, open, run, pick });
  useEffect(() => {
    root.current?.querySelectorAll<HTMLElement>('[data-tb-key]').forEach((node) => {
      node.toggleAttribute('data-tb-picked', picked.includes(node.dataset.tbKey!));
    });
  });
  const capture = useFlip(root, JSON.stringify([tree, device, editing]));
  // Les actions de la barre sont publiées dans le registre commun, avec leurs raccourcis proposés.
  useEffect(() => registerShortcutActions(TOPBAR_ACTION_LIST), []);
  const bindingOf = useBindings(shortcuts);
  const held = useShortcuts(
    TOPBAR_ACTION_LIST,
    bindingOf,
    {
      [TOPBAR_ACTIONS.toolbox.id]: () => {
        const element = root.current;
        const first = element?.querySelector<HTMLElement>('[data-tb-level]');
        if (element && first) open('level', first.dataset.tbLevel!, 8, element.getBoundingClientRect().bottom + 8);
      },
      [TOPBAR_ACTIONS.editMode.id]: () => system.setEditing(!editing),
      [TOPBAR_ACTIONS.undo.id]: system.undo,
      [TOPBAR_ACTIONS.redo.id]: system.redo,
    },
    customizable,
  );
  const armed = held.has(TOPBAR_ACTIONS.drag.id);
  useDragAndDrop(root, { armed, editing, levels: resolution.levels, run, capture });

  const count = resolution.levels.length;
  useEffect(() => {
    const element = document.documentElement;
    element.style.setProperty('--egen-topbar-levels', String(count));
    return () => void element.style.removeProperty('--egen-topbar-levels');
  }, [count]);

  const byId = useMemo(() => new Map(visible.map((e) => [e.id, e])), [visible]);
  const entries = useMemo(
    () =>
      visible.map((extension) => ({
        extension,
        level:
          resolution.resolve(levelOfItem(doc, { id: extension.id, level: extension.placement.level, order: 0 })) ??
          extension.placement.level,
      })),
    [visible, resolution, doc],
  );
  const labelOf = useCallback((id: string) => byId.get(id)?.name ?? id, [byId]);

  return (
    <>
      <TopBarSlotRegistrar state={ui as unknown as Record<string, unknown>} />
      <div
        ref={root}
        className={`flex w-full flex-col ${armed ? styles.armed : ''}`}
        data-tb-armed={armed || undefined}
      >
        {tree.map((node, index) => (
          <LevelView
            key={node.id}
            node={node}
            index={index}
            count={count}
            background={visible
              .filter((e) => e.placement.background && resolution.resolve(e.placement.level) === node.id)
              .map((e) => ({ kind: 'item', id: e.id, level: node.id, order: 0, settings: {}, children: [] }))}
            appBackground={pickBackground(node.id, resolution.sourcesOf(node.id), appLayout.levels.background)}
            hosts={hosts}
            device={device}
            editing={editing}
            armed={armed}
            takeover={index === 0 && ui.searchOpen && ui.isMobile}
            isSearch={(id) => byId.get(id)?.name === 'search'}
            isPersistent={(id) => Boolean(byId.get(id)?.placement.persistent)}
          />
        ))}
      </div>
      <ItemHosts hosts={hosts} entries={entries} />
      {customizable && selection && (
        <Toolbox
          selection={selection}
          tree={tree}
          doc={doc}
          labelOf={labelOf}
          canUndo={state.canUndo}
          canRedo={state.canRedo}
          editing={editing}
          bindingOf={bindingOf}
          error={state.error}
          run={run}
          picked={picked}
          pick={pick}
          clearPicked={() => setPicked([])}
          undo={system.undo}
          redo={system.redo}
          setEditing={system.setEditing}
          select={(kind, id) => setSelection((s) => s && { ...s, kind, id })}
          exportJson={() => JSON.stringify(system.effective(base), null, 2)}
          close={close}
        />
      )}
      {/* Niveaux éphémères : toujours APRÈS le dernier niveau de la pile */}
      <TransientLevels dateRules={dateRules} />
    </>
  );
};
