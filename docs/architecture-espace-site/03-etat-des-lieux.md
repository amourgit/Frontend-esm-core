# 03 — État des lieux (vérifié dans le code) et écarts

> **Mise à jour du 8 décembre 2026** : voir `16-reforme-de-decembre-divergences-et-decisions.md`. Depuis la rédaction : plus de tenant (D34) ; le shell et le CLI `egen` sont des paquets du Core ; `esm-styleguide` est fusionné dans `@egen-civitas/ui-kit` ; framework `8.0.0` ; le framework est **neutre** (aucun mot espace/site dans son code) et prépare le pipeline FW-05. Les lignes ci-dessous qui citent `isNavEntryInWorkspace` du framework, `esm-tenant` ou le shell « pré-compilé » décrivent l'état **d'origine**.

> Constats relevés dans `Frontend-esm-core` (commit `2065570`) et `Frontend-esm-framework` au moment de la rédaction.
> Un développeur qui démarre une phase **revérifie** les points qui la concernent (les dépôts évoluent).

## 1. Ce qui existe et qu'on conserve

| Brique | Où | État |
| --- | --- | --- |
| App propriétaire du contexte | `packages/apps/esm-spaces-sites-app` | En place : sélecteurs TopBar, menu d'Espace, store, registre, cascade de sites |
| Espaces : liste ouverte en config | `src/config-schema.ts` (`spaces`, `defaultSpaceId`) | En place |
| Sites : arbre à plat par `parentId`, registre dual (apps via slot `sites-registry-slot` + config `sites.items`, la config gagne) | `src/sites/site-registry.ts`, `site-tree.ts` | En place, testé |
| Store global `egen-spaces-sites` (`spaces`, `spaceId`, `sites`, `siteId`) | `src/store/spaces-sites.store.ts` | En place, lisible sans dépendance de code |
| Site actif suivi depuis l'URL (`/sites/{siteId}/…`) | `src/sites/site-route.ts` | En place |
| Filtrage de la navigation par Espace (`meta.workspaces`) | framework `esm-extensions/src/nav-entry.ts` (`isNavEntryInWorkspace`), core `esm-navigation-app/src/utils/buildNavItemsFromSlot.ts` | En place ; **à remplacer** par la politique du Core branchée sur FW-05 (phase 3, D35) ; `NavEntryMeta` quitte le framework (FW-06) |
| Système tenant activable/désactivable | framework `packages/framework/esm-tenant` | En place : modèle à **imiter** pour l'interrupteur |
| Canal `.env` public + pont `window.*` | voir §2 | En place pour `EGEN_DEV_*` et `EGEN_TENANT_*` |
| Écriture de config à chaud | `provide()` (framework `esm-config`) | En place |
| Privilèges sur les extensions | `privileges` dans `routes.json` | En place (base du gating d'administration ; **à revérifier** sa résolution, phase 6) |
| Feature flags | framework `esm-feature-flags` | En place (autre usage : drapeaux utilisateur, **pas** l'interrupteur de déploiement) |
| Outil d'échafaudage d'app | `tools/scaffold-app.py` | En place |
| Test de cohérence des routes de navigation | `tools/check-nav-routes.mjs` | En place (à étendre aux nouvelles clés `meta`) |

## 2. Le canal `.env` : comment ça marche (à comprendre avant la phase 1)

Une variable `EGEN_TENANT_*` traverse **quatre** endroits qui doivent rester synchronisés :

1. **Liste des préfixes publics** : `framework/packages/tooling/rspack-config/src/index.ts`,
   constante `PUBLIC_ENV_PREFIXES = ['EGEN_DEV_', 'EGEN_TENANT_']`. Seules les variables qui commencent par un
   préfixe de cette liste sont transmises au navigateur.
2. **Défauts du framework** : `framework/packages/tooling/rspack-config/.env.defaults` (couche la plus basse de
   `resolvePublicEnv()`).
3. **Pont de build du shell** : `core/packages/shell/esm-app-shell/rspack.config.js`
   (table `EGEN_TENANT_ENV_TO_WINDOW_KEY`, contrôle `assertSafeBridgeKeys`, injection dans `index.ejs` via
   `Object.assign(window, …)`).
4. **Pont de dev** : `core/packages/tooling/egen/src/commands/develop.ts` (tableau de correspondance `envKey` → `windowKey`, en tête du fichier, recopié à
   l'identique de la précédente) — `egen develop` sert des paquets pré-compilés et a donc son propre pont.
5. **Pont de prod du Core** : `core/tools/serve-prod.mjs` (liste `BRIDGED`).
6. **Types** : `framework/packages/framework/esm-globals/src/types.ts` (déclaration `Window.egenTenant*`).

Ces tables sont **recopiées à la main** : le risque de divergence est réel. La phase 1 ajoute un **test de dérive**.

Hiérarchie de résolution actuelle (du plus bas au plus haut) : `.env.defaults` du framework → `.env*` du monorepo
consommateur → `process.env`. Côté runtime, le tenant lit `window.egenTenant*` puis l'argument de
`setupTenantSystem()`.

## 3. Les écarts (ce qu'il faut corriger ou construire)

| # | Écart | Preuve | Conséquence | Traité en |
| --- | --- | --- | --- | --- |
| E1 | **Aucun interrupteur** : les sélecteurs de contexte sont toujours montés | `routes.json` de `esm-spaces-sites-app` : extensions `context-selectors` et `space-selector-menu` sans condition | Impossible de déployer « sans contexte » | Phase 1 |
| E2 | **Valeurs métier en dur par défaut** : le schéma livre 4 espaces nommés et sous-titrés | `config-schema.ts`, `spaces._default` (`intranet`, `extranet`, `public`, `personnel` + sous-titres) | Viole P3 ; impose une vision d'organisation | Phase 2 |
| E3 | **Maquette en dur** : `esm-sites-app` | `src/data/sites-data.ts` (301 lignes), entrées de nav `sites-nav-dsi`, `sites-nav-drh`… dans `routes.json`, identifiant opaque `srv-8f92a10b`, **nom d'une personne** dans une description | Viole P3 ; donnée personnelle fictive dans le dépôt | Phase 5 |
| E4 | **Le Site n'est pas un contexte effectif** : `siteId` est publié mais **rien ne filtre** par site | Pas de `meta.sites` ; `buildNavItemsFromSlot` ne filtre que par Espace | Le Site est décoratif | Phase 3 |
| E5 | **Pas de lien Espace ↔ Site** : les sites sont globaux, sans notion d'appartenance à un Espace | Schéma `sites.items` sans `spaces` | La hiérarchie « Espace → Site » n'est pas modélisée | Phase 2 |
| E6 | **Espace actif absent de l'URL** : seul le site se lit dans l'URL | `site-route.ts` ne gère que le site | Contexte non partageable en entier (viole P7) | Phase 2 |
| E7 | **Pas d'espace d'administration** du contexte | Aucune page d'admin ; la structure ne se change qu'en éditant des fichiers | Contrôle total impossible | Phase 6 |
| E8 | **Pas de canal `.env`** dédié au contexte | `PUBLIC_ENV_PREFIXES` ne contient que `EGEN_DEV_` et `EGEN_TENANT_` | Pas d'orientation au déploiement | Phase 1 |
| E9 | **Nomenclature ambiguë** : `workspaces` désigne les *Espaces* | `nav-entry.ts` | Confusion | Phase 3 (alias `spaces`) |
| E10 | **Plan antérieur incohérent** : cochait « gabarit ajouté à `egen-config.example.json` » alors que ce fichier ne contient qu'un exemple `@acme/esm-hello-app` ; renvoyait vers un dossier `docs/reforme-contexte-site-espace/` **inexistant** | `egen-config.example.json` ; arborescence `docs/` | Faux sentiment d'avancement | Ce dossier remplace ce plan ; tout est considéré **non fait** |
| E11 | **Dérive possible des tables de pont `.env`** (quatre copies manuelles) | §2 | Une variable oubliée = ignorée en silence | Phase 1 (test de dérive) |
| E12 | **Persistance nulle** : `provide()` est en mémoire | Framework `esm-config` | Les changements d'administration disparaissent au rechargement | Phase 7 |
| E13 | **Shell pré-compilé** : le shell est livré avec SA version du framework | Commentaire de `buildNavItemsFromSlot.ts` | **Caduc pour le shell** (vendorisé dans le Core, D41). Reste vrai pour le **framework** : FW-05 peut manquer au runtime ⇒ repli local de la navigation tant que la capacité est absente | Phases 3 et 10 |
| E14 | **Risque de collision de nom** : le framework possède déjà `esm-context` (AppContext) | `packages/framework/esm-context` | Confusion avec « contexte organisationnel » | Nommage : ne **jamais** créer de paquet `esm-context*` ; préfixe `ctx` pour l'env, « noyau de contexte » dans le Core |

| E15 | **Aucune entité par défaut** : sans configuration, le système n'avait ni Espace ni Site (après la suppression des 4 Espaces codés en dur) | Constaté en navigateur le 2 décembre 2026 : plus de sélecteurs ; entrées `workspaces:["intranet"]` filtrées | Un déploiement vide n'avait nulle part où mettre les apps | `14` ; phase 2, étape 2.16 |
| E16 | **Valeurs d'organisation dans les `routes.json`** (`workspaces: ["intranet"]` sur 4 apps) | `esm-informations-app`, `esm-sites-app`, `esm-annuaire-app`, `esm-offline-tools-app` | Violent la règle « rien en dur » ; casseraient l'appartenance par défaut | Phase 4, étape 4.8 (avancée) |

## 4. Ce qu'il ne faut PAS refaire

- Ne pas réécrire le registre de sites ni `site-tree.ts` : ils corrigent déjà les cycles et incohérences ; on **étend**.
- `esm-tenant` n'existe plus (ADR-21) ; le schéma d'interrupteur de ce système est **le nôtre** (`deployment.ts`, 14 variables `EGEN_CTX_*`).
- Ne pas déplacer le store `egen-spaces-sites` : d'autres apps le lisent déjà par son nom.
- Ne pas toucher au code d'authentification ni à la logique métier des autres apps (règle permanente du dépôt) :
  seules les **déclarations** `meta` de leurs `routes.json` sont modifiées en phase 4.
