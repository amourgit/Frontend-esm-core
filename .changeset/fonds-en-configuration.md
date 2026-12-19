---
'@egen/ui-kit': minor
---

Les fonds de page sont entièrement déclarés par la configuration d'`esm-layout-app` : les niveaux app et page sont des
éléments de `page.fond`, le fond du système (dégradé aux couleurs du thème) est posé par défaut, et `RegionsRoot` ne
connaît plus rien des fonds. `page.fond` passe sous tout l'arbre à toute profondeur (`z-index` minimal).
