# @egen/ui-kit

## 0.27.0

### Minor Changes

- 779c8e7: Annuaire et fiche du personnel passent sur la mise en page commune `ThreeColumnsLayout`, qui gagne en-tête, pied, blocs nommés et décor de fond.

## 0.26.0

### Minor Changes

- a1a5b7a: Ajout de `RegionLayout` et `ThreeColumnsLayout` (`@egen/ui-kit/internal`) : mises en page sur le système de régions, surchargeables et ouvertes aux extensions.

## 0.25.0

### Minor Changes

- 083d6fc: Ajout de `ResourceCard` et `ResourceCardGrid` (registry `layout/cards`) : carte 24/31 à voile dépoli dépliable, en grille filetée 4/2/1 colonnes.

## 0.24.4

### Patch Changes

- dee22a9: Requiert `@egen-civitas/esm-api` 4.3.0 et `@egen-civitas/esm-theme` 3.1.0.

## 0.24.3

### Patch Changes

- 3109a45: `meta.visibility` est lu avec son type publié (`ToolWindowVisibility`) ; sa validation est celle du contrat `esm-extensions`.

## 0.24.2

### Patch Changes

- e949dcf: Requiert `@egen-civitas/esm-extensions` 3.7.0 (`meta.visibility`).

## 0.24.1

### Patch Changes

- 297bbe3: Requiert `@egen-civitas/esm-extensions` 3.6.0 : `meta.opening` et `meta.group` sont lus avec leurs types publiés.

## 0.24.0

### Minor Changes

- 3e652ab: Les zones sont rendues par l'arbre de régions : chaque zone est un élément de `page.zone-gauche` / `page.zone-droite` / `page.zone-bas`, ses compartiments (et poignées entre eux) sont les éléments de la région `…groupe.compartiments`. Plus d'hôte ni de racine React propre aux zones ; `renderWorkbench` est retiré.

## 0.23.0

### Minor Changes

- 15c920d: Visibilité des options de rail par règle : `meta.visibility` (`rule`, `dimensions`, `hidden`, `requiresActiveApp`) avec la syntaxe des régions, appliquée par le moteur à l'élément de l'option et remplaçable par les couches de configuration. Une option non visible n'ouvre plus sa zone ; `requiresActiveApp` l'emporte sur `meta.global`.

## 0.22.2

### Patch Changes

- 9bc4fea: Rails : retrait du CSS de l'ancien glisser-déposer (groupes, séparateurs, survol), et tests du clic droit sur une option et sur un groupe en mode édition.

## 0.22.1

### Patch Changes

- fb125b4: `RegionsRoot` ne peut plus importer le workbench (règle de couches `layout` → `workspaces`) : les options de rail
  s'enregistrent comme contributions de l'arbre via `lib/region-contributors`, rendues par le fournisseur de régions.
  Aucun changement d'API.

## 0.22.0

### Minor Changes

- 80f2933: Les rails sont rendus par l'arbre de régions : chaque option est un élément placé dans la région de son groupe
  (`page.rail-gauche.groupe.haut`…), le placement et le glisser-déposer sont ceux du moteur de régions. Le système des rails
  indexe les régions `groupe.*` pour l'ouverture de zones (clic droit sur un groupe ou sur une option, en mode édition).
  `meta.group` range une option dans un groupe nommé. Le glisser-déposer et « Déplacer vers » propres aux rails, et leur
  stockage de placement, sont retirés.

## 0.21.0

### Minor Changes

- 7c60873: Groupes de rail libres : une option se range dans un groupe nommé (`meta.group`) au lieu des seuls groupes haut et bas ;
  `registerRailGroup` nomme un groupe et le place au début ou à la fin du rail. Glisser-déposer, menu « Déplacer vers »,
  clic droit sur le groupe et mémorisation couvrent tous les groupes. `top` et `bottom` restent les groupes par défaut.

## 0.20.0

### Minor Changes

- 5265880: Ouverture de zones libre et configurable, séparée du placement des options dans les rails : une option (ou un groupe) peut
  ouvrir n'importe quelle zone (gauche, droite, basse), quel que soit son rail. Configuration déclarée par l'app
  (`meta.opening`) ou choisie par l'utilisateur (clic droit sur l'option ou sur le groupe, « S'ouvre dans »). Sans
  configuration, la zone suit la position comme avant.

## 0.19.1

### Patch Changes

- 1f77351: Suppression de la règle CSS `html[data-public-route]` : la page 404 masque le chrome par une couche de régions (`esm-not-found-app`), le login par une règle de route de l'ossature.

## 0.19.0

### Minor Changes

- 7a14cdd: Nouveau `RegionPageHeader` : l'en-tête de page en régions en bloc (identité = pictogramme + titre, actions) ; les actions ne passent jamais du côté de l'identité, et inversement.

## 0.18.0

### Minor Changes

- 1b750a8: Nouveaux `RegionForm` (formulaire dont chaque section est un bloc : un champ se réordonne dans sa section sans en sortir, le bouton d'envoi reste dans la zone d'actions, lié au formulaire par `form`) et `RegionPanel` (panneau latéral en zones : en-tête, corps qui défile, pied d'actions en bloc).

## 0.17.0

### Minor Changes

- 1968352: Les fonds de page sont entièrement déclarés par la configuration d'`esm-layout-app` : les niveaux app et page sont des
  éléments de `page.fond`, le fond du système (dégradé aux couleurs du thème) est posé par défaut, et `RegionsRoot` ne
  connaît plus rien des fonds. `page.fond` passe sous tout l'arbre à toute profondeur (`z-index` minimal).
- 8f50a34: Les composants distribués (`Button`, `Card`, `Alert`, `Badge`, `Input`, `Textarea`, `Progress`, `Skeleton`, `Avatar`, `Table`, `Checkbox`, `Switch`, `Slider`, `Separator`, `Label`, `Accordion`) acceptent `regionId` / `regionSettings` et s'enveloppent alors dans un conteneur de région, par la distribution (`@egen/ui-kit/ui`, `@egen/ui-kit/components/ui/*`) et non dans le code du registre. Réglages de départ (taille `auto`) dans `distribution/component-regions.json`. Sans `regionId`, le composant s'affiche tel quel ; avec `regionId` et sans `RegionsProvider` autour, l'instance monte son propre fournisseur léger (aucune extension) : l'app n'a rien à poser.

## 0.16.0

### Minor Changes

- 97e5fbb: Nouvelle section `agent` et son premier composant, `ParticleAgent` : la figure de particules de l'agent. WebGL pur,
  aucune dépendance, couleurs prises au thème. 21 états (dont observation, rédaction, code, chargement, alerte, réussite,
  hors ligne, respiration), 16 humeurs avec yeux, sourcils, nez, bouche et joues, 8 morphologies, 6 visages et 8 figures
  nommées. Posable partout, y compris dans le fond du système (`esm-layout-app` : `egen-fond-particle-agent`).

## 0.15.0

### Minor Changes

- c264129: Nouveau `RegionCard` (+ `RegionCardsProvider`) : une carte dont l'en-tête, le contenu et la zone d'actions sont des régions en bloc. Rien de ce qu'elle contient n'en sort ; sa zone d'actions est un bloc à son tour, si bien que « Enregistrer » se réordonne mais ne quitte jamais sa zone.

## 0.14.0

### Minor Changes

- 1826e4c: Les fonds de page suivent l'arbre de régions : nouvelle région `page.fond`, niveaux système < app < page
  (`<PageBackground level="app">`), restauration du niveau inférieur en quittant une page. Le rendu passe par la
  racine des régions : `renderPageBackground` n’est plus appelé par le shell.

### Patch Changes

- 3881c28: `OverlayPortal` : prop `anchorRef`, les clics sur le déclencheur ne sont plus des clics extérieurs (le second clic referme au lieu de rouvrir).

## 0.13.0

### Minor Changes

- 01b9e67: Deux fonds animés configurables dans `layout` : `GlassTiles` (mur de tuiles de verre) et `MeshGradient`
  (dégradé animé), bâtis sur un socle commun `ShaderSurface`. Aucune nouvelle dépendance.
  Tous les défauts et presets suivent les tokens du thème courant, `--background` restant dominant.

## 0.12.1

### Patch Changes

- dde262a: `#egen-apps-container` n'impose plus de hauteur minimale (`min-height: 400px` supprimé) : la zone des applications
  suit l'espace disponible, et une app qui déclare `data-egen-fill` l'occupe entièrement.

## 0.12.0

### Minor Changes

- a72326b: Traduction des libellés déclarés par les apps : nouveaux `useModuleTranslations` (charge l'espace de noms de l'app
  déclarante et rafraîchit à la langue / au chargement, même si i18next n'existe pas encore au montage) et
  `translateModule` (toujours une chaîne, repli sur le texte déclaré). Les rails, le menu et le panneau de section les
  utilisent : leurs titres suivent enfin la langue.

## 0.11.1

### Patch Changes

- 5fd188e: La TopBar suit la taille de son contenu : plus aucune hauteur imposée (conteneur, variable
  `--egen-navbar-height` à `0px` avant mesure, mode hors ligne) et pleine largeur explicite.

## 0.11.0

### Minor Changes

- 15ad899: Rails : réorganisation (glisser-déposer, menu) permise seulement en mode édition.

## 0.10.0

### Minor Changes

- 0e73a33: Nouveau composant `CoinRackSelector` (`@egen/ui-kit/components/media/coin-rack-selector`) : sélecteur 3D entièrement
  piloté par props (dispositions, socles, formes, finitions, effets, animations, préréglages, rendus sur mesure), avec
  repli sans WebGL. `three` est chargé à la demande et le composant reste hors du barrel racine.

## 0.9.1

### Patch Changes

- 7f57328: CardModal : sans voile (`showOverlay={false}`), le modal ne bloque plus les clics sur la page.

## 0.9.0

### Minor Changes

- e504854: Nouveau composant `RadialOrbitalTimeline` (data) : chronologie radiale configurable, variantes et couleurs issues du thème.

## 0.8.0

### Minor Changes

- b354858: Nouveau composant `HeroCarousel` (media/carousel) : dispositions, transitions, animations de texte et effets configurables, préréglages et rendus sur mesure.

## 0.7.0

### Minor Changes

- ecd2e13: `createFilterPredicate` : le jeu de filtres est préparé une seule fois par liste, au lieu d'une fois par élément.

## 0.6.0

### Minor Changes

- 6011eb9: La barre de filtres et la validation des champs passent par `@egen-civitas/esm-matching` (nouvelle dépendance pair).

## 0.5.1

### Patch Changes

- 06044a2: Vitrine (esm-ui-kit-app) : organisation alignée sur le paquet. Taxonomie unique (`kit/taxonomy.ts`) en deux familles — Composants (sections du registry, ordre de `layers.json`) et Démos (examples, blocks, charts) ; le dossier `catalog/<groupe>/` est le groupe d'affichage (champ `group` supprimé, `grid-menu` rangé dans `grid`). Toutes les sections sont listées, y compris sans fiche. `add-component.mjs` ne génère plus de `group` ; `derive-groups.mjs` supprimé.

## 0.5.0

### Minor Changes

- af11ab6: Rails du workbench : dans chaque groupe du haut, les options en compartiment séparé sont rangées sous celles en zone par défaut, avec une séparation design (ligne qui se trace à l'apparition) ; le rangement suit en temps réel les changements d'ouverture, les boutons glissant vers leur nouvelle place (animation coupée pendant un glisser-déposer et avec `prefers-reduced-motion`). Le menu contextuel s'ouvre désormais à la hauteur de l'option, décalé du rail et du côté opposé. Ajouts : `opensSeparatelyIn`, `partitionByOpening`.

## 0.4.1

### Patch Changes

- da112be: Menu contextuel des rails : même panneau « glass » que le menu du profil de la TopBar (`StaggeredDropdown` + `Card variant="glass"`), extrait dans `rail-context-menu.component.tsx`, et libellés raccourcis (« Gauche · haut », « Ouverture », « Zone par défaut », « Compartiment séparé », « Position d'origine », « Tout réinitialiser »), avec une précision courte en retrait (`hint`).

## 0.4.0

### Minor Changes

- 740803b: Rails du workbench : le **mode d'ouverture** de la zone d'une option (compartiment par défaut ou compartiment séparé, comme le fait `esm-ui-kit-app`) se règle à chaud dans le menu contextuel du bouton (« Ouverture de la zone »), quel que soit l'emplacement de l'option. `meta.compartment` reste la proposition de l'app ; le choix est mémorisé avec la disposition (`modes`, `localStorage`) et se rouvre aussitôt si l'option est ouverte. « Rétablir l'emplacement proposé » rend aussi le mode de l'app.

  Le menu est désormais composé de sections indépendantes (`rail-menu.ts`) : `registerRailMenuSection`, `buildRailMenu`. Ajouts : `setToolWindowOpenMode`, `applyOpenMode`, `proposedOpenMode`, `RailOpenMode` ; `ToolWindow` expose `proposedMode` et `openMode`.

## 0.3.0

### Minor Changes

- a6b5cb9: Rails du workbench : l'emplacement d'une option est désormais une **proposition** de l'app (slot + `meta.rail` + `meta.order`), modifiable à chaud par glisser-déposer (`@dnd-kit`, un seul contexte pour les deux rails) ou par le menu contextuel du bouton. La zone ouverte découle de la position courante (rail gauche haut → zone gauche, rail droit haut → zone droite, groupe bas → zone basse) et le contenu reste rendu par le slot déclaré. Une option ouverte qui change de zone s'y rouvre. Seules les surcharges sont mémorisées (`localStorage`, `egen-workbench-rail-layout`).

  Ajouts : `railLayoutStore`, `resetRailLayout`, `moveToolWindow`, `restoreToolWindowPlacement`, `resolveToolWindowZone`, `WorkbenchRails`, `useRailLayout`. `openToolWindow` / `toggleToolWindow` / `closeToolWindow` ouvrent la zone réelle de l'option (l'ancre passée n'est qu'un repli) : aucune modification requise côté apps.

## 0.2.0

### Minor Changes

- 47beb6c: Première publication du ui-kit.

  - Surfaces : `@egen/ui-kit` (sans état), `@egen/ui-kit/internal` (runtime : modales, workspaces, thème — singleton fourni par le shell), `@egen/ui-kit/components/<section>/<nom>`.
  - Distribution par copie : registre shadcn dans `dist/r/` (`@egen/ui-kit/r/*`), thème optionnel `theme`.
  - Rupture par rapport aux sources du dépôt : `components/autres/*` est réparti par section, les démos ne sont plus dans le paquet ;
    `node node_modules/@egen/ui-kit/scripts/migrate-autres.mjs src` migre une app.
