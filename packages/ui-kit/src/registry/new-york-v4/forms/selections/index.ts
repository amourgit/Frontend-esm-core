// ============================================================================
//  Catégorie « selections »
//  Composants de sélection dans une liste d'options (popover/dropdown avec
//  déclencheur, recherche optionnelle, rendu personnalisable) — organisations,
//  langues, utilisateurs, rôles, etc.
//
//  Composants Tailwind (design copié à l'identique, entièrement configurables
//  par le consommateur via props / classNames) : MorphSelect (trigger qui se
//  morphe en panneau), Autocomplete (capsule Material 3, multi-sélection,
//  création), Combobox (déclencheur + recherche, style shadcn), AsyncSelect
//  (options chargées de façon asynchrone : recherche serveur ou liste préchargée,
//  pagination, multi-sélection).
// ============================================================================
export * from './select-popover/index';
export * from './interactive-selector/index';
export * from './morph-select/index';
export * from './autocomplete/index';
export * from './combobox/index';
export * from './async-select/index';
