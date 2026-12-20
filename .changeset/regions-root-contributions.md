---
'@egen/ui-kit': patch
---

`RegionsRoot` ne peut plus importer le workbench (règle de couches `layout` → `workspaces`) : les options de rail
s'enregistrent comme contributions de l'arbre via `lib/region-contributors`, rendues par le fournisseur de régions.
Aucun changement d'API.
