import { uiKitCatalogModules } from './catalog-index.generated';
import type { UiKitComponentEntry } from './types';

// =============================================================================
//  Registry du UI Kit — catalogue des composants de la vitrine
//
//  Chaque `src/ui-kit/catalog/<groupe>/<nom>/index.tsx` exporte par défaut
//  une UiKitComponentEntry. Les modules sont listés dans
//  `catalog-index.generated.ts`, régénéré par `scripts/generate-catalog.mjs`
//  (appelé par rspack.config.js, vitest.config.ts et le script `typescript`) :
//  déposer le dossier suffit à voir le composant apparaître dans la vitrine au
//  prochain build / rechargement du serveur de dev.
//  (`import.meta.glob` n'est pas supporté par rspack — d'où l'index explicite.)
//
//  Le catalog ne contient QUE la vitrine (données de démo, actions, doc) : les
//  composants eux-mêmes vivent dans @egen/ui-kit (packages/ui-kit) et sont
//  importés par les entrées — l'app reste un consommateur comme n'importe quelle
//  app du core.
//
//  Convention d'organisation : `catalog/<groupe>/<nom>` où <groupe> est une section
//  du registry @egen/ui-kit (ui, forms, layout… — ordre de layers.json) ou un type de
//  démo (examples, blocks, charts) : voir kit/taxonomy.ts, source unique.
// =============================================================================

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

export const uiKitComponents: UiKitComponentEntry[] = uiKitCatalogModules
  .filter((mod): mod is typeof mod & { entry: UiKitComponentEntry } => isEntry(mod.entry))
  .map(({ category, entry }) => ({ ...entry, category }))
  .sort((a, b) => (a.category ?? '').localeCompare(b.category ?? '') || a.name.localeCompare(b.name));
