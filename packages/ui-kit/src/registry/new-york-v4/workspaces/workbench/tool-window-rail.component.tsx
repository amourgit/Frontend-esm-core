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
import { resolveWorkbenchIcon } from './workbench-icons';
import { toolWindowTitle, useRailLayout, type ToolWindow } from './use-tool-windows';
import {
  finalizeRailDrop,
  findRailGroup,
  isRailGroupDropId,
  isSameRailPosition,
  parseRailGroupKey,
  previewRailDragOver,
  railGroupDropId,
  railGroupKey,
  RAIL_GROUP_KEYS,
  resetRailLayout,
  type RailGroupKey,
  type RailPosition,
  type RailSide,
} from './rail-layout';
import {
  getOpenCompartments,
  moveToolWindow,
  restoreToolWindowPlacement,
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

const groupDroppableId = railGroupDropId;
const isGroupDroppableId = (id: UniqueIdentifier) => isRailGroupDropId(String(id));

const GROUP_LABELS: Readonly<Record<RailGroupKey, string>> = {
  'left:top': 'rail gauche, en haut (zone gauche)',
  'left:bottom': 'rail gauche, en bas (zone basse)',
  'right:top': 'rail droit, en haut (zone droite)',
  'right:bottom': 'rail droit, en bas (zone basse)',
};

/** Délai pendant lequel un clic consécutif à un dépôt est ignoré (le bouton lâché ne doit pas s'ouvrir). */
const CLICK_GUARD_MS = 250;

interface RailDndValue {
  groups: Record<RailGroupKey, ToolWindow[]>;
  draggingId: string | null;
  isClickSuppressed: () => boolean;
  openMenu: (tool: ToolWindow, point: { x: number; y: number }) => void;
}

const RailDndContext = createContext<RailDndValue | null>(null);

function idsOf(groups: Record<RailGroupKey, ToolWindow[]>): Groups {
  return {
    'left:top': groups['left:top'].map((tool) => tool.id),
    'left:bottom': groups['left:bottom'].map((tool) => tool.id),
    'right:top': groups['right:top'].map((tool) => tool.id),
    'right:bottom': groups['right:bottom'].map((tool) => tool.id),
  };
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
  const [menu, setMenu] = useState<{ tool: ToolWindow; x: number; y: number } | null>(null);
  const lastDropRef = useRef(0);
  // Les gestionnaires lisent l'aperçu le plus récent, même entre deux rendus.
  const previewRef = useRef<Groups | null>(null);
  previewRef.current = preview;

  const groups = useMemo(() => {
    if (!preview) return resolved;
    const pick = (key: RailGroupKey) =>
      preview[key].map((id) => tools.get(id)).filter((tool): tool is ToolWindow => Boolean(tool));
    return {
      'left:top': pick('left:top'),
      'left:bottom': pick('left:bottom'),
      'right:top': pick('right:top'),
      'right:bottom': pick('right:bottom'),
    };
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
  }, []);

  const onDragStart = useCallback(
    ({ active }: DragStartEvent) => {
      setMenu(null);
      setDraggingId(String(active.id));
      setPreview(idsOf(resolved));
    },
    [resolved],
  );

  const onDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return;
    const translated = active.rect.current.translated;
    const below = Boolean(translated && translated.top > over.rect.top + over.rect.height / 2);
    setPreview((current) => current && previewRailDragOver(current, String(active.id), String(over.id), below));
  }, []);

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
      const unchanged = RAIL_GROUP_KEYS.every((key) => final[key].join('\n') === before[key].join('\n'));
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
      return key ? GROUP_LABELS[key] : 'hors des rails';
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
      openMenu: (tool, point) => setMenu({ tool, ...point }),
    }),
    [groups, draggingId],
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
        <RailContextMenu
          tool={menu.tool}
          x={menu.x}
          y={menu.y}
          groups={idsOf(resolved)}
          onClose={() => setMenu(null)}
        />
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

function RailGroupView({ position, label }: { position: RailPosition; label: string }) {
  const dnd = useContext(RailDndContext)!;
  const key = railGroupKey(position);
  const tools = dnd.groups[key];
  const { setNodeRef, isOver } = useDroppable({ id: groupDroppableId(key) });
  // NB : `useStore` retourne toujours un objet (état étalé) : on lit l'état entier, jamais une valeur primitive.
  const state = useStore(workbenchStore);
  const empty = tools.length === 0;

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
      className={`${styles.railGroup} egen-anim-stagger egen-anim-stagger--fade`}
    >
      <SortableContext items={tools.map((tool) => tool.id)} strategy={verticalListSortingStrategy}>
        {tools.map((tool) => (
          <SortableRailButton
            key={tool.id}
            tool={tool}
            active={
              tool.compartment
                ? getOpenCompartments(tool.zone, state).includes(tool.id)
                : state.active[tool.zone] === tool.id
            }
          />
        ))}
      </SortableContext>
    </div>
  );
}

function SortableRailButton({ tool, active }: { tool: ToolWindow; active: boolean }) {
  const dnd = useContext(RailDndContext)!;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: tool.id });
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
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => {
        if (dnd.isClickSuppressed()) return;
        // Compartiment propre : s'ouvre/se ferme sans toucher au compartiment par défaut de la zone.
        if (tool.compartment) toggleCompartment(tool.zone as SideAnchor, tool.id);
        else toggleToolWindow(tool.zone, tool.id);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        // Menu ouvert au clavier (Maj+F10, touche Menu) : pas de coordonnées de pointeur.
        const keyboard = event.clientX === 0 && event.clientY === 0;
        dnd.openMenu(tool, keyboard ? { x: rect.right, y: rect.top } : { x: event.clientX, y: event.clientY });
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
  return (
    <nav
      aria-label={side === 'left' ? "Outils de l'application" : 'Outils globaux'}
      data-testid={`workbench-rail-${side}`}
      data-dragging={dnd.draggingId !== null}
      className={styles.rail}
    >
      <RailGroupView
        position={{ rail: side, group: 'top' }}
        label={side === 'left' ? 'Panneau latéral' : 'Panneau droit'}
      />
      <span className={styles.railSpacer} />
      <RailGroupView position={{ rail: side, group: 'bottom' }} label="Panneau inférieur" />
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

/* ------------------------------------------------------------------------------------------------------------
 * Menu contextuel : alternative au glisser-déposer (clavier, lecteurs d'écran, précision).
 * ---------------------------------------------------------------------------------------------------------- */

const MENU_TARGETS: ReadonlyArray<{ position: RailPosition; label: string }> = [
  { position: { rail: 'left', group: 'top' }, label: 'Rail gauche — haut (zone gauche)' },
  { position: { rail: 'left', group: 'bottom' }, label: 'Rail gauche — bas (zone basse)' },
  { position: { rail: 'right', group: 'top' }, label: 'Rail droit — haut (zone droite)' },
  { position: { rail: 'right', group: 'bottom' }, label: 'Rail droit — bas (zone basse)' },
];

interface MenuItem {
  label: string;
  disabled?: boolean;
  run: () => void;
}

function RailContextMenu({
  tool,
  x,
  y,
  groups,
  onClose,
}: {
  tool: ToolWindow;
  x: number;
  y: number;
  groups: Groups;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState({ x, y });
  const title = toolWindowTitle(tool);

  const items: MenuItem[] = [
    ...MENU_TARGETS.map(({ position, label }) => ({
      label: `Déplacer vers : ${label}`,
      disabled: isSameRailPosition(position, tool.position),
      run: () => {
        const to = railGroupKey(position);
        const next = { ...groups };
        for (const key of RAIL_GROUP_KEYS) next[key] = groups[key].filter((id) => id !== tool.id);
        next[to] = [...next[to], tool.id];
        moveToolWindow(tool, position, next);
      },
    })),
    { label: "Rétablir l'emplacement proposé par l'app", run: () => restoreToolWindowPlacement(tool) },
    { label: 'Réinitialiser la disposition des rails', run: () => resetRailLayout() },
  ];

  // Garde le menu dans la fenêtre, puis donne le focus au premier élément actif.
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const { width, height } = node.getBoundingClientRect();
    setPoint({
      x: Math.max(4, Math.min(x, window.innerWidth - width - 4)),
      y: Math.max(4, Math.min(y, window.innerHeight - height - 4)),
    });
    node.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus();
  }, [x, y]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onBlur = () => onClose();
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onBlur);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onBlur);
    };
  }, [onClose]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      buttons[event.key === 'Home' ? 0 : buttons.length - 1]?.focus();
    }
  };

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={`Emplacement de ${title}`}
      data-testid="workbench-rail-menu"
      className={`${styles.railMenu} egen-anim-fade-in`}
      style={{ left: point.x, top: point.y }}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className={styles.railMenuTitle}>{title}</div>
      {items.map((item, index) => (
        <React.Fragment key={item.label}>
          {index === MENU_TARGETS.length && <div role="separator" className={styles.railMenuSeparator} />}
          <button
            type="button"
            role="menuitem"
            className={styles.railMenuItem}
            disabled={item.disabled}
            onClick={() => {
              onClose();
              item.run();
            }}
          >
            {item.label}
          </button>
        </React.Fragment>
      ))}
    </div>,
    document.body,
  );
}
