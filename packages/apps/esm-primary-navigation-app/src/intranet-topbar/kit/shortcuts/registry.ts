import { useMemo, useSyncExternalStore } from 'react';
import { getGlobalStore } from '@egen-civitas/esm-framework';
import { type Binding, isBinding, type ShortcutAction } from './model';

// =============================================================================
//  Registre des actions à raccourci et de leurs surcharges.
//  Les actions sont publiées dans un store GLOBAL : un moteur (ou un écran de réglages) peut toutes les lister,
//  comme les extensions. Priorité d'un raccourci : utilisateur > configuration > proposition de l'app.
// =============================================================================

export const SHORTCUT_STORE = 'egen-shortcuts';
export const SHORTCUT_STORAGE_KEY = 'egen:shortcuts';

export type Bindings = Record<string, Binding>;
export interface ShortcutRegistryState {
  actions: Record<string, ShortcutAction>;
}

export const getShortcutStore = () => getGlobalStore<ShortcutRegistryState>(SHORTCUT_STORE, { actions: {} });

/** Déclare des actions ; rend la fonction qui les retire (à appeler au démontage de l'app). */
export function registerShortcutActions(actions: readonly ShortcutAction[]): () => void {
  const store = getShortcutStore();
  store.setState({
    actions: { ...store.getState().actions, ...Object.fromEntries(actions.map((a) => [a.id, a])) },
  });
  return () => {
    const next = { ...store.getState().actions };
    actions.forEach((a) => delete next[a.id]);
    store.setState({ actions: next });
  };
}

// ---- Surcharges de l'utilisateur (ce navigateur), synchronisées entre onglets -----------------------------------

const listeners = new Set<() => void>();
const read = () => {
  try {
    return window.localStorage.getItem(SHORTCUT_STORAGE_KEY);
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

/** Ne garde que des raccourcis bien formés (stockage et configuration sont des données externes). */
export function sanitizeBindings(raw: unknown): Bindings {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([, keys]) => isBinding(keys))) as Bindings;
}

const parse = (raw: string | null): Bindings => {
  try {
    return sanitizeBindings(raw ? JSON.parse(raw) : null);
  } catch {
    return {};
  }
};

/** `[]` désactive le raccourci ; `null` revient à la configuration ou à la proposition de l'app. */
export function setUserBinding(id: string, keys: Binding | null) {
  const next: Bindings = { ...parse(read()) };
  if (keys === null) delete next[id];
  else if (isBinding(keys)) next[id] = keys;
  try {
    window.localStorage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error('[raccourcis] enregistrement impossible', error);
  }
  listeners.forEach((l) => l());
}

export const resolveBinding = (action: ShortcutAction, user: Bindings, configured: Bindings): Binding =>
  user[action.id] ?? configured[action.id] ?? action.defaultKeys;

/** Résolveur à jour des raccourcis effectifs. */
export function useBindings(configured?: unknown): (action: ShortcutAction) => Binding {
  const raw = useSyncExternalStore(subscribe, read);
  return useMemo(() => {
    const user = parse(raw);
    const config = sanitizeBindings(configured);
    return (action: ShortcutAction) => resolveBinding(action, user, config);
  }, [raw, configured]);
}
