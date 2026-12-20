---
'@egen/ui-kit': minor
---

Les rails sont rendus par l'arbre de régions : chaque option est un élément placé dans la région de son groupe
(`page.rail-gauche.groupe.haut`…), le placement et le glisser-déposer sont ceux du moteur de régions. Le système des rails
indexe les régions `groupe.*` pour l'ouverture de zones (clic droit sur un groupe ou sur une option, en mode édition).
`meta.group` range une option dans un groupe nommé. Le glisser-déposer et « Déplacer vers » propres aux rails, et leur
stockage de placement, sont retirés.
