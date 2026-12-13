import { useLayoutEffect, useRef } from 'react';

/** Animation FLIP : quand la structure change (`signature`), chaque boîte glisse de son ancienne place à la nouvelle. */
export function useFlip(root: React.RefObject<HTMLElement | null>, signature: string) {
  const rects = useRef(new Map<string, DOMRect>());
  const last = useRef(signature);
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const animate = last.current !== signature && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    last.current = signature;
    const next = new Map<string, DOMRect>();
    element.querySelectorAll<HTMLElement>('[data-tb-key]').forEach((node) => {
      const key = node.dataset.tbKey!;
      const rect = node.getBoundingClientRect();
      next.set(key, rect);
      if (!animate || typeof node.animate !== 'function') return;
      const before = rects.current.get(key);
      if (!before) {
        node.animate([{ opacity: 0, transform: 'scale(.92)' }, {}], { duration: 220, easing: 'ease-out' });
        return;
      }
      const dx = before.left - rect.left;
      const dy = before.top - rect.top;
      if (dx || dy)
        node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: 260,
          easing: 'cubic-bezier(.2,.8,.2,1)',
          composite: 'add',
        });
    });
    rects.current = next;
  });
}
