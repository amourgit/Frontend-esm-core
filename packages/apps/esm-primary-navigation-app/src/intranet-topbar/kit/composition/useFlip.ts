import { useCallback, useLayoutEffect, useRef } from 'react';

const measure = (element: HTMLElement) =>
  new Map(
    Array.from(element.querySelectorAll<HTMLElement>('[data-tb-key]'), (node) => [
      node.dataset.tbKey!,
      node.getBoundingClientRect(),
    ]),
  );

/**
 * Animation FLIP : quand la structure change (`signature`), chaque boîte glisse de son ancienne place à la nouvelle.
 * Rend `capture()`, pour mémoriser les positions juste avant un changement (dépôt d'un élément glissé).
 */
export function useFlip(root: React.RefObject<HTMLElement | null>, signature: string) {
  const rects = useRef(new Map<string, DOMRect>());
  const last = useRef(signature);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const animate = last.current !== signature && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    last.current = signature;
    const next = measure(element);
    const delta = (key: string) => {
      const before = rects.current.get(key);
      const after = next.get(key);
      return before && after ? [before.left - after.left, before.top - after.top] : [0, 0];
    };
    element.querySelectorAll<HTMLElement>('[data-tb-key]').forEach((node) => {
      if (!animate || typeof node.animate !== 'function') return;
      const key = node.dataset.tbKey!;
      if (!rects.current.has(key)) {
        node.animate([{ opacity: 0, transform: 'scale(.92)' }, {}], { duration: 220, easing: 'ease-out' });
        return;
      }
      // Le parent animé emporte déjà ses enfants : on n'anime que le déplacement propre à la boîte.
      const parent = node.parentElement?.closest<HTMLElement>('[data-tb-key]');
      const [x, y] = delta(key);
      const [px, py] = parent ? delta(parent.dataset.tbKey!) : [0, 0];
      const dx = x - px;
      const dy = y - py;
      if (dx || dy)
        node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: 260,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          composite: 'add',
        });
    });
    rects.current = next;
  });

  return useCallback(() => {
    if (root.current) rects.current = measure(root.current);
  }, [root]);
}
