# @egen-civitas/esm-primary-navigation-app

## 10.0.0

### Major Changes

- 9dfba3e: Le thème, le plein écran et l'horloge sortent de la TopBar : `@egen-civitas/esm-appearance-app` injecte la bascule clair/sombre et le plein écran, `@egen-civitas/esm-clock-app` l'horloge, tous par extensions du slot neutre `topbar-slot` (`meta.topbar` : niveau `main`, région droite, ordres 70, 60 et 100, comme avant).

  Retirés de `esm-primary-navigation-app` : `ThemeToggleOption`, `FullscreenOption`, les éléments globaux `theme`, `fullscreen` et `clock` (et leurs clés de placement `topbar.placement`), et les styles de l'horloge. Les sons d'interface qui accompagnaient ces boutons disparaissent avec eux.

- 1376356: La TopBar ne contient plus de logo : il est injecté par la nouvelle app `@egen-civitas/esm-branding-app` (extension `brand-logo` sur le slot neutre `topbar-l1-left-slot`, configurable et modifiable à chaud, sans toucher à la TopBar).

  Changements dans `esm-primary-navigation-app` :

  - suppression du composant `EgenLogo`, de `brand.ts` et des styles de logo ;
  - l'élément global `brand` (logo + sélecteurs) est renommé `context-selectors` et ne porte plus que les sélecteurs d'espace et de site : la clé de placement `topbar.placement.brand` devient `topbar.placement.context-selectors` ;
  - dans une région, les extensions sont rendues AVANT les éléments globaux (règle transitoire : ces éléments migrent vers des apps), ce qui garde le logo injecté à gauche des sélecteurs ;
  - le son de clic du logo (`playXboxSound`) disparaît avec lui.

- 9d5a50a: La langue sort de la TopBar : la nouvelle app `@egen-civitas/esm-language-app` injecte le bouton de langue (extension du slot neutre `topbar-slot`, `meta.topbar` : niveau `main`, région droite, ordre 10), le lien « Changer de langue » du menu utilisateur (`user-panel-slot`) et la fenêtre `change-language-modal`.

  Retirés de `esm-primary-navigation-app` : `LanguageOption`, l'élément global `language` (et sa clé de placement), le dossier `components/change-language` (déplacé, historique git conservé), l'extension `change-language`, la modale `change-language-modal` et les traductions correspondantes (déplacées).

- 2cd7585: Le lanceur d'applications sort de la TopBar : `@egen-civitas/esm-launcher-app` injecte le séparateur et le bouton « Applications » (panneau lu dans le slot `app-menu-slot`, inchangé) par des extensions du slot neutre `topbar-slot` (`meta.topbar` : niveau `main`, région droite, ordres 20 et 30, comme avant). La config `externalRefLinks` déménage dans cette app.

  Retirés de `esm-primary-navigation-app` : `AppsMenuOption`, `TopBarOptionButton`, les éléments globaux `divider`, `apps` et `quick-access` (et leurs clés de placement `topbar.placement`), la config `externalRefLinks` et la clé de traduction `AppMenuTooltip`. Le panneau « Raccourcis » de la TopBar est supprimé (bouton mort : le slot `quick-access-slot` n'avait aucune extension ; l'app `esm-quick-access-app` passe par le rail droit).

- 922ece9: La navigation sort de la TopBar : `@egen-civitas/esm-navigation-app` injecte le menu déroulant et le fil d'Ariane par une extension du slot neutre `topbar-slot` (`meta.topbar` : niveau `navigation`, rang 20, région centre, ordre 0, comme avant). Elle porte aussi la lecture de l'Espace actif et des entrées `topbar-nav-slot` (contrat inchangé), ainsi que les extensions `link` et `breadcrumb-item`.

  Le fil d'Ariane ne contient plus aucune logique propre à une app : l'annuaire codé en dur (`/annuaire/<param>`, onglets, copie de `directoryData.ts`) disparaît. Une page publie désormais son propre contexte dans le store global `egen-breadcrumb-context` (contrat documenté dans le README de `esm-navigation-app`) ; `esm-annuaire-app` publie la fiche collaborateur.

  Retirés de `esm-primary-navigation-app` : `BreadcrumbNav`, `DropdownNavigation`, `WorkspaceContext` et les hooks/utilitaires de navigation, les éléments globaux (`global/` : l'élément `nav`, son placement, `NavContext`), la config `topbar.placement` et les extensions `link` / `breadcrumb-item`. Les sons d'interface de la navigation disparaissent avec elle. La TopBar ne déclare plus aucune extension.

- 02d6e76: La recherche sort de la TopBar : `@egen-civitas/esm-search-app` injecte le champ animé par une extension du slot neutre `topbar-slot` (`meta.topbar` : niveau `main`, région droite, ordre 0, comme avant). La config `search.path` déménage dans cette app.

  Retirés de `esm-primary-navigation-app` : l'élément global `search` (et sa clé de placement `topbar.placement`), `GooeyInput` (déplacé dans l'app de recherche), la config `search.path`, le callback mort `onOpenGlobalSearch` et `GlobalCallbacks`. Le son d'interface qui accompagnait le champ disparaît avec lui.

- c5a55a3: Le panneau latéral sort de la TopBar : `@egen-civitas/esm-side-panel-app` injecte le bouton et le `StaggeredMenuPanel` (contenu du slot `staggered-menu-slot`, inchangé) par une extension du slot neutre `topbar-slot` (`meta.topbar` : niveau `main`, région droite, ordre 110, comme avant).

  Retirés de `esm-primary-navigation-app` : `TopBarMenuPanel` (déplacé, avec son test et ses styles), l'élément global `menu-panel` (et sa clé de placement `topbar.placement`). Il ne reste qu'un élément global : `nav`.

- 6c25f5e: Les sélecteurs d'Espace et de Site sortent de la TopBar : la nouvelle app `@egen-civitas/esm-spaces-sites-app` les injecte par extension (slot neutre `topbar-slot`, `meta.topbar`) et gère les Espaces (liste ouverte, en configuration) et un arbre de sites à profondeur illimitée (cascade de sélecteurs). Le contexte actif est partagé par le store global `egen-spaces-sites`.

  `esm-primary-navigation-app` :

  - suppression de `WorkspaceAndSiteSelectorsColumn`, de `SiteContext`, du store d'espace, des données en dur (4 Espaces, 4 sites, applications de l'intranet) et de l'élément global `context-selectors` (et de sa clé de placement) ;
  - l'extension `workspace-selector-menu` (panneau latéral) devient `space-selector-menu` dans la nouvelle app ;
  - `WorkspaceProvider` lit l'Espace actif dans le store partagé ; le fil d'Ariane affiche toute la chaîne de sites du registre (et non plus une liste en dur) ;
  - le son de sélection et le callback `onShowNotification` disparaissent avec les sélecteurs (les confirmations passent par `showSnackbar`).

  `esm-sites-app` : déclare ses 4 sites dans le registre partagé (slot de données `sites-registry-slot`, `meta.site`).

- cf09c18: Fin de la réforme : la TopBar est un squelette neutre. Le registre d'éléments du kit (`registerTopBarItem`, `TopBarItem`, `useTopBarItems`, `hideOnSearch`, `visibleFrom`) est supprimé : tout ce qui s'affiche est une extension d'app du slot `topbar-slot`, placée par `meta.topbar`. Le module de sons d'interface (`xboxAudio.ts`, 822 lignes) et le son d'ouverture des panneaux disparaissent. Les règles `only` / `hide` / `hideGlobal` du layout-store portent désormais uniquement sur les noms d'extensions. Dépendances inutilisées retirées (`lucide-react`, `motion`, `@carbon/react`).
- 9b25ce6: La TopBar ne connaît plus la session ni le profil utilisateur : ils passent dans la nouvelle app `@egen-civitas/esm-user-profile-app`, qui injecte son menu par extension (slot neutre `topbar-l1-right-slot`, ordre 90, à la place historique) et porte le garde d'authentification et la redirection de la racine.

  Changements dans `esm-primary-navigation-app` :

  - le garde d'authentification (renvoi vers la connexion d'un utilisateur sans session) et la page de redirection racine (`redirect`) sont retirés ; la TopBar rend toujours sa pile de niveaux ;
  - l'élément global `user` (et la clé de placement `topbar.placement.user`), le composant `UserMenuOption`, l'extension `default-user-panel` et les traductions `userMenu*` sont retirés (déplacés dans l'app dédiée) ;
  - une région rend désormais ses éléments globaux ET ses extensions dans un seul ordre, trié par niveau puis par `order` (celui de l'élément, ou celui du `routes.json` de l'extension ; à `order` égal, l'extension passe avant). Cela remplace la règle transitoire « extensions avant éléments » ;
  - chaque slot d'une région est enregistré par une instance cachée, pour que la configuration `extensionSlots` d'un déploiement (ajouts, retraits) soit toujours prise en compte ;
  - test d'architecture : la TopBar ne doit contenir aucune logique de session.

### Minor Changes

- 27ebdf7: TopBar : les niveaux sont DÉCLARÉS par les apps, plus rien n'est figé dans la TopBar. Un seul slot neutre, `topbar-slot`, remplace tous les slots `topbar-l<N>-<région>-slot` (ex. `topbar-l1-right-slot`, éradiqué) et les slots historiques `top-nav-*` ; chaque app y attache son composant et déclare son placement dans `meta.topbar` : `level` (nom choisi par l'app, créé s'il n'existe pas, partagé si une autre app le déclare aussi), `rank` (position du niveau dans la pile), `region` (`left` | `center` | `right` | `background`), `order`, et `before` / `after` (position par référence à une autre extension, même d'une autre région du niveau ; cycles et références absentes gérés sans erreur). Pile de niveaux : `topbar.levels.{order,hidden,keep,max}` (remplace `min` / `max` / `disabled` numériques) ; le contenu d'un niveau non rendu s'affiche sur le niveau précédent. `topbar.placement` prend `"<niveau>:<région>"` ; le layout des apps (`egen-topbar-layout`) vise `<niveau>:<région>` et des niveaux par nom. Niveaux éphémères (annonces, `startsAt` / `expiresAt` / `ttl`) inchangés et placés sous la pile. Les apps du core (branding, profil, accueil) migrent vers `topbar-slot` ; `esm-primary-navigation-app` déclare ses propres niveaux `main` et `navigation`. L'ancien nom de slot de navigation `topbar-level2-nav` n'est plus lu (utiliser `topbar-nav-slot`). Garde-fous : `no-hardcoded-levels.test.ts` et `tools/check-nav-routes.mjs` refusent tout slot figé sur un niveau ou toute déclaration `meta.topbar` invalide. README et NAVIGATION mis à jour.
- 8927c98: Navigation de niveau 2 de la TopBar entièrement déclarée par les apps (slot `topbar-level2-nav`), contextualisée par espace (`workspaces`), avec entrées sans groupe, `sectionRoute` et surcharge du clic par app (`registerNavBehavior`). Plus aucune navigation codée en dur : maquette et sous-options de site supprimées. L'app home déclare son bouton Accueil.
- 9f238aa: TopBar : plus aucun niveau figé dans le code. Tous les niveaux partagent le même squelette (arrière-plan + régions gauche / centre / droite) ; l'habillage (`LevelSkin`) est choisi par l'hôte d'après la position de la rangée (`skinFor`), plus d'après un numéro de niveau (`TopBarLevels` : prop `primaryClasses` remplacée par `skinFor`, `PrimaryLevelClasses` par `LevelSkin`). Placement des éléments globaux centralisé dans `global/placement.ts` et configurable par `topbar.placement` (ex. `{ "clock": "l3-right" }`). Fichiers et composants sans numéro de niveau : `topbar-level1.scss` → `topbar-skeleton.scss` + `topbar-global-items.scss`, `BreadcrumbLevel2Nav` → `BreadcrumbNav`, `NavItem2` → `NavigationItem`. Slots historiques isolés dans `kit/legacy-slots.ts` (toujours honorés), nouveau slot `topbar-nav-start-slot`. Test de non-régression `no-hardcoded-levels.test.ts`. Documentation (README, NAVIGATION) mise à jour ; test `TopBarLevels` corrigé (calque d'arrière-plan).

### Patch Changes

- f0f2d89: Sélecteur de langue de la TopBar : le modal attend maintenant la requête de changement de langue, sort de l'état de chargement et affiche un message d'erreur en cas d'échec. Avant, une requête en échec laissait le bouton « Change » en chargement indéfiniment, sans aucun retour. Le modal ne plante plus si la session n'a pas d'utilisateur. Nouvelles clés de traduction `changeLanguageError` et `tryAgain` (en, fr).
- 63dd2ef: Plages `@egen-civitas/*` alignées sur les dernières versions publiées (`yarn deps:egen`) : racine, `resolutions` et toutes les apps ; `yarn.lock` régénéré.
- 73867ea: Nouveau logo EGEN (mascotte) : deux variantes — logo seul et logo + « EGEN » — centralisées dans `branding/` (source unique, avec masters, dérivés web, favicon et icône PWA). La topbar niveau 1, la page de connexion, « changer le mot de passe » et le pied de page de connexion utilisent désormais ces fichiers ; l'ancien sprite SVG fourni par le framework n'est plus utilisé et les filtres `brightness(0) invert(1)` (prévus pour un logo monochrome) sont retirés.
- 9f238aa: Slots sans numéro de niveau, sur les versions publiées du framework (`esm-framework` 3.1, `esm-extensions` 2.4, `esm-styleguide` 3.3, `esm-app-shell` 2.8.2). Les apps déclarent leurs entrées de navigation sur `topbar-nav-slot` (au lieu de `topbar-level2-nav`, toujours lu par la TopBar et par le rail pour les apps déjà déployées ; `tools/check-nav-routes.mjs` accepte les deux). `esm-home-app` (et l'ancienne app d'assistant, retirée depuis) passent des anciens slots de région (`top-nav-level2-end-slot`, `top-nav-app-slot`) aux slots officiels `topbar-l2-right-slot` / `topbar-l2-left-slot` (même région, même rendu). La TopBar importe désormais `TOPBAR_NAV_SLOT` / `TOPBAR_LEVEL2_NAV_SLOT` du framework.
- 8c5e1d7: TopBar niveau 1 : un seul logo EGEN (suppression du doublon sm:hidden / hidden sm:block, taille responsive portée par EgenLogo size="nav").
- 2e6a3c4: La TopBar ne plante plus quand le shell est livré avec un framework antérieur à 1.2 (sans `isNavEntryInWorkspace` / `getNavBehavior`) : elle applique alors la même règle de filtrage par espace et la logique de clic globale.
