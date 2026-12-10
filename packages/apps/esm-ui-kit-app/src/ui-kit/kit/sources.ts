import sources from '@egen-civitas/ui-kit/sources.json';

// =============================================================================
//  Sources externes de composants (registries open-source)
//
//  La liste vit dans packages/ui-kit/sources.json (à côté du script d'import).
//  L'import se fait via :
//    yarn workspace @egen-civitas/ui-kit add:component <source> <composant> --category=<cat>
//    yarn workspace @egen-civitas/ui-kit add:component <source> --all        (→ section du registry)
//  Les fichiers atterrissent dans packages/ui-kit/src/components/<cat>/<nom>/
//  et un stub de vitrine est généré dans catalog/<cat>/<nom>/.
// =============================================================================

export interface UiKitSource {
  name: string;
  registry: string;
  description?: string;
}

export const uiKitSources: UiKitSource[] = sources as UiKitSource[];
