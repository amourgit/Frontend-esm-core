# Suivi — Shell sans mise en page : tout dans les régions

> **Point de reprise** : étapes **1b, 4c faites**, **6 faite pour 4 composants** (login par règle de route, `RegionCard`) ; étape **5 faite** (côté Core) — la grille historique et les conteneurs d'`index.ejs` ont
> disparu, l'arbre de régions est la seule mise en page ; `page.fond` est enfant de `page`. `data-public-route` supprimé (étape 6 : **login** par règle de route, **404** par couche de régions), autres composants ui-kit en régions en bloc (étape 6, après `RegionCard`).
> Mettre à jour ce fichier à CHAQUE étape terminée (état, commit, décisions, pièges) avant de pousser.

## 1. Demande (Samuel, 16/12/2026)

1. Le système de **régions** (framework) devient le moteur d'organisation de **tout** le Core : structure de base et apps.
2. Le système d'**extensions** passe de « un composant dans un slot précis » à une **composition déclarative, hiérarchique
   et universelle** : une app contribue une **sous-arborescence** (élément, conteneur, région, régions imbriquées, interface
   complète) à l'arbre global, **sans profondeur maximale**. Plus de slots fixes (ils restent déclarables, servis par le
   modèle des régions). Configuration déclarative que les systèmes savent interpréter, synchroniser et mettre à jour de la racine
   à la plus grande profondeur.
3. **Région en bloc** : une app peut figer une région ; son contenu se réorganise à l'intérieur mais ne sort pas. Une sous-région
   peut être un bloc à son tour. **Chaque région applique ses réglages dans son seul champ d'action** (poupées russes).
   Cas d'usage : les composants du registre `ui-kit` (une card dont les conteneurs deviennent des régions, et dont le bouton
   « Enregistrer » ne doit pas en sortir).
4. Déplacer une région déplace tout son contenu ; la masquer garde état et enfants.
5. Le **shell** ne doit plus imposer un workspace ni une page figés (topbar, milieu, footer) : des **applications
   indépendantes** positionnent tout, avec **conservation de l'état et du cycle de vie** des composants (navigation, rechargement).
6. Exigences : synchronisation, flexibilité, performance totale, cohérence absolue. Idées plus avancées bienvenues.

## 2. Constat (code lu, avant migration)

1. **Page figée dans le HTML** : `esm-app-shell/src/index.ejs` contient des conteneurs aux identifiants fixes :
   `egen-top-nav-app-container`, `egen-rail-left-container`, `egen-zone-left-container`, `egen-scroll-region`
   (qui contient `egen-apps-container`), `egen-zone-right-container`, `egen-rail-right-container`,
   `egen-zone-bottom-container`, `egen-footer-app-container`, `egen-workspaces-container`.
2. **Grille CSS fixe** (`ui-kit/styles.css`) : `body` en grille à zones nommées (`topNav`, `railL`, `zoneL`, `appRoots`, `zoneR`,
   `railR`, `workspace`, `footerGap`) ; footer en `position: fixed`.
3. **Hauteurs mesurées en JavaScript** : `layout-sync.ts` écrit `--egen-navbar-height` et `--egen-footer-height`. Les routes publiques
   (login) masquent des conteneurs par l'attribut `data-public-route`.
4. **Une page choisit son conteneur par identifiant** (`containerDomId`, défaut `egen-apps-container`) ; `finishRegisteringAllApps`
   crée un `div` dedans et lève une erreur si le conteneur manque.
5. **Aucune conservation d'état** : la TopBar et le footer survivent parce qu'enregistrés sur `.*` ; une page ordinaire est démontée par
   single-spa dès qu'on quitte sa route.
6. Les régions ne vivaient que **dans l'app TopBar**.

## 3. Principe et schéma (qui fait quoi, dans quel ordre)

> Le shell ne connaît aucune disposition. Il fournit un socle. La disposition est une contribution comme les autres.

Vocabulaire : **région** = conteneur de l'arbre ; **élément** = composant posé dans une région ; **hôte** = nœud DOM permanent
qui contient un élément (déplaçable sans démontage).

```
COUCHE 0 — SOCLE (shell) : ne connaît AUCUNE disposition
  démarrage, thème, langue, session, single-spa, UN SEUL fournisseur de régions à la racine,
  services superposés HORS arbre : modales, toasts, notifications, écran de chargement, page d'erreur
COUCHE 1 — DISPOSITION PAR DÉFAUT (une app comme les autres, rang le plus bas)
  ossature : page → haut / corps / bas (→ pied) ;
  corps → rail-gauche, zone (→ ligne → zone-gauche, principal, zone-droite ; zone-bas dessous), rail-droite, espace-de-travail
COUCHE 2 — APPS : chacune déclare ses pages, éléments et régions
  TopBar → page.haut ; footer → page.pied ; fenêtres d'outils → rails/zones ; workspaces → espace-de-travail ;
  pages métier → page.principal
COUCHE 3 — SURCHARGES : organisation, dimension, utilisateur (dernier mot, sauf règles fermes)
```

Ordre de démarrage : (1) le shell monte le fournisseur UNE fois, jamais démonté ; (2) la disposition par défaut et les apps
proposent leurs arbres ; (3) le moteur fusionne (propositions, puis organisation, dimension, utilisateur) ; (4) un seul arbre
est rendu dans le DOM.

## 4. Où vivent les pages

Chaque page reçoit, à l'enregistrement, **un hôte permanent créé hors de l'arbre React** ; sa région l'adopte (`appendChild`).
Déplacer une région déplace l'hôte sans démontage ; masquer garde tout monté. `containerDomId` devient une table de
correspondance vers des régions (compatibilité pendant la migration).

## 5. Trois niveaux de conservation d'état

| Situation | Mécanisme | Garantie |
|---|---|---|
| Déplacer ou masquer dans la disposition | Hôtes permanents + `visibility.hidden` | **Totale** : état et instance conservés |
| Naviguer d'une page à l'autre | `lifecycle` par page : `route` (défaut), `kept`, `permanent` | Instance conservée, masquée, **dans une limite** (`maxKept`, défaut 5, moins récente démontée) |
| Recharger le navigateur | Instantané d'état restauré au démarrage | État restauré, **pas l'instance** (la mémoire JS est vidée par un rechargement) |

Page `kept` masquée : rendue inerte, reçoit `egen:page-suspend` puis `egen:page-resume` sur son nœud racine (stopper minuteurs et
connexions). Instantanés : `useSnapshotState(clé, initial)` ou `saveSnapshot` / `loadSnapshot` ; liés à l'utilisateur connecté,
versionnés, plafonnés à 256 Ko, par onglet (`sessionStorage`) ou durables (`localStorage`), **effacés à la déconnexion et au
changement d'utilisateur**.

## 6. Performance, synchronisation, cohérence

- **Performance** : conserver l'identité des nœuds inchangés et mémoïser chaque nœud (à faire, §9) ; plus de mesure de hauteur
  en JavaScript (flex/grid/sticky) ; dernière disposition en cache `localStorage` appliquée avant tout JavaScript (comme `egen-theme-cache`) ;
  pages masquées en `display: none` (aucun rendu) et plafonnées.
- **Synchronisation** : une source de vérité (le document par couches) ; onglets synchronisés par l'abonnement de persistance
  existant ; édition par brouillon, versions et conflit (existant).
- **Cohérence** : un test d'architecture (style `shell-layout.architecture.test.ts`) vérifie que le shell ne contient plus aucune
  disposition ; identifiants par espace de noms (`page.*` pour l'ossature, `<app>.*` pour chaque app) ; routes publiques = règle de
  visibilité par route, plus d'attribut CSS.

## 7. Exemple de bout en bout

Un utilisateur ouvre `/notes`, passe à `/agenda`, revient, puis recharge.
1. Démarrage : racine et fournisseur montés ; la disposition par défaut propose l'ossature ; l'app Notes déclare sa page avec
   `"region": "page.principal"` et `"lifecycle": "kept"`.
2. `/notes` : la page est montée dans son hôte, placé dans `page.principal` ; l'utilisateur écrit un brouillon.
3. `/agenda` : Notes n'est pas démontée, elle est masquée et reçoit `egen:page-suspend` ; Agenda se monte.
4. Retour sur `/notes` : brouillon intact, sans rechargement ni scintillement ; `egen:page-resume`.
5. Rechargement : la disposition revient (couches + cache) sans saut ; Notes se remonte et relit son instantané (`notes:brouillon`).
6. Déconnexion : tous les instantanés de l'utilisateur sont effacés.

## 8. Décisions prises (sécurité et fiabilité d'abord)

- `lifecycle` par défaut = `route` : aucune croissance mémoire silencieuse ; `kept` est opt-in et plafonné.
- Instantanés liés à l'utilisateur, effacés à la déconnexion ; jamais écrits sans utilisateur connecté.
- Modales, toasts, écran de chargement, page d'erreur : services du shell, **hors arbre**, pour ne jamais dépendre d'un arbre cassé.
- Ossature par défaut **ferme** (`block` / `lock` déclarés par l'app, non désactivables par une couche). Une autre ossature complète
  peut la remplacer ; une couche utilisateur ne le peut pas.
- Règles de route par **motifs `*`**, jamais par expression régulière (document venu de l'extérieur : pas de ReDoS) ; règle invalide = masqué.
- Chaque étape garde la compatibilité (`containerDomId` traduit en région, `?regions=safe` en secours) : le Core reste utilisable à chaque push.

## 9. Plan et état

| # | Étape | État |
|---|---|---|
| A | Framework : régions en bloc (`rules.block`, `rules.lock`, règles fermes `PROTECTED`), masquage qui garde l'état (`keepHidden`) | **Fait** (`9eaace4`) |
| B | Framework : compositions (clé `regions` de `routes.json`, `registerComposition`), extension sans slot posée dans l'arbre | **Fait** (`32b6d56`) |
| 1 | Framework : page placée par `region`, hôtes permanents, `lifecycle` (`route`/`kept`/`permanent`, `maxKept`, suspend/resume), règles de route, instantanés d'état (`useSnapshotState`, portée = utilisateur de la session) | **Fait** (`ca5be41`) |
| 1b | Framework : mémoïsation des nœuds (identité conservée + contexte scindé), table `containerDomId` → régions, rendu des pages hors conteneur absent | **Fait** (`c9e1bc1`) : `ResolveOptions.previous` (un nœud inchangé garde son identité), `Node`/`ElementAnchor` mémoïsés sur un `NodeContext` réduit (mode édition, sélection en édition seulement, éléments, hôtes) ; `esm-routes` traduit les anciens conteneurs d'`index.ejs` en régions `page.*` (`LEGACY_CONTAINER_REGIONS`, avertissement une fois) tant qu'aucun élément du DOM n'a l'identifiant, et une page au conteneur introuvable n'empêche plus d'enregistrer les autres |
| 2 | Shell : racine unique et permanente du fournisseur de régions (`renderRegionsRoot`, `ui-kit/…/layout/regions-root`, appelée par `mountUiSurfaces`) ; système partagé `egen-regions` (stockage `egen:regions:`, contexte organisation `default` + utilisateur de la session) ; rend la région `page` (l'ossature viendra de l'étape 3) | **Fait** (le shell n'a plus rien à écrire pour qu'une app place des régions ; `data-region-id="page"`). La table `containerDomId` → régions est reportée à l'étape 5 (inutile tant que les conteneurs historiques existent) |
| 3a | Framework : rang des compositions (`registerComposition(source, document, rank)`, clé `regionsRank` de `routes.json`) pour que l'ossature par défaut soit toujours la plus basse | **Fait et publié** (`esm-extensions` 3.4.0, `esm-routes` 1.9.0, `esm-framework` 9.12.3) |
| 3 | Disposition par défaut : app `@egen/esm-layout-app` (aucun composant) qui propose l'ossature à `regionsRank: -10` : `page` → `page.haut`, `page.corps` (→ `page.rail-gauche`, `page.zone` [→ `page.zone.ligne` → `page.zone-gauche`, `page.principal`, `page.zone-droite` ; `page.zone-bas` dessous], `page.rail-droite`, `page.espace-travail`), `page.bas` (→ `page.pied`) ; chaque région du squelette est `keep` | **Fait** (dormante : les conteneurs historiques restent la mise en page effective jusqu'aux étapes 4 et 5). **Écart à la proposition** : pas de `block`/`lock` sur l'ossature, car `lock` gèlerait aussi tout ce que les apps et l'utilisateur y arrangent (le gel s'applique à tout le sous-arbre) ; la protection du squelette est `keep`. À faire côté framework : un `keep` doit aussi interdire la suppression de la région |
| 4a | Footer → `page.pied` (`"region": "page.pied"` dans `esm-footer-app/src/routes.json`). Transition : la région `page` est superposée à la grille historique (`position: fixed`, `pointer-events: none`, seuls les éléments captent les clics, CSS dans `ui-kit/styles.css`) ; `layout-sync.ts` mesure `page.pied` (repli : conteneur historique) ; routes publiques et masque de chrome visent aussi `page.pied`. **Risque connu** : si aucune région n'adopte la page, le footer reste caché dans la réserve `#egen-page-hosts` (l'app `esm-layout-app` est assemblée avec le Core) | **Fait** |
| 4b | **TopBar sur l'arbre global** : la barre est la région `page.haut` ; plus de moteur propre (`egen-topbar-regions` supprimé : `topbar.component`, `regions.ts`, `context.tsx`, `useMediaQuery`, `useActiveAppModules`) ni de conteneur. La racine du shell (`ui-kit/…/regions-root`) est l'UNIQUE rendu de l'arbre et porte désormais : l'état d'interface des éléments (`useShellUiState`, transmis en `state`), la disponibilité (`meta.global` / `requiresActiveApp`), les annonces éphémères (`TransientLevels` + store, déplacés depuis l'app), le bouton « première région », les réglages de déploiement (`setRegionsRootOptions`). L'app de la barre garde : une page de service vide (charge le bundle), `applyTopBarConfig` (`topbar.layout` proposé au rang 10, régions `topbar.*` sans parent rangées sous `page.haut`), le panneau d'édition global, l'interrupteur des Paramètres. **Migration des données** : les couches `egen:topbar-regions:*` sont reprises sous `egen:regions:*` (historique compris, jamais d'écrasement) au premier démarrage. Les 13 extensions de `topbar-slot` passent sur `region-slot` (le slot `topbar-slot` n'existe plus ; garde `check-nav-routes`). CSS : la barre est mesurée (`--egen-navbar-height`) et réservée par la 1re ligne de la grille historique ; les régions créées depuis le panneau sont enracinées en `page` (préfixe `region.`). Textes (français) : toujours dans les traductions de l'app de la barre (espace `@egen/esm-primary-navigation-app`) | **Fait** |
| 4c | Workbench (rails/zones) et workspaces ; slots `topbar-nav-slot`, `shell-rail-*`, `home-sections`… servis par les régions | **Fait** : `renderWorkbench` / `renderWorkspaceWindowsAndMenu` montent dans des **hôtes permanents** rattachés à `page.rail-*`, `page.zone-*`, `page.zone-bas`, `page.espace-travail` (`regionHost`, `ui-surfaces.ts`). **Décision** : les slots `shell-rail-*`, `topbar-nav-slot`, `home-sections` ne migrent pas vers des éléments de régions : ce sont des listes de contributions (entrées de navigation, options de rail avec panneau actif) lues par un composant dédié, pas des emplacements de montage ; un élément de région n'en reproduirait ni l'ordre métier ni l'état. Ils restent servis par le système d'extensions, déclarables sans changement — **Depuis** : `renderWorkbench` est retiré, rails et zones sont des éléments de l'arbre (`SUIVI-OUVERTURE-ZONES.md`) |
| 5 | Nettoyage : conteneurs d'`index.ejs`, grille CSS, `layout-sync.ts`, `data-public-route` ; test d'architecture | **Fait** : tous les conteneurs de `index.ejs` retirés (restent les surfaces éphémères fixes), grille `body` supprimée, `page.fond` → `parent: "page"`, toutes les pages → `region: "page.principal"` (footer → `page.pied`), workbench/workspaces dans les régions, `chrome-mask` reciblé sur les `data-region-id`, `layout-sync` ne mesure plus que les régions, `embed-apps` émet `region`. **Reste** : `data-public-route` est conservé (login/404 le posent encore — son remplacement par des règles de route est l'étape 6) ; `KNOWN_CONTAINERS` vidé (tout `containerDomId` externe est rejeté) |
| 6 | `ui-kit` : composants (la card en premier) en régions en bloc | **Fait pour 4 composants** : `RegionCard`, `RegionPageHeader` (identité / actions en blocs), `RegionForm` (sections en blocs ; champs et boutons ne sortent pas de leur section / zone d'actions ; envoi lié par `form`), `RegionPanel` (en-tête / corps qui défile / pied d'actions en bloc) — `ui-kit/…/layout/region-*`. Sans fournisseur autour, poser un `RegionCardsProvider`. Piège trouvé : `<Region>` n'aplatissait pas un `.map()` mêlé à des enfants fixes (corrigé dans `esm-regions` 0.13.1, publié ; plus de contournement). Suite possible : `MasterDetail` (`entity-detail-browser`, lié aux données : à voir au besoin) ; `PageHeader` existant reste inchangé (consommateurs) |

- **Suite rails/zones** : l'ouverture libre des zones (système distinct des régions) est suivie dans `docs/SUIVI-OUVERTURE-ZONES.md`.

## 10. Pièges et règles de travail

- Coder selon la documentation et ce fichier, rien d'autre. Avant tout push : toute la suite de validation sur l'ensemble du dépôt
  (`yarn verify`, build, tests, typecheck, lint) ; un test laissé en erreur a déjà fait échouer la CI.
- À chaque étape terminée : pousser sur `main`, puis enchaîner l'étape suivante.
- Le Core consomme le framework **publié** : tester une nouveauté avant publication = lien local (`docs/dev-lien-local-framework.md`).
- Hors mode édition, un brouillon de régions n'est **pas** appliqué à l'affichage (comportement voulu) : les tests de rendu
  doivent activer `setEditMode(true)`.
- Un jeton GitHub partagé en clair est à révoquer ; ne jamais l'écrire dans un fichier ni un commit.

## Fonds de page : la région `page.fond`

Le fond n'est pas un service hors arbre : c'est une région, et **tout ce qu'elle contient est déclaré par la
configuration**, dans le `routes.json` d'`esm-layout-app` (l'app d'ossature), comme le reste de la page. Le shell
(`RegionsRoot`) n'en sait rien. Elle est enfant de `page` (`"parent": "page"`, ordre 5, donc la première), rendue en
`fixed; inset: 0` par `styles.css`.

**Elle est sous tout l'arbre, à toute profondeur.** `page` est un contexte d'empilement (`fixed` + `z-index`) : le
fond ne peut passer sous aucun ancêtre. Son `z-index` est le plus bas possible (`-2147483647`) : aucun nœud de
`page.haut`, `page.corps`, `page.bas` (ni leurs enfants, ni les descendants plus profonds) ne peut passer dessous, même
avec un `z-index` négatif. Elle ne capte aucun clic (`pointer-events: none`) ; un fond interactif écoute la fenêtre
(`pointerScope="window"`).

Chaque niveau est un élément ; le plus haut `order` qui affiche quelque chose recouvre les autres, et le quitter fait
réapparaître celui du dessous.

| order | Niveau | Élément (extension d'`esm-layout-app`) | Comment le déclarer |
|---|---|---|---|
| 0 | système | `egen-fond-noel-logo` (neige animée + logo de l'entreprise enneigé) | posé par défaut ; une couche de régions le remplace ou le masque |
| 10 | app (code) | `egen-fond-niveau-app` | `<PageBackground level="app">` à la racine de l'app |
| 20 | page (déclaratif) | extension d'une app | `meta.region` avec une règle de route (voir ci-dessous) |
| 30 | page (code) | `egen-fond-niveau-page` | `<PageBackground>` |

**`meta.global: true` est obligatoire** sur l'extension d'un fond : hors édition le moteur masque l'élément d'une app
tant qu'elle n'est pas la page active (`visibility.requiresActiveApp`), et l'app d'ossature ne l'est jamais.

Le fond du système est donc de la configuration : ses réglages sont les `props` de l'élément (`initial`,
`wind`, `logoSize`… tous ceux de `SnowCappedLogo`). Le logo par défaut est `logoDefaultFull`, la source unique
d'`esm-branding-app` (`branding/` à la racine) ; `props.src` permet de le remplacer par une URL. Pour un autre
fond partout, une organisation ou un utilisateur remplace l'élément ; pour aucun fond animé, il le masque
(`visibility.hidden`) et il reste l'aplat `--background` du thème. Quatre autres fonds sont prêts à être posés
dans `page.fond` : `egen-fond-image`, `egen-fond-mesh-gradient`, `egen-fond-glass-tiles` et
`egen-fond-particle-agent`.

Fond d'une extension pour certaines routes seulement :

```json
"meta": { "global": true, "region": { "parent": "page.fond", "order": 20, "visibility": { "rule": { "route": "/annuaire*" } } } }
```

L'élément doit porter l'attribut `data-page-background` sur sa racine (c'est lui qui masque les niveaux inférieurs)
et se positionner en `fixed; inset: 0`.
La page de connexion garde son propre réglage de fond (configuration de `esm-login-app`).

## Revue complète du 18/12/2026 (framework + Core)

Ossature actuelle (`esm-layout-app`, tout est `keep`) : `page` (colonne, fixée plein viewport par `styles.css`) → `page.fond`
(5 ; éléments `egen-fond-noel-logo` (0), `egen-fond-niveau-app` (10), `egen-fond-niveau-page` (30)), `page.haut` (10), `page.corps` (20, ligne : `page.rail-gauche`, `page.zone` [colonne :
`page.zone.ligne` (`page.zone-gauche`, `page.principal`, `page.zone-droite`), `page.zone-bas`], `page.rail-droite`,
`page.espace-travail`), `page.bas` (30, colonne, `shrink: 0`) → `page.pied` (10).

Constats corrigés :

- **Plan de travail monté dans le nœud d'une région** (`createRoot(zoneGauche)`, portails des rails) : `createRoot` vide le nœud
  (les éléments que l'arbre y avait posés disparaissaient) et une région remontée (déplacée, réorganisée) laissait la racine dans
  un nœud détaché. Désormais : hôtes permanents `display: contents` (`data-egen-region-host`) rattachés par UN observateur au nœud
  courant de leur région (`ui-surfaces.ts`).
- **`layout-sync`** : un nœud remonté restait observé détaché (hauteur figée) ; `--egen-footer-height` mesure maintenant `page.bas`
  (qui contient `page.pied`) et le nœud est suivi tant que la région existe.
- **Framework** (`esm-regions`) : `keep` n'interdisait pas la suppression (`remove`) ; la base des règles de route échouait avec
  `getEgenSpaBase()` = `/egen/` (barre finale) et sur `/spa` vs `/spaghetti` ; `setContext` vidait les couches lues (retour
  fugitif à la disposition par défaut à chaque changement de dimension).
- **TopBar** : `page.haut` contient désormais `topbar.principal` (proposée par `topbar.layout._default`, colonne, `keep`),
  qui contient les niveaux — comme `page.bas` → `page.pied`. `adoptTopBarRoots` range `topbar.principal` sous `page.haut`
  et les autres `topbar.*` sous `topbar.principal` ; les niveaux éphémères (`TransientLevels`) et le bouton « première
  région » créent leurs niveaux dans `topbar.principal`. Les options injectées (`region-slot`) ne sont PAS pré-placées :
  elles restent dans « Hidden options » jusqu'à ce qu'on les pose dans un niveau.

Restent à surveiller (non corrigés, décision à prendre) :

- Une région supprimée par une couche (`deleted`) ou expirée fait remonter ses enfants **à la racine** (`roots`), pas dans leur
  grand-parent : un élément/une app qui la visait se retrouve hors de `page`. Les commandes d'édition remontent bien le contenu ;
  seul le cas « supprimée par une autre couche » est concerné.
- Étape 6, `data-public-route` : le **login** passe par une règle de route de l'ossature (`notRoute: /login*` sur `page.haut`, `page.bas`, rails, zones, `page.espace-travail` ; la région est retirée de l'arbre, `layout-sync` remet alors les hauteurs à 0). La **404** ne peut pas passer par une règle de route (« aucune page ») : tant qu'elle est affichée, `esm-not-found-app` propose une couche de réglages (rang 90, `visibility.hidden` sur les 8 régions du chrome, via `getRegionSystem().propose`), retirée avec la page ; l'attribut `data-public-route` et sa règle CSS (`ui-kit/styles.css`) n'existent plus. Une règle retire la région (elle se remonte au retour) alors que l'attribut ne faisait que la cacher : acceptable pour le login (la session change), à ne pas généraliser aux routes courantes.
- `containerDomId` externe rejeté : inchangé.
- Le README du moteur est aligné sur `page.*` (framework).

## Composants distribués dans des conteneurs de région (19/12/2026)

**Principe** : le registre (`registry/new-york-v4/ui/*`) garde le code d'implémentation, INCHANGÉ. La **distribution** (`src/ui.ts`,
`src/components/ui/*.ts`, via `src/distribution/contained-ui.ts`) enveloppe : `contained(name, Composant)` ajoute `regionId` et
`regionSettings`. Avec un `regionId`, le composant devient
`<Region id=regionId>` → `<RegionItem id="regionId.contenu">` : il est dans l'arbre, donc déplaçable, configurable, **masquable**
(`visibility.hidden`) sans toucher à sa structure. Sans `regionId` : rendu tel quel (aucun changement pour l'existant ; les `Region` sont des blocs flex, d'où l'opt-in
par `regionId`). **Fournisseur** : sous un `RegionsProvider` (page, `RegionCardsProvider`) l'instance s'y range ; sans fournisseur elle
monte le sien, léger (`elementSlot: null`), sur le système partagé du shell — l'app n'a rien à poser. Décision : pas de
fournisseur dans le décorateur de racine (`egenComponentDecorator`) : chaque extension et chaque page est décorée (des dizaines de
fournisseurs inutiles, EditorController et abonnements ×N) et `esm-regions` dépend déjà de `esm-react-utils` (cycle). Le coût
est payé uniquement par les instances qui demandent un conteneur ; pour beaucoup d'instances dans une même page, poser UN
`RegionCardsProvider` au-dessus.

**Configuration, pas du code** : `src/distribution/component-regions.json` — `default.region` / `default.item` = `size: auto × auto` ;
`components.<nom>` remplace par composant. Ce sont des *propositions* (rang -10) : app, déploiement et interface passent par-dessus.

Composants couverts : Button, Card, Alert, Badge, Input, Textarea, Progress, Skeleton, Avatar, Table, Checkbox, Switch, Slider,
Separator, Label, Accordion (racines qui rendent du DOM). Non couverts volontairement : racines Radix sans DOM (Dialog, Popover,
Select…), sous-composants (CardHeader…) — leur structure interne ne bouge pas.

**Framework requis (livré : `esm-regions` 0.13.0, Core aligné par `deps:egen`)** : `RegionAnchor` (région déclarée sur place affichée chez son parent une fois rangée, jamais deux fois) et la
remontée « grand-parent » d'une région supprimée sont dans `esm-regions` ≥ 0.13.0 ; avant, une instance rangée sous un parent pouvait s'afficher
aussi à sa place d'origine. Verrouillé par un test (`distribution/contained.test.tsx`).

### Mesure de coût des composants à `regionId` (19/12/2026)

Rendu de N `Badge` (jsdom, attente de 50 ms comprise) : 10 → 63 ms sans `regionId`, 78 ms avec un fournisseur, 81 ms avec un fournisseur
par instance ; 50 → 62 / 119 / 227 ms ; 150 → 81 / 248 / 531 ms. Lecture : un fournisseur par instance coûte environ **2×** un
fournisseur partagé, et reste négligeable sous ~30 instances. **Règle** : au-delà d'une trentaine d'instances `regionId` dans une même
page, poser UN `RegionCardsProvider` au-dessus (les instances s'y rangent sans créer le leur).

## Une seule app montée dans `page.principal`

- `page.principal` monte une page à la fois (arbitrage dans le framework, `esm-routes`) ; `lifecycle: "kept"` y est ignoré.
- Une page sans contenu déclare `"region": false` : logs, notifications, barre, garde de session, redirection racine,
  outils d'implémentation. Toute nouvelle app de service doit faire de même.
- La 404 déclare `"fallback": true` : montée seulement si aucune autre page ne répond.
- Actif à partir de `@egen-civitas/esm-routes` 1.10.0 et `esm-regions` 0.14.0 (framework 9.12.6) ;
  avec les versions antérieures, ces clés sont sans effet.
