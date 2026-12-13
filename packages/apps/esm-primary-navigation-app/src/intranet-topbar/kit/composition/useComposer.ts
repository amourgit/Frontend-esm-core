import { useEffect, type RefObject } from 'react';
import type { Command, Kind } from './commands';
import { levelRef } from './model';

const NODE = '[data-tb-item],[data-tb-region],[data-tb-level]';

export function nodeOf(element: Element | null): { kind: Kind; id: string; element: HTMLElement } | null {
  const found = element?.closest<HTMLElement>(NODE);
  if (!found) return null;
  const { tbItem, tbRegion, tbLevel } = found.dataset;
  if (tbItem) return { kind: 'item', id: tbItem, element: found };
  if (tbRegion) return { kind: 'region', id: tbRegion, element: found };
  return { kind: 'level', id: tbLevel!, element: found };
}

/**
 * Clic droit et glisser-déposer, en écoute DOM déléguée : les options sont rendues par portail, leurs évènements ne
 * remontent pas par l'arbre React des régions, mais bien par le DOM.
 */
export function useComposer(
  root: RefObject<HTMLElement | null>,
  options: {
    enabled: boolean;
    editing: boolean;
    open: (kind: Kind, id: string, x: number, y: number) => void;
    run: (command: Command, coalesce?: string) => void;
    /** Maj/Ctrl + clic en mode édition : ajoute ou retire de la sélection. */
    pick: (key: string) => void;
  },
) {
  const { enabled, editing, open, run, pick } = options;
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;

    const onContextMenu = (event: MouseEvent) => {
      const target = event.target as Element;
      // Les champs de saisie et les menus propres à une extension gardent leur clic droit.
      if (event.defaultPrevented || target.closest('input,textarea,[contenteditable="true"],[role="menu"]')) return;
      const node = nodeOf(target);
      if (!node) return;
      event.preventDefault();
      // La boîte s'ouvre SOUS la barre : on voit ses changements en direct et on peut glisser-déposer.
      open(node.kind, node.id, event.clientX, Math.max(event.clientY, element.getBoundingClientRect().bottom + 8));
    };

    let drag: { node: NonNullable<ReturnType<typeof nodeOf>>; x: number; y: number; moved: boolean } | null = null;
    let resize: { kind: Kind; id: string; x: number; y: number; width: number; height: number } | null = null;

    const onPointerDown = (event: PointerEvent) => {
      if (!editing || event.button !== 0) return;
      const target = event.target as Element;
      const node = nodeOf(target);
      if (!node) return;
      if (target.closest('[data-tb-resize]')) {
        const { width, height } = node.element.getBoundingClientRect();
        resize = { kind: node.kind, id: node.id, x: event.clientX, y: event.clientY, width, height };
        event.preventDefault();
      } else if (event.shiftKey || event.ctrlKey || event.metaKey) {
        if (node.kind !== 'level') pick(`${node.kind}:${node.id}`);
        event.preventDefault();
      } else if (node.kind !== 'level') {
        drag = { node, x: event.clientX, y: event.clientY, moved: false };
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (resize) {
        const dx = event.clientX - resize.x;
        const dy = event.clientY - resize.y;
        const patch: Record<string, string> = {};
        if (Math.abs(dx) > 3) patch.width = `${Math.max(16, Math.round(resize.width + dx))}px`;
        if (Math.abs(dy) > 3) patch.height = `${Math.max(16, Math.round(resize.height + dy))}px`;
        if (Object.keys(patch).length)
          run({ type: 'update', kind: resize.kind, id: resize.id, patch }, `resize:${resize.id}`);
      } else if (drag && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 5) {
        drag.moved = true;
        drag.node.element.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      const dragged = drag;
      drag = null;
      resize = null;
      if (!dragged) return;
      dragged.node.element.style.cursor = '';
      if (!dragged.moved || event.type === 'pointercancel') return;
      const container = document
        .elementFromPoint?.(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-tb-region],[data-tb-level]');
      if (!container || !element.contains(container) || dragged.node.element.contains(container)) return;
      const column = getComputedStyle(container).flexDirection.startsWith('column');
      const others = Array.from(container.children).filter(
        (c): c is HTMLElement => c !== dragged.node.element && c.matches('[data-tb-item],[data-tb-region]'),
      );
      const index = others.findIndex((c) => {
        const r = c.getBoundingClientRect();
        return column ? event.clientY < r.top + r.height / 2 : event.clientX < r.left + r.width / 2;
      });
      const { tbRegion, tbLevel } = container.dataset;
      run({
        type: 'move',
        kind: dragged.node.kind as 'item' | 'region',
        id: dragged.node.id,
        parent: tbRegion ?? levelRef(tbLevel!),
        index: index < 0 ? others.length : index,
      });
    };

    // Filet de sécurité clavier : la boîte à outils reste atteignable quoi qu'on ait configuré.
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || !event.shiftKey || event.code !== 'KeyT') return;
      const first = element.querySelector<HTMLElement>('[data-tb-level]');
      if (!first) return;
      event.preventDefault();
      open('level', first.dataset.tbLevel!, 8, element.getBoundingClientRect().bottom + 8);
    };
    element.addEventListener('contextmenu', onContextMenu);
    element.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      element.removeEventListener('contextmenu', onContextMenu);
      element.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [root, enabled, editing, open, run, pick]);
}
