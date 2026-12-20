import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { isSafeToolWindowIconUrl } from '@egen-civitas/esm-extensions';
import { useStore } from '@egen-civitas/esm-react-utils';
import { getGlobalStore } from '@egen-civitas/esm-state';
import { RailContextMenu, type RailMenuAnchor, type RailMenuTarget } from './rail-context-menu.component';
import { resolveWorkbenchIcon } from './workbench-icons';
import { toolWindowTitle, useRailLayout, type ToolWindow } from './use-tool-windows';
import { arrangeRailGroups, railGroupLabel, useRailGroupDeclarations } from './rail-groups';
import {
  finalizeRailDrop,
  findRailGroup,
  isRailGroupDropId,
  parseRailGroupKey,
  partitionByOpening,
  previewRailDragOver,
  railGroupDropId,
  railGroupKey,
  type RailGroupKey,
  type RailPosition,
  type RailSide,
} from './rail-layout';
import {
  getOpenCompartments,
  moveToolWindow,
  toggleCompartment,
  toggleToolWindow,
  workbenchStore,
  type SideAnchor,
} from './workbench.store';
import { formatToolWindowBadge, workbenchBadgeStore } from './workbench-badges';
import styles from './workbench.module.css';

/* ------------------------------------------------------------------------------------------------------------
 * Glisser-déposer des options de rail.
 *
 * Un seul `DndContext` couvre les deux rails (ils sont rendus par portails depuis une même racine, voir
 * `WorkbenchRails`) : une option peut passer d'un groupe à l'autre, d'un rail à l'autre. Pendant le geste, un
 * aperçu local réordonne les boutons ; au dépôt, la disposition est validée dans `railLayoutStore` et la zone
 * ouverte suit la nouvelle position (`moveToolWindow`). Les apps n'interviennent jamais.
 * ---------------------------------------------------------------------------------------------------------- */

type Groups = Record<RailGroupKey, string[]>;

/** LE mode édition de l'application (activé dans les Paramètres, publié par le framework) : on le lit seulement. */
export const editModeStore = getGlobalStore<{ active: boolean }>('egen-edit-mode', { active: false });

const groupDroppableId = railGroupDropId;
const isGroupDroppableId = (id: UniqueIdentifier) => isRailGroupDropId(String(id));

/** Libellés d'accessibilité des groupes par défaut ; un groupe libre prend son nom déclaré. */
const GROUP_LABELS: Readonly<Partial<Record<RailGroupKey, string>>> = {
  'left:top': 'rail gauche, en haut (zone gauche)',
  'left:bottom': 'rail gauche, en bas (zone basse)',
  'right:top': 'rail droit, en haut (zone droite)',
  'right:bottom': 'rail droit, en bas (zone basse)',
};

const groupAria = (key: RailGroupKey) => GROUP_LABELS[key] ?? `rail ${railGroupLabel(key).toLowerCase()}`;

/** Délai pendant lequel un clic consécutif à un dépôt est ignoré (le bouton lâché ne doit pas s'ouvrir). */
const CLICK_GUARD_MS = 250;

interface RailDndValue {
  groups: Record<RailGroupKey, ToolWindow[]>;
  draggingId: string | null;
  isClickSuppressed: () => boolean;
  /** Vrai hors glisser-déposer (et juste après) : les boutons glissent vers leur nouvelle place, sinon non. */
  animateLayout: boolean;
  openMenu: (tool: ToolWindow, anchor: RailMenuAnchor) => void;
  /** Clic droit sur un groupe : règle la zone ouverte par tout le groupe. */
  openGroupMenu: (key: RailGroupKey, label: string, anchor: RailMenuAnchor) => void;
}

const RailDndContext = createContext<RailDndValue | null>(null);

function idsOf(groups: Record<RailGroupKey, ToolWindow[]>): Groups {
  return Object.fromEntries(
    (Object.keys(groups) as RailGroupKey[]).map((key) => [key, groups[key].map((tool) => tool.id)]),
  ) as Groups;
}

/**
 * Range chaque groupe comme les rails l'affichent : zone par défaut d'abord, compartiments séparés ensuite.
 * Garde la même référence si tout est déjà rangé (pas de rendu superflu pendant le survol).
 */
function partitionGroups(groups: Groups, tools: ReadonlyMap<string, ToolWindow>): Groups {
  let changed = false;
  const next = { ...groups };
  for (const key of Object.keys(groups) as RailGroupKey[]) {
    const sorted = partitionByOpening(groups[key], (id) => {
      const tool = tools.get(id);
      return Boolean(tool && tool.compartment !== null);
    });
    if (sorted !== groups[key]) {
      next[key] = [...sorted];
      changed = true;
    }
  }
  return changed ? next : groups;
}

const findGroup = (groups: Groups, id: UniqueIdentifier) => findRailGroup(groups, String(id));

/**
 * Détection des cibles : sous le pointeur d'abord (un bouton plutôt que son groupe), sinon intersection des
 * rectangles, sinon centre le plus proche. Un groupe vide reste ainsi une cible fiable.
 */
const collisionDetection: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  if (within.length > 0) {
    const items = within.filter(({ id }) => !isGroupDroppableId(id));
    return items.length > 0 ? items : within;
  }
  const intersecting = rectIntersection(args);
  return intersecting.length > 0 ? intersecting : closestCenter(args);
};

function RailDndProvider({ children }: { children: ReactNode }) {
  const { groups: resolved, tools } = useRailLayout();
  const [preview, setPreview] = useState<Groups | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ target: RailMenuTarget; anchor: RailMenuAnchor } | null>(null);
  const [settling, setSettling] = useState(false);
  const reducedMotion = useReducedMotion();
  const lastDropRef = useRef(0);
  // Les gestionnaires lisent l'aperçu le plus récent, même entre deux rendus.
  const previewRef = useRef<Groups | null>(null);
  previewRef.current = preview;

  const groups = useMemo(() => {
    if (!preview) return resolved;
    const pick = (key: RailGroupKey) =>
      preview[key].map((id) => tools.get(id)).filter((tool): tool is ToolWindow => Boolean(tool));
    return Object.fromEntries((Object.keys(preview) as RailGroupKey[]).map((key) => [key, pick(key)])) as typeof resolved;
  }, [preview, resolved, tools]);

  const sensors = useSensors(
    // Souris : le geste démarre après 6 px, un simple clic ouvre toujours la zone.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Tactile : appui long, pour ne pas gêner le défilement du rail.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );

  const reset = useCallback(() => {
    setPreview(null);
    setDraggingId(null);
    setSettling(true);
  }, []);

  // Juste après un dépôt, les boutons ne glissent pas : la bibliothèque de glisser-déposer a déjà placé le bouton.
  useEffect(() => {
    if (!settling) return;
    const timer = window.setTimeout(() => setSettling(false), 350);
    return () => window.clearTimeout(timer);
  }, [settling]);

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      setMenu(null);
      setSettling(false);
      setDraggingId(String(active.id));
      setPreview(idsOf(resolved));
    },
    [resolved],
  );

  const onDragOver = useCallback(
    ({ active, over }: DragOverEvent) => {
      if (!over) return;
      const translated = active.rect.current.translated;
      const below = Boolean(translated && translated.top > over.rect.top + over.rect.height / 2);
      setPreview(
        (current) =>
          current && partitionGroups(previewRailDragOver(current, String(active.id), String(over.id), below), tools),
      );
    },
    [tools],
  );

  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      lastDropRef.current = Date.now();
      const current = previewRef.current;
      const tool = tools.get(String(active.id));
      reset();
      if (!over || !current || !tool) return;
      const drop = finalizeRailDrop(current, tool.id, String(over.id));
      if (!drop) return;
      const { to, groups: final } = drop;
      const before = idsOf(resolved);
      const unchanged = (Object.keys(final) as RailGroupKey[]).every(
        (key) => (final[key] ?? []).join('\n') === (before[key] ?? []).join('\n'),
      );
      if (unchanged) return;
      moveToolWindow(tool, parseRailGroupKey(to)!, final);
    },
    [tools, resolved, reset],
  );

  const announcements = useMemo<Announcements>(() => {
    const title = (id: UniqueIdentifier) => {
      const tool = tools.get(String(id));
      return tool ? toolWindowTitle(tool) : String(id);
    };
    const where = (id: UniqueIdentifier | undefined) => {
      const key = id === undefined || !preview ? undefined : findGroup(preview, id);
      return key ? groupAria(key) : 'hors des rails';
    };
    return {
      onDragStart: ({ active }) => `Déplacement de ${title(active.id)}.`,
      onDragOver: ({ active, over }) => `${title(active.id)} au-dessus de ${where(over?.id)}.`,
      onDragEnd: ({ active, over }) =>
        over ? `${title(active.id)} déposé dans ${where(over.id)}.` : `${title(active.id)} n'a pas été déplacé.`,
      onDragCancel: ({ active }) => `Déplacement de ${title(active.id)} annulé.`,
    };
  }, [tools, preview]);

  const value = useMemo<RailDndValue>(
    () => ({
      groups,
      draggingId,
      isClickSuppressed: () => Date.now() - lastDropRef.current < CLICK_GUARD_MS,
      animateLayout: draggingId === null && !settling && !reducedMotion,
      openMenu: (tool, anchor) => setMenu({ target: { kind: 'tool', tool }, anchor }),
      openGroupMenu: (key, label, anchor) =>
        setMenu({ target: { kind: 'group', key, label, tools: groups[key] }, anchor }),
    }),
    [groups, draggingId, settling, reducedMotion],
  );

  const dragged = draggingId ? tools.get(draggingId) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={reset}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Glisser le bouton pour le déplacer dans un rail ou vers l'autre rail ; sa zone suit sa position. " +
            'Au clavier : menu contextuel (Maj+F10) puis « Déplacer vers ».',
        },
      }}
    >
      <RailDndContext.Provider value={value}>{children}</RailDndContext.Provider>
      {createPortal(
        <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
          {dragged ? <RailButtonFace tool={dragged} className={styles.railButtonOverlay} /> : null}
        </DragOverlay>,
        document.body,
      )}
      {menu && (
        <RailContextMenu target={menu.target} anchor={menu.anchor} groups={idsOf(resolved)} onClose={() => setMenu(null)} />
      )}
    </DndContext>
  );
}

/** Fournit le glisser-déposer si aucun fournisseur commun n'englobe déjà le rail (rail monté seul). */
function RailScope({ children }: { children: ReactNode }) {
  return useContext(RailDndContext) ? <>{children}</> : <RailDndProvider>{children}</RailDndProvider>;
}

/* ------------------------------------------------------------------------------------------------------------
 * Rendu des rails.
 * ---------------------------------------------------------------------------------------------------------- */

const SEPARATOR = Symbol('rail-separator');

function RailGroupView({ position, label }: { position: RailPosition; label: string }) {
  const dnd = useContext(RailDndContext)!;
  const key = railGroupKey(position);
  const tools = dnd.groups[key];
  const { setNodeRef, isOver } = useDroppable({ id: groupDroppableId(key) });
  // NB : `useStore` retourne toujours un objet (état étalé) : on lit l'état entier, jamais une valeur primitive.
  const state = useStore(workbenchStore);
  const empty = tools.length === 0;
  // Premier bouton à compartiment séparé ; la séparation n'existe que s'il y a aussi des boutons « par défaut ».
  const firstSeparate = tools.findIndex((tool) => tool.compartment !== null);
  const rows: Array<ToolWindow | typeof SEPARATOR> = [...tools];
  if (firstSeparate > 0) rows.splice(firstSeparate, 0, SEPARATOR);

  return (
    <div
      ref={setNodeRef}
      role="group"
      aria-label={label}
      aria-hidden={empty && !dnd.draggingId ? true : undefined}
      data-anchor={position.group === 'bottom' ? 'bottom' : position.rail}
      data-rail-group={key}
      data-empty={empty}
      data-over={isOver}
      onContextMenu={(event) => {
        // Clic droit ailleurs que sur un bouton (un bouton ouvre son propre menu : celui de l'option).
        if ((event.target as HTMLElement).closest('button')) return;
        event.preventDefault();
        const { clientX: x, clientY: y } = event;
        dnd.openGroupMenu(key, `Groupe : ${railGroupLabel(key)}`, { top: y, bottom: y, left: x, right: x });
      }}
      className={`${styles.railGroup} egen-anim-stagger egen-anim-stagger--fade`}
    >
      <SortableContext items={tools.map((tool) => tool.id)} strategy={verticalListSortingStrategy}>
        {rows.map((row) =>
          row === SEPARATOR ? (
            // Séparation de design : zone par défaut au-dessus, compartiments séparés en dessous.
            <div key="separator" role="separator" aria-orientation="horizontal" className={styles.railSeparator} />
          ) : (
            <motion.div
              key={row.id}
              // Un bouton qui change de mode glisse vers sa nouvelle place ; jamais pendant un glisser-déposer.
              layout={dnd.animateLayout ? 'position' : false}
              transition={{ type: 'spring', stiffness: 520, damping: 42 }}
              className={styles.railItem}
            >
              <SortableRailButton
                tool={row}
                active={
                  row.compartment
                    ? getOpenCompartments(row.zone, state).includes(row.id)
                    : state.active[row.zone] === row.id
                }
              />
            </motion.div>
          ),
        )}
      </SortableContext>
    </div>
  );
}

function SortableRailButton({ tool, active }: { tool: ToolWindow; active: boolean }) {
  const dnd = useContext(RailDndContext)!;
  const editable = useStore(editModeStore).active;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: tool.id,
    disabled: !editable,
  });
  const title = toolWindowTitle(tool);

  return (
    <RailButtonFace
      ref={setNodeRef}
      tool={tool}
      {...attributes}
      {...listeners}
      aria-pressed={active}
      aria-label={title}
      data-active={active}
      data-dragging={isDragging}
      data-editable={editable}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => {
        if (dnd.isClickSuppressed()) return;
        // Compartiment propre : s'ouvre/se ferme sans toucher au compartiment par défaut de la zone.
        if (tool.compartment) toggleCompartment(tool.zone as SideAnchor, tool.id);
        else toggleToolWindow(tool.zone, tool.id);
      }}
      onContextMenu={(event) => {
        if (!editable) return;
        event.preventDefault();
        // Le menu se cale sur le bouton (pas sur le pointeur) : même placement à la souris et au clavier.
        const { top, bottom, left, right } = event.currentTarget.getBoundingClientRect();
        dnd.openMenu(tool, { top, bottom, left, right });
      }}
    />
  );
}

type RailButtonFaceProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { tool: ToolWindow };

/** Visuel d'un bouton de rail (icône, initiale, pastille) — partagé par le bouton et son fantôme de glisser. */
const RailButtonFace = React.forwardRef<HTMLButtonElement, RailButtonFaceProps>(function RailButtonFace(
  { tool, className, ...props },
  ref,
) {
  const title = toolWindowTitle(tool);
  const Icon = resolveWorkbenchIcon(tool.meta.icon);
  const iconUrl = isSafeToolWindowIconUrl(tool.meta.iconUrl) ? tool.meta.iconUrl : undefined;
  // NB : `useStore` retourne l'état étalé (clé = id de fenêtre d'outils).
  const badge = useStore(workbenchBadgeStore)[tool.id];

  return (
    <button
      ref={ref}
      type="button"
      title={title}
      {...props}
      className={className ? `${styles.railButton} ${className}` : styles.railButton}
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

function RailNav({ side }: { side: RailSide }) {
  const dnd = useContext(RailDndContext)!;
  const declared = useRailGroupDeclarations();
  const { start, end } = arrangeRailGroups(Object.keys(dnd.groups) as RailGroupKey[], side, declared);
  const view = (key: RailGroupKey) => (
    <RailGroupView
      key={key}
      position={parseRailGroupKey(key)!}
      label={
        key === 'left:top'
          ? 'Panneau latéral'
          : key === 'right:top'
            ? 'Panneau droit'
            : key.endsWith(':bottom')
              ? 'Panneau inférieur'
              : railGroupLabel(key, declared)
      }
    />
  );
  return (
    <nav
      aria-label={side === 'left' ? "Outils de l'application" : 'Outils globaux'}
      data-testid={`workbench-rail-${side}`}
      data-dragging={dnd.draggingId !== null}
      className={styles.rail}
    >
      {start.map(view)}
      <span className={styles.railSpacer} />
      {end.map(view)}
    </nav>
  );
}

/**
 * Rail gauche : par défaut, en haut les fenêtres d'outils qui ouvrent la zone gauche, en bas celles qui ouvrent la
 * zone basse. Chaque option peut être déplacée (glisser-déposer ou menu contextuel) ; sa zone suit sa position.
 */
export function LeftRail() {
  return (
    <RailScope>
      <RailNav side="left" />
    </RailScope>
  );
}

/** Rail droit : par défaut, options globales en haut (zone droite), en bas celles qui ouvrent la zone basse. */
export function RightRail() {
  return (
    <RailScope>
      <RailNav side="right" />
    </RailScope>
  );
}

/**
 * Les deux rails dans un même contexte de glisser-déposer, rendus par portails dans leurs conteneurs du shell :
 * c'est ce qui permet de déplacer une option d'un rail à l'autre.
 */
export function WorkbenchRails({ left, right }: { left: HTMLElement | null; right: HTMLElement | null }) {
  return (
    <RailDndProvider>
      {left && createPortal(<RailNav side="left" />, left)}
      {right && createPortal(<RailNav side="right" />, right)}
    </RailDndProvider>
  );
}
