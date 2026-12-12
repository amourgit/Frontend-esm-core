---
'@egen/ui-kit': patch
---

Vitrine (esm-ui-kit-app) : organisation alignée sur le paquet. Taxonomie unique (`kit/taxonomy.ts`) en deux familles — Composants (sections du registry, ordre de `layers.json`) et Démos (examples, blocks, charts) ; le dossier `catalog/<groupe>/` est le groupe d'affichage (champ `group` supprimé, `grid-menu` rangé dans `grid`). Toutes les sections sont listées, y compris sans fiche. `add-component.mjs` ne génère plus de `group` ; `derive-groups.mjs` supprimé.
