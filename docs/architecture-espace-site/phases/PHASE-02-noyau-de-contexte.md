# Phase 2 — Noyau de contexte (modèle, sources, store, URL)

> **Objectif** : un **contexte actif fiable** (Espace + Site) fabriqué par un noyau sans React, testable seul, dont la
> configuration **ne contient plus aucune valeur métier**, avec lien Espace ↔ Site, Espace actif dans l'URL, et — règle
> d'amorçage `14` — **l'Espace par défaut et le Site par défaut** fournis par le système (étape **2.16**).
> ⚠ Les étapes 2.3, 2.4, 2.5, 2.7, 2.12 et 2.13 ont été **ajustées** après la consigne du 2 décembre 2026 : lire `14` d'abord.
> **Dépôt** : Core uniquement (`packages/apps/esm-spaces-sites-app`). **Prérequis** : phase 1 (au moins 1.11-1.14).
> **Livrables** : dossier `kernel/` complet ; schéma de config refondu ; store neutre alimenté ; tests.
> **Rappel** : toutes les commandes ci-dessous se lancent depuis `packages/apps/esm-spaces-sites-app` (ou avec
> `--filter` depuis la racine).

---

### Étape 2.1 — Fixtures et utilitaires de test neutres

- **Où** : `src/test-utils/context-fixtures.ts` (nouveau ; le dossier `src/test-utils/` existe déjà).
- **Faire** : exporter des constantes et des fabriques : `SPACE_A`, `SPACE_B`, `SITE_1` (racine), `SITE_1_1`
  (enfant), `SITE_1_1_1`, `SITE_2` (racine, `spaces:['espace-a']`), `makeConfig(partial)`, `makeSite(partial)`.
  **Tous** les libellés neutres (« Espace A », « Site 1 »…). Aucun nom réel.
- **Vérifier** : un test trivial importe les fixtures ; aucune occurrence d'un terme interdit (`02` §4).
- **Pourquoi** : tous les tests suivants s'appuient dessus ; les écrire d'abord évite d'inventer des valeurs ailleurs.

### Étape 2.2 — `kernel/model.ts` : types, identifiants, migrations

- **Où** : `src/kernel/model.ts` + `model.test.ts`.
- **Faire** :
  1. Types : `SpaceConfig`, `SiteConfig`, `ContextConfig` (`04` §3.1), `Origin` (`'preset'`, `'config'`, `'persisted'`,
     `'admin'` ou `'app:<nom>'`), et leurs versions **d'exécution** (avec `origin`).
  2. `ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/` ; `isValidId(value)`.
  3. `CURRENT_SCHEMA_VERSION = 1` ; `migrateToCurrent(raw)` : applique, dans l'ordre, les `migrate_n_to_n+1` pures ;
     `raw` sans `schemaVersion` → traité comme `1` ; version **supérieure** → renvoie
     `{ ok:false, error:'SCHEMA_TOO_NEW' }` (pas d'exception).
  4. **Deux fonctions** (décision D24, voir suivi) : `normalizeLayer(raw)` contrôle la FORME d'une couche
     (types des champs) **sans inventer de contenu** — un champ absent reste absent, car pour la fusion « absent » veut
     dire « cette couche n'a pas d'avis » — et renvoie `{ layer, issues }` ; `withDefaults(layer)` applique les défauts
     **après** la fusion (`enabled:true`, `order:0`, `spaces:['*']`…). Les champs inconnus sont conservés dans `extra`
     (jamais les clés `__proto__`/`constructor`/`prototype`).
- **Tests** : ids valides/invalides (majuscules, espace, vide, 65 caractères, `_` en tête) ; migration identité et chaîne ;
  version future / invalide → erreur ; forme (types, éléments mal formés, listes non tableaux) ; défauts ; champs inconnus
  conservés ; clés dangereuses refusées ; aucune mutation de l'entrée.
- **Piège** : n'importer **ni React ni le framework** dans ce fichier (règle de dépendance `04` §5) : fonctions pures.

### Étape 2.3 — Refonte de `config-schema.ts` (suppression des valeurs métier)

- **Où** : `src/config-schema.ts` ; tests : `src/routes.test.ts`, `spaces-sites.store.test.ts`, README, `translations/*.json`.
- **Faire** :
  1. `spaces._default = []`, `defaultSpaceId._default = ''`, `sites.items._default = []`.
  2. Ajouter les champs de `04` §3.1 (`schemaVersion`, `nameKey`, `icon`, `order`, `enabled`, `privileges` sur
     l'espace ; `spaces`, `nameKey`, `icon`, `enabled` sur le site ; bloc `administration`).
  3. Réécrire **toutes** les `_description` sans exemple métier (ex. « Identifiant stable de l'Espace (slug) »).
  4. Les anciennes valeurs par défaut (`intranet`, `extranet`, `public`, `personnel`) **sortent** du code : elles
     vivent en phase 8 dans le gabarit `internal-external`. Chercher toute dépendance de test sur elles
     (`grep -rn "intranet" src`) et les remplacer par les fixtures de 2.1.
  4bis. Si des **traductions** portent les anciens libellés par défaut, les remplacer par des défauts neutres.
- **Vérifier** : `yarn test` du paquet vert ; `grep -rniE "intranet|extranet|personnel" src translations` ne renvoie
  plus rien (hors commentaires qui expliquent la migration — à supprimer aussi).
- **Piège** : cette étape **change le comportement** d'un déploiement sans config (plus d'espaces). C'est voulu
  (E2) et signalé dans la note de migration (10.7). Le système doit fonctionner **sans aucune structure configurée** : l'Espace par défaut et le Site par défaut viennent de la couche système (étape 2.16).

### Étape 2.4 — `kernel/sources.ts` : fusion des couches

- **Où** : `src/kernel/sources.ts` + `sources.test.ts`.
- **Faire** : `mergeLayers(layers: Array<{ origin: Origin; config: Partial<ContextConfig> }>): RuntimeContextConfig`
  qui applique les règles de `06` §2.1 :
  - `spaces` et `sites.items` : fusion **par `id`**, la couche plus haute remplace l'élément et ajoute les nouveaux ;
    `enabled:false` dans une couche haute **désactive** l'élément hérité ;
  - champs scalaires : la couche la plus haute **définie** gagne ;
  - chaque élément fusionné reçoit l'`origin` de la couche **qui l'a défini en dernier**.
  Fournir `layersFromSources({ preset?, config?, persisted? })` qui impose l'ordre et ignore les couches absentes.
  Les **sites déclarés par les apps** ne passent pas ici : ils sont ajoutés par `registry.ts` (2.6) avec
  `origin: 'app:<nom>'` et la règle « la config gagne ».
- **Tests** : (a) ordre des couches ; (b) élément remplacé ; (c) élément ajouté ; (d) désactivation d'un élément hérité ;
  (e) scalaires ; (f) origines ; (g) une couche vide n'efface rien ; (h) couches absentes.
- **Piège** : ne jamais **muter** les entrées (copier) — les couches sont réutilisées par l'administration.

### Étape 2.5 — Validation tolérante et tampon de diagnostic

- **Où** : `src/kernel/validate.ts` + `validate.test.ts` ; `src/kernel/diagnostics.ts`.
- **Faire** : `validateRuntimeConfig(config): { config, issues: Issue[] }` appliquant **chaque ligne** du tableau
  `06` §6 (id invalide ignoré, doublon, parent manquant, cycle, `defaultSpaceId` inconnu, `spaces` de site inconnus).
  `Issue = { code, severity: 'warning'|'error', target, message, params }`. `diagnostics.ts` : tampon en mémoire
  (`pushIssues`, `getIssues`, `subscribeIssues`, `clearIssues`), **dédoublonne** les messages console
  (un `console.warn` par `code+target`).
  **Réutiliser** `src/sites/site-tree.ts` pour parent manquant et cycles (ne pas réécrire).
- **Tests** : une assertion par ligne du tableau ; la validation **ne lève jamais** (donner des entrées absurdes :
  `null`, nombres, tableaux imbriqués) ; dédoublonnage console.
- **Piège** : messages en **clés de traduction** + `params` (pas de phrase française figée) pour l'administration.

### Étape 2.6 — Lien Espace ↔ Site dans le registre

- **Où** : `src/sites/site-registry.ts` (+ tests), `src/kernel/registry.ts` (nouveau, mince).
- **Faire** :
  1. Étendre le type de site avec `spaces` et `enabled`. Le registre existant garde sa logique (config gagne sur apps).
  2. Fonction pure `sitesVisibleInSpace(sites, spaceId)` : un site est visible si `enabled` **et** (`spaces` contient
     `'*'` ou `spaceId`) **et** son parent est visible (héritage, `03`/`04` §3.2). `spaceId` nul → tous les sites activés.
  3. Fonction pure `ancestorsOf(sites, siteId): string[]` (du plus proche au plus lointain, site inclus), tolérante aux
     cycles (garde de profondeur).
  4. Mode `spaces` : `registry` ne s'abonne **pas** au slot `sites-registry-slot` et expose une liste vide.
- **Tests** : héritage (enfant masqué si parent masqué) ; site `['*']` ; site restreint ; `enabled:false` ; ancêtres
  (racine, profond, site inconnu → `[]`) ; cycle → termine.
- **Piège** : ne pas changer l'ordre ni la clé de tri existants de `site-tree.ts` (des tests y tiennent).

### Étape 2.7 — `kernel/active-context.ts` : résolution du contexte actif

- **Où** : `src/kernel/active-context.ts` + test.
- **Faire** : fonction pure `resolveActive({ spaces, sites, fromUrl, remembered, defaults })` :
  - **Espace** (mode ≠ off) : `fromUrl.space` s'il est valide **et** activé > `remembered.space` valide > `defaultSpaceId` >
    premier espace activé. **Toujours défini** (D30) ; `null` seulement si le niveau est éteint.
  - **Site** (mode full) : `fromUrl.site` (reconnu via le gabarit de route `sites.route`) s'il est visible dans l'espace actif >
    **`defaultSiteId`** > premier site visible. **Toujours défini** (plus de « tous les sites »). **Jamais** de site mémorisé.
  - Un site actif qui n'est **plus visible** dans le nouvel espace est remplacé par le **Site par défaut**.
- **Tests** : table de priorités (URL valide, URL invalide, mémoire, défaut, premier) ; espace désactivé non retenu ;
  changement d'espace : un site hors espace est remplacé par le Site par défaut ; **jamais `null`** en mode actif.
- **Piège** : pas de `window`/`localStorage` ici (fonction pure) ; la lecture de l'URL et de la mémoire se fait en 2.8.

### Étape 2.8 — URL et mémoire : entrées et sorties

- **Où** : `src/kernel/url-sync.ts`, `src/kernel/remember.ts` (+ tests) ; lire d'abord `src/sites/site-route.ts`.
- **Faire** :
  1. `readUrlContext(location, deployment, siteRouteTemplate)` → `{ space?, site? }` : le **site** via le gabarit de
     route existant (ne pas dupliquer `site-route.ts`, l'appeler) ; l'**espace** via le paramètre `?space=` (nom
     configurable `EGEN_CTX_SPACE_PARAM`).
  2. `writeUrlContext(...)` : met à jour **uniquement** le paramètre d'espace (`history.replaceState`, **jamais**
     `pushState` : changer d'espace n'est pas une navigation), **préserve** les autres paramètres et le `hash`.
     **Ne rien écrire** si la valeur est déjà celle de l'URL (anti-boucle, R6).
  3. `rememberSpace(id)` / `readRememberedSpace()` : `localStorage`, clé `egen:ctx:space` (préfixée par le tenant actif
     si `tenantScoped`), `try/catch` partout (navigation privée, quota), inactif si `remember=false` ou mode `off`.
  4. `subscribeUrl(cb)` : écoute `popstate` (et l'événement de navigation du framework si `site-route.ts` en utilise un —
     lire comment il le fait et **faire pareil**).
- **Tests** : lecture avec/sans paramètre ; écriture préserve `?autre=1#ancre` ; aucune écriture si identique ;
  clés tenant-scoped ; `localStorage` qui lève → pas d'exception ; `urlSync=false` → ni lecture ni écriture.
- **Piège** : la boucle classique « le store écrit l'URL → l'écouteur réécrit le store ». Parade : l'écouteur compare
  à l'état courant avant d'agir ; test dédié « changement d'espace ⇒ **une seule** écriture ».

### Étape 2.9 — Étendre le store existant (sans le casser)

- **Où** : `src/store/spaces-sites.store.ts` + test.
- **Faire** : ajouter à `SpacesSitesState` les champs **optionnels/additifs** `enabled: boolean`,
  `levels: {spaces:boolean; sites:boolean}`, `version: 1`. `INITIAL_STATE` = éteint. **Ne renommer aucun champ ni
  fonction existants** (`setActiveSpace`, `setActiveSite`, `setSites`, `initializeSpaces`…). Ajouter
  `setSpaces(spaces)` (remplacement du registre d'espaces par l'administration), qui conserve l'espace actif s'il existe.
- **Vérifier** : tous les tests existants du store passent **sans modification** ; les consommateurs listés en 0.4
  compilent.

### Étape 2.10 — Publier le store neutre complet

- **Où** : `src/kernel/contribution-context.ts` (créé en 1.13).
- **Faire** : s'abonner au store `egen-spaces-sites` et à `deployment`, et publier à chaque changement :
  `active.spaces`, `active.sites`, `ancestors.sites` (via `ancestorsOf`, **mémoïsé** sur `(sites, siteId)`),
  `levels`, `enabled`. Idempotent : ne pas toucher au store neutre si rien n'a changé (comparaison profonde,
  `lodash-es/isEqual`, déjà utilisé).
- **Tests** : changement d'espace → `active.spaces` ; site profond → `ancestors.sites` complet ; mode `spaces` →
  `levels.sites:false` et `active.sites:null` quelle que soit l'URL ; aucune émission si inchangé (compteur d'appels).

### Étape 2.11 — Câblage dans `startupApp()`

- **Où** : `src/index.ts` (+ nouveau `src/kernel/boot.ts` appelé par `startupApp`).
- **Faire** : implémenter le cycle de `04` §6 : `readDeployment` → (off : stop) → `defineConfigSchema` →
  `getConfig` → `layersFromSources` → `mergeLayers` → `validateRuntimeConfig` (issues → diagnostics) → registre →
  `resolveActive` → store → `publishContributionContext` → abonnements (URL, registre de sites, **mises à jour de
  config** : `getConfig`/`provide` déclenchent un recalcul complet **idempotent**).
  Isoler dans `boot.ts` tout ce qui est asynchrone pour tester sans le framework réel (injecter `getConfig`).
- **Tests** : démarrage avec config neutre → stores corrects ; mode `off` → rien ; config invalide → issues, pas
  d'exception ; nouvelle config injectée → recalcul, espace actif conservé s'il existe encore.
- **Piège** : l'ordre — l'Espace actif doit être connu **avant** que la TopBar monte les sélecteurs (commentaire
  existant de `startupApp`) ; garder cette propriété.

### Étape 2.12 — Sélecteurs : zéro élément, filtrage par espace

- **Où** : `src/context-selectors/`, `src/spaces/`, `src/sites/site-cascade.component.tsx` (+ leurs tests).
- **Faire** :
  1. **Sélecteur d'Espace toujours rendu** en mode ≠ off (au moins l'Espace par défaut existe : on sait où l'on est, D31) ;
     cascade de sites rendue en mode `full` (au moins le Site par défaut). Libellés : `nameKey` traduit, sinon `name`, sinon `id`.
  2. La cascade ne propose que `sitesVisibleInSpace(sites, spaceId)`.
  3. Respecter `selectors.showSpaces` / `selectors.showSites`.
  4. Libellés : `nameKey` traduit si la clé existe, sinon `name`.
- **Tests** : structure sans configuration (Espace et Site par défaut seuls, sélecteurs visibles) ; un seul espace (visible,
  D31) ; filtrage de la cascade selon l'espace ; flags `selectors.*`.
- **Piège** : ne pas changer l'API publique des composants (utilisés par les extensions).

### Étape 2.13 — Mode `spaces` : ignorer les sites

- **Faire** : dans `boot.ts` et `registry.ts`, mode `spaces` ⇒ liste de sites **vide**, `siteId` `null`, pas
  d'abonnement au slot, la route `sites` non montée comme contexte. Les composants de cascade rendent `null`.
- **Tests** : mode `spaces` avec des sites en config → aucun site dans le store, `levels.sites:false`.

### Étape 2.14 — Test d'intégration du noyau

- **Où** : `src/kernel/kernel.integration.test.ts`.
- **Faire** : scénario complet **sans React** : déploiement `full` + config de fixtures (2 espaces, 4 sites) + URL
  `?space=espace-b` → espace actif b ; site de l'URL → ancêtres ; bascule d'espace → site remis à `null` ; config
  mise à jour (renommage) → store mis à jour ; mode `off` → store neutre éteint.

### Étape 2.15 — Documentation et suivi

- README de l'app : sections « Modèle », « Sources de configuration », « Contexte actif », « URL ». Cocher dans le
  suivi (une ligne par étape, avec les commits).

### Étape 2.16 — Entités par défaut du système (reprise de 2.3, 2.4, 2.5, 2.7)

> Étape ajoutée le 2 décembre 2026 (règle `14`). À exécuter **avant** 2.11 ; elle corrige ce que 2.3 à 2.5 avaient posé.

- **Où** : `src/kernel/defaults.ts` (nouveau), `model.ts`, `sources.ts`, `validate.ts`, `config-schema.ts`, `boot.ts`, `kernel/structure.ts`
  (nouveau), `spaces/use-spaces-config.ts`, `sites/site-registry.ts`, traductions `fr.json`/`en.json`.
- **Faire** :
  1. `defaults.ts` : constantes `DEFAULT_SPACE_ID = 'default'`, `DEFAULT_SITE_ID = 'default'` (identifiants **techniques**, aucune
     notion d'organisation) et `systemLayer(deployment)` : une couche d'origine `system` portant l'Espace par défaut
     (nom = `EGEN_CTX_DEFAULT_SPACE_NAME`), en mode `full` le Site par défaut (`spaces:['*']`, racine, nom = `EGEN_CTX_DEFAULT_SITE_NAME`),
     et les pointeurs `defaultSpaceId` (= `EGEN_CTX_DEFAULT_SPACE` si défini, sinon `default`) et `defaultSiteId` (`default`).
  2. Modèle : `Origin` += `'system'` ; clé `defaultSiteId` (couche, configuration complète, schéma, fusion : le plus haut non vide gagne).
  3. `layersFromSources` : la couche `system` est **la plus basse**.
  4. Validation (`validateRuntimeConfig(config, levels)`) : garantir les **invariants** de `14` §3.2 — au moins un Espace activé
     (sinon réactiver l'entité système, `NO_ENABLED_SPACE`), `defaultSpaceId`/`defaultSiteId` désignant un élément existant et
     activé (sinon repli sur le premier activé), au moins un Site activé en mode full (`NO_ENABLED_SITE`). **Plus jamais** de
     `defaultSpaceId` vide en sortie.
  5. `structure.ts` : `resolveStructure(config, deployment)` = `layersFromSources` → `mergeLayers` → `withDefaults` → `validateRuntimeConfig`
     (un seul chemin, utilisé par `boot.ts`, `useSpacesFromConfig` et le registre de sites).
  6. **Noms par défaut = déploiement** (D33) : `deployment.ts` lit `egenCtxDefaultSpaceName` / `egenCtxDefaultSiteName`, calcule `problems` et fournit
     `assertDeploymentValid` ; `boot.ts` **refuse de démarrer** (`DeploymentError`) si le système est actif sans ses noms. Côté serveur,
     `tools/ctx-env.mjs` (branché sur `yarn start` et `serve-prod.mjs`) fait de même avec un rapport explicite. Parité des deux règles testée.
     **Aucune clé de traduction** pour ces noms : le code ne porte aucun libellé.
- **Vérifier** : déploiement **vide** (aucune configuration) : mode `spaces` ⇒ un seul Espace, actif ; mode `full` ⇒ un Espace et un Site,
  actifs ; mode `off` ⇒ rien. Aucun terme d'organisation dans `defaults.ts` ni dans les traductions.
- **Tests** : couche système par mode ; `EGEN_CTX_DEFAULT_SPACE` pointant un Espace de la configuration ; défaut désactivé ⇒ repli + issue ;
  aucun Espace activé ⇒ entité système réactivée ; le défaut se change par une couche haute ; l'entité système se renomme (couche haute
  même `id`).
- **Piège** : ne **pas** écrire d'entité système dans le store avant la fusion : toujours passer par `resolveStructure`.

## Critères de sortie de la phase 2

- [ ] `config-schema.ts` sans aucune valeur métier ; système fonctionnel **sans aucune structure configurée** (Espace et Site par défaut).
- [ ] `kernel/` couvert par des tests purs ; aucune dépendance React dans `kernel/`.
- [ ] Contexte actif = URL > mémoire > défaut > premier ; Espace actif dans l'URL sans boucle.
- [ ] Lien Espace ↔ Site (héritage) opérationnel ; ancêtres calculés.
- [ ] Store neutre alimenté ; tous les tests existants de l'app toujours verts.
