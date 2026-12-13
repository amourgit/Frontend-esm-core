import { getGlobalStore } from '@egen-civitas/esm-framework';
import { applyCommand, type Command, type CommandResult } from './commands';
import { type Composition, emptyComposition, mergeLayers, sanitize } from './model';
import type { DiscoveredItem } from './tree';

// =============================================================================
//  Système de composition : mêmes principes que `createDimensionSystem` — couches (configuration < utilisateur),
//  commandes pures, port de persistance remplaçable, état publié dans un store global, synchronisé en direct.
// =============================================================================

export const COMPOSITION_STORE = 'egen-topbar-composition';
export const STORAGE_KEY = 'egen:topbar:composition';
const HISTORY = 50;

/** Tout ce qui touche l'extérieur. Un stockage serveur se branche ici (`save` asynchrone, `subscribe` temps réel). */
export interface CompositionPort {
  load(): unknown;
  save(data: Composition): void | Promise<void>;
  subscribe?(listener: (data: unknown) => void): () => void;
}

export function browserPort(key = STORAGE_KEY): CompositionPort {
  const parse = (raw: string | null) => {
    try {
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  };
  return {
    load() {
      try {
        return parse(window.localStorage.getItem(key));
      } catch {
        return null;
      }
    },
    save: (data) => window.localStorage.setItem(key, JSON.stringify(data)),
    subscribe(listener) {
      // Temps réel entre onglets et fenêtres d'un même navigateur.
      const onStorage = (e: StorageEvent) => e.key === key && listener(parse(e.newValue));
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },
  };
}

export interface CompositionState {
  user: Composition;
  canUndo: boolean;
  canRedo: boolean;
  /** Mode édition : contours, noms et glisser-déposer. */
  editing: boolean;
  error: string | null;
}

export const getCompositionStore = () =>
  getGlobalStore<CompositionState>(COMPOSITION_STORE, {
    user: emptyComposition(),
    canUndo: false,
    canRedo: false,
    editing: false,
    error: null,
  });

export interface CompositionView {
  base: Composition;
  items: readonly DiscoveredItem[];
  levels: readonly string[];
}

export function createCompositionSystem(port: CompositionPort = browserPort()) {
  const store = getCompositionStore();
  let past: Composition[] = [];
  let future: Composition[] = [];
  let lastKey = '';
  let lastAt = 0;

  const publish = (user: Composition, error: string | null = null) =>
    store.setState({ user, error, canUndo: past.length > 0, canRedo: future.length > 0 });

  const persist = (next: Composition, previous: Composition) => {
    const rollback = (e: unknown) => {
      console.error('[topbar] la composition n’a pas pu être enregistrée', e);
      publish(previous, 'PERSIST_FAILED');
    };
    try {
      void Promise.resolve(port.save(next)).catch(rollback);
    } catch (e) {
      rollback(e);
    }
  };

  const commit = (next: Composition) => {
    const previous = store.getState().user;
    publish(next);
    persist(next, previous);
  };

  return {
    start(): () => void {
      const apply = (data: unknown) => publish(sanitize(data));
      const data = port.load();
      if (data instanceof Promise) void data.then(apply);
      else apply(data);
      const onRemote = (remote: unknown) => {
        // Annuler ne doit pas écraser ce qu'un autre onglet vient d'écrire.
        past = [];
        future = [];
        apply(remote);
      };
      return port.subscribe?.(onRemote) ?? (() => {});
    },

    /** `coalesce` : des écritures rapprochées de même clé (saisie au clavier) ne font qu'un pas d'annulation. */
    execute(command: Command, view: CompositionView, coalesce = ''): CommandResult {
      const user = store.getState().user;
      const result = applyCommand(command, { ...view, user });
      if (result.ok === false) {
        store.setState({ error: result.error });
        return result;
      }
      const now = Date.now();
      if (!coalesce || coalesce !== lastKey || now - lastAt > 800) past = [...past.slice(1 - HISTORY), user];
      lastKey = coalesce;
      lastAt = now;
      future = [];
      commit(result.user);
      return result;
    },

    undo() {
      const previous = past.pop();
      if (!previous) return;
      future.push(store.getState().user);
      lastKey = '';
      commit(previous);
    },
    redo() {
      const next = future.pop();
      if (!next) return;
      past.push(store.getState().user);
      commit(next);
    },
    setEditing: (editing: boolean) => store.setState({ editing }),
    effective: (base: Composition) => mergeLayers(base, store.getState().user),
  };
}

export type CompositionSystem = ReturnType<typeof createCompositionSystem>;
