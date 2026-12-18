# esm-search-app

Recherche globale : le champ animé (GooeyInput) de la TopBar. L'app injecte son champ dans le `region-slot` (l'arbre de régions : l'emplacement se choisit à l'écran)
(extension `search`, voir `src/routes.json`) ; la TopBar ne connaît ni le champ ni sa destination.

- **Placement** : `meta.topbar` = `{ level: main, rank: 10, order: 0 }`, `global: true`.
- **Configuration** : `search.path` — route vers laquelle on navigue à la soumission (`?q=<requête>` ajouté). Par défaut
  `${egenSpaBase}/search`.
- **État de la TopBar** reçu en props (tous facultatifs) : `searchOpen`, `setSearchOpen`, `closePanels`, `isMobile`, `isDesktop`.
  Sans TopBar, le champ gère lui-même son ouverture.
