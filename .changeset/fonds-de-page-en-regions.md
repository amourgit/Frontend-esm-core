---
'@egen/ui-kit': minor
'@egen/esm-app-shell': minor
---

Les fonds de page suivent l'arbre de régions : nouvelle région `page.fond`, niveaux système < app < page
(`<PageBackground level="app">`), restauration du niveau inférieur en quittant une page. Le rendu passe par la
racine des régions : `renderPageBackground` n’est plus appelé par le shell.
