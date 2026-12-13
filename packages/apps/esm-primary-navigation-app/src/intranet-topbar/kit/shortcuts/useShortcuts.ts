import { useEffect, useRef, useState } from 'react';
import { type Binding, holdKey, isBindingHeld, type ShortcutAction } from './model';

// =============================================================================
//  Exécution des raccourcis d'un ensemble d'actions. PROVISOIRE : le futur moteur central reprendra ce rôle à partir
//  du registre ; les déclarations d'actions, elles, ne changeront pas.
// =============================================================================

const typingIn = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest('input,textarea,select,[contenteditable="true"]'));

/**
 * Exécute les actions `press` et rend les identifiants des actions `hold` actuellement maintenues.
 * Rien pendant une saisie ; tout est relâché quand la fenêtre perd le focus.
 */
export function useShortcuts(
  actions: readonly ShortcutAction[],
  resolve: (action: ShortcutAction) => Binding,
  handlers: Record<string, () => void>,
  enabled: boolean,
): ReadonlySet<string> {
  const [active, setActive] = useState('');
  const latest = useRef({ actions, resolve, handlers });
  latest.current = { actions, resolve, handlers };

  useEffect(() => {
    if (!enabled) return;
    let keys = new Set<string>();
    let used = false;

    const held = () =>
      latest.current.actions
        .filter((a) => a.trigger === 'hold' && isBindingHeld(keys, latest.current.resolve(a)))
        .map((a) => a.id)
        .join(' ');
    const release = () => {
      keys = new Set();
      used = false;
      setActive('');
    };
    const onDown = (event: KeyboardEvent) => {
      if (typingIn(event.target)) return release();
      // Échap annule un geste en cours sans relâcher les touches encore enfoncées.
      if (event.code === 'Escape') return;
      keys = holdKey(keys, event);
      const now = held();
      used ||= Boolean(now);
      setActive(now);
      if (event.repeat) return;
      const { actions, resolve, handlers } = latest.current;
      const fired = actions.find((a) => a.trigger === 'press' && handlers[a.id] && isBindingHeld(keys, resolve(a)));
      if (fired) {
        event.preventDefault();
        handlers[fired.id]();
      }
    };
    const onUp = (event: KeyboardEvent) => {
      // Relâcher Alt ouvrirait le menu du navigateur sous Windows.
      if (used && event.code.startsWith('Alt')) event.preventDefault();
      keys.delete(event.code);
      if (!keys.size) used = false;
      setActive(held());
    };

    document.addEventListener('keydown', onDown);
    document.addEventListener('keyup', onUp);
    window.addEventListener('blur', release);
    return () => {
      document.removeEventListener('keydown', onDown);
      document.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', release);
      release();
    };
  }, [enabled]);

  return new Set(active ? active.split(' ') : []);
}
