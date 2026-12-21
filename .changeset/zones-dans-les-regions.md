---
'@egen/ui-kit': minor
---

Les zones sont rendues par l'arbre de régions : chaque zone est un élément de `page.zone-gauche` / `page.zone-droite` / `page.zone-bas`, ses compartiments (et poignées entre eux) sont les éléments de la région `…groupe.compartiments`. Plus d'hôte ni de racine React propre aux zones ; `renderWorkbench` est retiré.
