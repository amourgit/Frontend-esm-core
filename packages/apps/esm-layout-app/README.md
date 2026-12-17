# @egen/esm-layout-app

Ossature par défaut de la page : l'arbre de **régions** que les autres apps remplissent. Aucun composant : l'app ne
déclare que la clé `regions` de `src/routes.json`, à `regionsRank: -10` (le rang le plus bas).

```
page
├── page.haut                (barre du haut)
├── page.corps
│   ├── page.rail-gauche
│   ├── page.zone-gauche
│   ├── page.principal       (pages des apps)
│   ├── page.espace-travail
│   ├── page.zone-droite
│   └── page.rail-droite
├── page.bas
└── page.pied
```

- Une app place sa page ou son composant dans l'une de ces régions (`"region": "page.principal"` dans sa page, ou
  `meta.region` d'une extension) ; elle peut aussi y créer des sous-régions, à toute profondeur.
- Chaque région du squelette est `keep` : elle ne change pas de parent.
- Rang le plus bas : toute autre app, le déploiement ou l'utilisateur peut surcharger n'importe quel réglage, ou
  proposer une autre ossature complète sous `page`.
- État : **ossature dormante**. Les conteneurs historiques du shell (`egen-top-nav-app-container`, etc.) restent la
  mise en page effective jusqu'à la migration (voir `docs/SUIVI-SHELL-REGIONS.md`, étapes 4 et 5).
