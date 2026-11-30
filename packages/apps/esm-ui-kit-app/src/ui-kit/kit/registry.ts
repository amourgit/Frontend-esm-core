import type { UiKitComponentEntry } from './types';

// =============================================================================
//  Registry du UI Kit — auto-découverte du catalog
//
//  Chaque `src/ui-kit/catalog/<catégorie>/<nom>/index.tsx` exporte par défaut
//  une UiKitComponentEntry. Le glob les charge tous (eager) : déposer le dossier
//  suffit à voir le composant apparaître dans la vitrine au prochain build /
//  rechargement du serveur de dev.
//
//  Le catalog ne contient QUE la vitrine (données de démo, actions, doc) : les
//  composants eux-mêmes vivent dans @egen/ui-kit (packages/ui-kit) et sont
//  importés par les entrées — l'app reste un consommateur comme n'importe quelle
//  app du core.
//
//  Convention d'organisation : rangé par catégorie (`data/`, `forms/`,
//  `feedback/`, `layout/`, `navigation/`, `media/`, `autres/`…), ce qui permet
//  de filtrer et de s'y retrouver quand la bibliothèque grandit.
// =============================================================================

const modules = import.meta.glob('../catalog/*/*/index.tsx', { eager: true });

const isEntry = (value: unknown): value is UiKitComponentEntry =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as UiKitComponentEntry).name === 'string' &&
  // `component` peut être une fonction classique OU un composant exotique
  // (forwardRef/memo → objet avec $$typeof) : les deux sont rendables par
  // React.createElement.
  (typeof (value as UiKitComponentEntry).component === 'function' ||
    (typeof (value as UiKitComponentEntry).component === 'object' &&
      (value as UiKitComponentEntry).component !== null &&
      '$$typeof' in (value as UiKitComponentEntry).component));

/** Extrait `<catégorie>` depuis la clé du glob `../catalog/<cat>/<nom>/index.tsx`. */
const categoryOf = (key: string): string | undefined => {
  const match = key.match(/catalog\/([^/]+)\/[^/]+\/index\.tsx$/);
  return match?.[1];
};

export const uiKitComponents: UiKitComponentEntry[] = Object.entries(modules)
  .map(([key, mod]) => {
    const entry = (mod as { default?: unknown }).default;
    if (!isEntry(entry)) return undefined;
    const category = categoryOf(key);
    return category ? { ...entry, category } : entry;
  })
  .filter((entry): entry is UiKitComponentEntry => !!entry)
  .sort((a, b) => (a.category ?? '').localeCompare(b.category ?? '') || a.name.localeCompare(b.name));
