import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const supported = () => typeof matchMedia === 'function';

function subscribe(onChange: () => void) {
  if (!supported()) return () => undefined;
  const query = matchMedia(QUERY);
  query.addEventListener?.('change', onChange);
  return () => query.removeEventListener?.('change', onChange);
}

/** Le système demande-t-il moins de mouvement ? Réagit au changement de réglage. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (supported() ? matchMedia(QUERY).matches : false),
    () => false,
  );
}
