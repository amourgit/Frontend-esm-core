# @egen-civitas/esm-not-found-app

## 1.0.1

### Patch Changes

- 3ac2944: La page 404 ne s'appuie plus sur une liste de routes écrite en dur dans `routes.json` : elle compare les apps actives sur l'URL courante à celles actives sur une URL sonde (`checkActivityFunctions` de single-spa) et ne s'affiche que si aucune page n'est enregistrée pour la route. Corrige l'affichage de la 404 par-dessus toute app EXTERNE (ex. une app Module Federation ajoutée au démarrage), dont la route n'existe qu'à l'exécution. Le garde-fou `check-nav-routes` impose désormais que le `routeRegex` reste un fourre-tout.
- 428fc69: Nouvelle app « Sites » (route `sites`) : choix d'un site (carrousel, recherche, filtres) puis espace du site en pages distinctes (`applications`, `membres`, `ressources`, `taches`, `activite`, `parametres`), construites avec les composants `sites` du styleguide. Sa navigation est injectée dans le niveau 2 de la TopBar (slot `topbar-level2-nav`, espace Intranet) : section « Sites » avec « Tous les sites » et une entrée par direction. La route `sites` est exclue du `routeRegex` de `esm-not-found-app`.
