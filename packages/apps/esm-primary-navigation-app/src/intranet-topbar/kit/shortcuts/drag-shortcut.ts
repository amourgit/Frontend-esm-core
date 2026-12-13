import { useEffect, useState, useSyncExternalStore } from 'react';

// =============================================================================
//  Raccourci « maintenir pour déplacer » — module autonome (rien ici ne connaît la composition).
//  Un raccourci = des codes physiques (`KeyboardEvent.code`) à MAINTENIR ensemble. Défaut : Alt de DROITE.
//  Priorité : préférence de l'utilisateur (ce navigateur) > configuration > défaut.
// =============================================================================

export const DEFAULT_DRAG_SHORTCUT: readonly string[] = ['AltRight'];
export const SHORTCUT_KEY = 'egen:topbar:drag-shortcut';

const valid = (keys: unknown): keys is string[] =>
  Array.isArray(keys) && keys.length > 0 && keys.length <= 4 && keys.every((k) => /^[A-Za-z0-9]{1,24}$/.test(k));

/**
 * Ajoute une touche à l'ensemble maintenu. AltGr (l'Alt droit des claviers AZERTY) s'accompagne sous Windows d'un
 * Ctrl gauche fictif : on le retire, sinon l'enregistrement d'un raccourci le retiendrait.
 */
export function holdKey(held: ReadonlySet<string>, event: Pick<KeyboardEvent, 'code' | 'key'>): Set<string> {
  const next = new Set(held).add(event.code);
  if (event.key === 'AltGraph') next.delete('ControlLeft');
  return next;
}

export const isShortcutHeld = (held: ReadonlySet<string>, shortcut: readonly string[]) =>
  shortcut.length > 0 && shortcut.every((code) => held.has(code));

const NAMES: Record<string, string> = {
  AltRight: 'Alt droit (AltGr)',
  AltLeft: 'Alt gauche',
  ControlRight: 'Ctrl droit',
  ControlLeft: 'Ctrl gauche',
  ShiftRight: 'Maj droite',
  ShiftLeft: 'Maj gauche',
  MetaLeft: 'Méta gauche',
  MetaRight: 'Méta droite',
  Space: 'Espace',
};
export const shortcutLabel = (keys: readonly string[]) =>
  keys.map((k) => NAMES[k] ?? k.replace(/^(Key|Digit)/, '')).join(' + ');

// ---- Préférence de l'utilisateur, synchronisée entre onglets ----------------------------------------------------

const listeners = new Set<() => void>();
const read = () => {
  try {
    return window.localStorage.getItem(SHORTCUT_KEY);
  } catch {
    return null;
  }
};
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function saveDragShortcut(keys: readonly string[] | null) {
  try {
    if (keys === null) window.localStorage.removeItem(SHORTCUT_KEY);
    else if (valid([...keys])) window.localStorage.setItem(SHORTCUT_KEY, JSON.stringify(keys));
  } catch (error) {
    console.error('[topbar] le raccourci n’a pas pu être enregistré', error);
  }
  listeners.forEach((l) => l());
}

export function useDragShortcut(configured?: readonly string[]): string[] {
  const raw = useSyncExternalStore(subscribe, read);
  try {
    const user = raw ? JSON.parse(raw) : null;
    if (valid(user)) return user;
  } catch {
    // préférence illisible : on retombe sur la configuration
  }
  return valid(configured) ? [...configured] : [...DEFAULT_DRAG_SHORTCUT];
}

// ---- Détection du maintien --------------------------------------------------------------------------------------

const typingIn = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest('input,textarea,select,[contenteditable="true"]'));

/**
 * `true` tant que le raccourci est maintenu. Jamais pendant une saisie (AltGr y sert à taper « @ », « # »…), et
 * désarmé dès qu'une touche étrangère au raccourci est frappée ou que la fenêtre perd le focus.
 */
export function useShortcutHeld(shortcut: readonly string[], enabled: boolean): boolean {
  const [held, setHeld] = useState(false);
  const signature = shortcut.join('+');

  useEffect(() => {
    if (!enabled) return;
    const codes = signature.split('+');
    let keys = new Set<string>();
    let used = false;
    const release = () => {
      keys = new Set();
      setHeld(false);
    };
    const onDown = (event: KeyboardEvent) => {
      if (typingIn(event.target)) return release();
      // Échap annule le déplacement en cours sans désarmer le raccourci encore enfoncé.
      if (event.code === 'Escape' && !codes.includes('Escape')) return;
      keys = holdKey(keys, event);
      // Une autre touche frappée = une combinaison de saisie ou d'application, pas un déplacement.
      const foreign = !codes.includes(event.code) && !(event.code === 'ControlLeft' && codes.includes('AltRight'));
      const armed = !foreign && isShortcutHeld(keys, codes);
      used ||= armed;
      setHeld(armed);
    };
    const onUp = (event: KeyboardEvent) => {
      keys.delete(event.code);
      // Relâcher Alt ouvrirait le menu du navigateur sous Windows.
      if (used && codes.includes(event.code) && event.code.startsWith('Alt')) event.preventDefault();
      if (!isShortcutHeld(keys, codes)) {
        used = false;
        setHeld(false);
      }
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
  }, [signature, enabled]);

  return held;
}
