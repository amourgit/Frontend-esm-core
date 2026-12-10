# @egen-civitas/esm-informations-app

## 1.1.0

### Minor Changes

- 1fe62aa: Accueil : les sections ne sont plus codées en dur dans la page. `esm-home-app` expose le slot d'extensions `home-sections` (`SectionSlot`, en-têtes de section collants) et chaque app y branche sa propre section depuis son `routes.json` : Informations (À la une, Actualités, Annonces, Événements à venir — order 10 à 40), Annuaire (50), Sites (60), et « Nous suivre » côté Accueil (90). Composants, données d'exemple et tests des sections déplacés dans l'app propriétaire. Nécessite `@egen-civitas/esm-styleguide` >= 2.2.0 (`SectionSlot`, `SectionCard`) via `esm-app-shell` >= 2.6.5.

### Patch Changes

- 8927c98: Navigation de niveau 2 de la TopBar entièrement déclarée par les apps (slot `topbar-level2-nav`), contextualisée par espace (`workspaces`), avec entrées sans groupe, `sectionRoute` et surcharge du clic par app (`registerNavBehavior`). Plus aucune navigation codée en dur : maquette et sous-options de site supprimées. L'app home déclare son bouton Accueil.
- 9f238aa: Slots sans numéro de niveau, sur les versions publiées du framework (`esm-framework` 3.1, `esm-extensions` 2.4, `esm-styleguide` 3.3, `esm-app-shell` 2.8.2). Les apps déclarent leurs entrées de navigation sur `topbar-nav-slot` (au lieu de `topbar-level2-nav`, toujours lu par la TopBar et par le rail pour les apps déjà déployées ; `tools/check-nav-routes.mjs` accepte les deux). `esm-home-app` (et l'ancienne app d'assistant, retirée depuis) passent des anciens slots de région (`top-nav-level2-end-slot`, `top-nav-app-slot`) aux slots officiels `topbar-l2-right-slot` / `topbar-l2-left-slot` (même région, même rendu). La TopBar importe désormais `TOPBAR_NAV_SLOT` / `TOPBAR_LEVEL2_NAV_SLOT` du framework.
- Updated dependencies [47beb6c]
  - @egen-civitas/ui-kit@0.2.0
