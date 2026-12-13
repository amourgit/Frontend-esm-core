import { useEffect, useRef, type RefObject } from 'react';
import type { Command } from './commands';
import { levelRef } from './model';
import { nodeOf } from './useComposer';
import styles from './composition.module.css';

// =============================================================================
//  Glisser-déposer des NIVEAUX, des RÉGIONS et des OPTIONS (souris, stylet, tactile).
//  Actif tant que le raccourci est maintenu (`armed`). Sans clavier, le tactile l'obtient par le mode édition.
//  Écoute DOM déléguée : les options sont rendues par portail.
// =============================================================================

interface Target {
  /** Ligne d'insertion, en coordonnées d'écran (les niveaux, eux, s'écartent en direct). */
  line?: { left: number; top: number; width: number; height: number };
  container: HTMLElement | null;
  command: Command;
}

export function useDragAndDrop(
  root: RefObject<HTMLElement | null>,
  options: {
    armed: boolean;
    editing: boolean;
    levels: readonly string[];
    run: (command: Command) => void;
    /** Mémorise les positions à l'écran avant le dépôt : l'animation part de là où l'on a lâché. */
    capture: () => void;
  },
) {
  const latest = useRef(options);
  latest.current = options;
  const cancelRef = useRef<() => void>(() => {});
  const { armed } = options;

  // Relâcher le raccourci abandonne le déplacement en cours.
  useEffect(() => {
    if (!armed) cancelRef.current();
  }, [armed]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    type Dragged = NonNullable<ReturnType<typeof nodeOf>>;
    let drag: { node: Dragged; x: number; y: number; moved: boolean; byKeys: boolean } | null = null;
    let target: Target | null = null;
    let line: HTMLDivElement | null = null;
    /** Position des rangées au DÉBUT du geste : la référence ne bouge pas pendant que les rangées s'écartent. */
    let rows: Array<{ id: string; element: HTMLElement; top: number; bottom: number }> = [];

    const clear = () => {
      rows.forEach(({ element: row }) => {
        // La transition d'abord : le retour ne doit pas concurrencer l'animation FLIP.
        row.style.transition = '';
        row.style.translate = '';
      });
      rows = [];
      element.removeAttribute('data-tb-sorting');
      if (drag) {
        drag.node.element.removeAttribute('data-tb-dragging');
        drag.node.element.style.translate = '';
      }
      target?.container?.removeAttribute('data-tb-target');
      line?.remove();
      drag = null;
      target = null;
      line = null;
    };
    cancelRef.current = () => drag?.byKeys && clear();

    /** Tri en direct : la rangée saisie reste dans la pile, les autres lui font place. */
    const sortLevels = (node: Dragged, pointerY: number, dy: number): Target | null => {
      if (!rows.length) {
        rows = Array.from(element.querySelectorAll<HTMLElement>('[data-tb-level]'), (row) => {
          const { top, bottom } = row.getBoundingClientRect();
          return { id: row.dataset.tbLevel!, element: row, top, bottom };
        });
        element.setAttribute('data-tb-sorting', '');
      }
      const from = rows.findIndex((r) => r.element === node.element);
      if (from < 0 || rows.length < 2) return null;
      const own = rows[from];
      const height = own.bottom - own.top;
      const within = Math.max(rows[0].top - own.top, Math.min(dy, rows[rows.length - 1].bottom - own.bottom));
      node.element.style.translate = `0 ${within}px`;

      const others = rows.filter((r) => r !== own);
      let at = others.findIndex((r) => pointerY < (r.top + r.bottom) / 2);
      if (at < 0) at = others.length;
      others.forEach((row, i) => {
        const before = i >= from; // était sous la rangée saisie
        const after = i >= at; // sera sous elle
        const shift = before === after ? 0 : after ? height : -height;
        row.element.style.transition = 'translate 0.18s ease';
        row.element.style.translate = `0 ${shift}px`;
      });

      const order = latest.current.levels.filter((l) => l !== node.id);
      order.splice(at < others.length ? order.indexOf(others[at].id) : order.length, 0, node.id);
      return at === from ? null : { container: null, command: { type: 'reorderLevels', order } };
    };

    const childTarget = (node: Dragged, x: number, y: number): Target | null => {
      const under = document.elementFromPoint?.(x, y);
      const container = under?.closest<HTMLElement>('[data-tb-region],[data-tb-level]');
      if (!container || !element.contains(container) || node.element.contains(container)) return null;
      const column = getComputedStyle(container).flexDirection.startsWith('column');
      const others = Array.from(container.children).filter(
        (c): c is HTMLElement => c !== node.element && c.matches('[data-tb-item],[data-tb-region]'),
      );
      let at = others.findIndex((c) => {
        const r = c.getBoundingClientRect();
        return column ? y < r.top + r.height / 2 : x < r.left + r.width / 2;
      });
      if (at < 0) at = others.length;
      const box = container.getBoundingClientRect();
      const before = others[at]?.getBoundingClientRect();
      const after = others[at - 1]?.getBoundingClientRect();
      const { tbRegion, tbLevel } = container.dataset;
      return {
        line: column
          ? { left: box.left, top: (before?.top ?? after?.bottom ?? box.top) - 2, width: box.width, height: 4 }
          : { left: (before?.left ?? after?.right ?? box.left) - 2, top: box.top, width: 4, height: box.height },
        container,
        command: {
          type: 'move',
          kind: node.kind as 'item' | 'region',
          id: node.id,
          parent: tbRegion ?? levelRef(tbLevel!),
          index: at,
        },
      };
    };

    const show = (next: Target | null) => {
      target?.container?.removeAttribute('data-tb-target');
      target = next;
      next?.container?.setAttribute('data-tb-target', '');
      if (!next?.line) return void line?.remove();
      line ??= Object.assign(document.createElement('div'), { className: styles.dropLine });
      Object.entries(next.line).forEach(([key, value]) => line!.style.setProperty(key, `${value}px`));
      if (!line.isConnected) document.body.appendChild(line);
    };

    const onPointerDown = (event: PointerEvent) => {
      const { armed, editing } = latest.current;
      const byTouch = editing && event.pointerType === 'touch';
      if (event.button !== 0 || (!armed && !byTouch)) return;
      const from = event.target as Element;
      if (from.closest('[data-tb-resize]')) return;
      const node = nodeOf(from);
      if (!node) return;
      drag = { node, x: event.clientX, y: event.clientY, moved: false, byKeys: armed };
      // Ni sélection de texte, ni ouverture de lien pendant un déplacement.
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) <= 5) return;
      drag.moved = true;
      drag.node.element.setAttribute('data-tb-dragging', '');
      // Un niveau ne glisse que verticalement : il occupe toute la largeur.
      if (drag.node.kind === 'level') return show(sortLevels(drag.node, event.clientY, dy));
      drag.node.element.style.translate = `${dx}px ${dy}px`;
      show(childTarget(drag.node, event.clientX, event.clientY));
    };

    const onPointerUp = (event: PointerEvent) => {
      const command = drag?.moved && event.type !== 'pointercancel' ? target?.command : null;
      if (drag?.moved) latest.current.capture();
      clear();
      if (command) latest.current.run(command);
    };

    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && drag && clear();
    // Un clic avec le raccourci maintenu sert à saisir, pas à activer l'option.
    const onClick = (event: MouseEvent) => {
      if (!latest.current.armed) return;
      event.preventDefault();
      event.stopPropagation();
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('click', onClick, true);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerUp);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clear();
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('click', onClick, true);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [root]);
}
