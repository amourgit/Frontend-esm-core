---
'@egen/ui-kit': minor
---

Rails du workbench : le **mode d'ouverture** de la zone d'une option (compartiment par défaut ou compartiment séparé, comme le fait `esm-ui-kit-app`) se règle à chaud dans le menu contextuel du bouton (« Ouverture de la zone »), quel que soit l'emplacement de l'option. `meta.compartment` reste la proposition de l'app ; le choix est mémorisé avec la disposition (`modes`, `localStorage`) et se rouvre aussitôt si l'option est ouverte. « Rétablir l'emplacement proposé » rend aussi le mode de l'app.

Le menu est désormais composé de sections indépendantes (`rail-menu.ts`) : `registerRailMenuSection`, `buildRailMenu`. Ajouts : `setToolWindowOpenMode`, `applyOpenMode`, `proposedOpenMode`, `RailOpenMode` ; `ToolWindow` expose `proposedMode` et `openMode`.
