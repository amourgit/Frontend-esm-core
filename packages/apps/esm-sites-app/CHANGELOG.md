# @egen-civitas/esm-sites-app

## 1.1.0

### Minor Changes

- 1fe62aa: Accueil : les sections ne sont plus codées en dur dans la page. `esm-home-app` expose le slot d'extensions `home-sections` (`SectionSlot`, en-têtes de section collants) et chaque app y branche sa propre section depuis son `routes.json` : Informations (À la une, Actualités, Annonces, Événements à venir — order 10 à 40), Annuaire (50), Sites (60), et « Nous suivre » côté Accueil (90). Composants, données d'exemple et tests des sections déplacés dans l'app propriétaire. Nécessite `@egen-civitas/esm-styleguide` >= 2.2.0 (`SectionSlot`, `SectionCard`) via `esm-app-shell` >= 2.6.5.
- 428fc69: Nouvelle app « Sites » (route `sites`) : choix d'un site (carrousel, recherche, filtres) puis espace du site en pages distinctes (`applications`, `membres`, `ressources`, `taches`, `activite`, `parametres`), construites avec les composants `sites` du styleguide. Sa navigation est injectée dans le niveau 2 de la TopBar (slot `topbar-level2-nav`, espace Intranet) : section « Sites » avec « Tous les sites » et une entrée par direction. La route `sites` est exclue du `routeRegex` de `esm-not-found-app`.
- 6c25f5e: Les sélecteurs d'Espace et de Site sortent de la TopBar : la nouvelle app `@egen-civitas/esm-spaces-sites-app` les injecte par extension (slot neutre `topbar-slot`, `meta.topbar`) et gère les Espaces (liste ouverte, en configuration) et un arbre de sites à profondeur illimitée (cascade de sélecteurs). Le contexte actif est partagé par le store global `egen-spaces-sites`.

  `esm-primary-navigation-app` :

  - suppression de `WorkspaceAndSiteSelectorsColumn`, de `SiteContext`, du store d'espace, des données en dur (4 Espaces, 4 sites, applications de l'intranet) et de l'élément global `context-selectors` (et de sa clé de placement) ;
  - l'extension `workspace-selector-menu` (panneau latéral) devient `space-selector-menu` dans la nouvelle app ;
  - `WorkspaceProvider` lit l'Espace actif dans le store partagé ; le fil d'Ariane affiche toute la chaîne de sites du registre (et non plus une liste en dur) ;
  - le son de sélection et le callback `onShowNotification` disparaissent avec les sélecteurs (les confirmations passent par `showSnackbar`).

  `esm-sites-app` : déclare ses 4 sites dans le registre partagé (slot de données `sites-registry-slot`, `meta.site`).

### Patch Changes

- 9f238aa: Slots sans numéro de niveau, sur les versions publiées du framework (`esm-framework` 3.1, `esm-extensions` 2.4, `esm-styleguide` 3.3, `esm-app-shell` 2.8.2). Les apps déclarent leurs entrées de navigation sur `topbar-nav-slot` (au lieu de `topbar-level2-nav`, toujours lu par la TopBar et par le rail pour les apps déjà déployées ; `tools/check-nav-routes.mjs` accepte les deux). `esm-home-app` (et l'ancienne app d'assistant, retirée depuis) passent des anciens slots de région (`top-nav-level2-end-slot`, `top-nav-app-slot`) aux slots officiels `topbar-l2-right-slot` / `topbar-l2-left-slot` (même région, même rendu). La TopBar importe désormais `TOPBAR_NAV_SLOT` / `TOPBAR_LEVEL2_NAV_SLOT` du framework.
- Updated dependencies [47beb6c]
  - @egen-civitas/ui-kit@0.2.0
