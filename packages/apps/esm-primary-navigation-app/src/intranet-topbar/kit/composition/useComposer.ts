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
 * Clic droit, redimensionnement et sélection, en écoute DOM déléguée : les options sont rendues par portail, leurs évènements ne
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
      // La boîte s'ouvre SOUS la barre : on voit ses changements en direct et on peut y glisser-déposer.
      open(node.kind, node.id, event.clientX, Math.max(event.clientY, element.getBoundingClientRect().bottom + 8));
    };

    let resize: { kind: Kind; id: string; x: number; y: number; width: number; height: number } | null = null;

    // En mode édition : redimensionnement et sélection multiple. Le déplacement est dans useDragAndDrop.
    const onPointerDown = (event: PointerEvent) => {
      if (!editing || event.button !== 0) return;
      const target = event.target as Element;
      const node = nodeOf(target);
      if (!node) return;
      if (target.closest('[data-tb-resize]')) {
        const { width, height } = node.element.getBoundingClientRect();
        resize = { kind: node.kind, id: node.id, x: event.clientX, y: event.clientY, width, height };
        event.preventDefault();
      } else if ((event.shiftKey || event.ctrlKey || event.metaKey) && !event.altKey && node.kind !== 'level') {
        pick(`${node.kind}:${node.id}`);
        event.preventDefault();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!resize) return;
      const dx = event.clientX - resize.x;
      const dy = event.clientY - resize.y;
      const patch: Record<string, string> = {};
      if (Math.abs(dx) > 3) patch.width = `${Math.max(16, Math.round(resize.width + dx))}px`;
      if (Math.abs(dy) > 3) patch.height = `${Math.max(16, Math.round(resize.height + dy))}px`;
      if (Object.keys(patch).length)
        run({ type: 'update', kind: resize.kind, id: resize.id, patch }, `resize:${resize.id}`);
    };

    const onPointerUp = () => {
      resize = null;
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
