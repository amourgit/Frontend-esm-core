# Phase 1 — Interrupteur maître et canal `.env` (`EGEN_CTX_*`)

> **Objectif** : le système de contexte est **activable et désactivable** par `EGEN_CTX_MODE`, de bout en bout
> (build, dev, prod), **éteint par défaut**, avec un test qui prouve qu'éteint = rien n'est monté.
> **Dépôts** : framework (pont) **puis** Core (lecture, gating). **Prérequis** : phase 0.
> **Livrables** : variables `EGEN_CTX_*` documentées et relayées ; `kernel/deployment.ts` ; extensions protégées ;
> tests (dont dérive et mode off).
> ⚠ **Mise à jour du 2 décembre 2026** : le canal compte désormais **15 variables** (ajout de `EGEN_CTX_DEFAULT_SPACE_NAME` et
> `EGEN_CTX_DEFAULT_SITE_NAME`, obligatoires dès que le système est actif — décision D33, `14` §3.3). Framework : PR #204 ; Core : `tools/ctx-env.mjs`.
>
> **Ordre impératif** : 1.1 → 1.7 (framework) → **1.8 publication** → 1.9 → 1.16 (Core).

---

## Partie A — Framework (pont des variables)

### Étape 1.1 — Déclarer les types `Window`

- **Où** : `framework/packages/framework/esm-globals/src/types.ts` (chercher `egenTenantMode`, ~ligne 81).
- **Faire** : à côté du bloc `egenTenant*`, ajouter un bloc `egenCtx*` **optionnel** et documenté (JSDoc), un champ par
  variable de `05` §3 : `egenCtxMode?: 'off' | 'spaces' | 'full'`, `egenCtxDefaultSpace?: string`,
  `egenCtxPreset?`, `egenCtxBootstrapUrl?`, `egenCtxAdmin?`, `egenCtxAdminPrivilege?`, `egenCtxLock?`,
  `egenCtxPersist?`, `egenCtxPersistUrl?`, `egenCtxRemember?`, `egenCtxUrlSync?`, `egenCtxSpaceParam?`,
  `egenCtxTenantScoped?`. Les booléens sont des **chaînes** (`string`) comme `egenTenantPersist` : c'est ce que
  transporte le pont.
- **Vérifier** : `yarn workspace @egen-civitas/esm-globals typescript` vert.
- **Piège** : ne pas typer les booléens en `boolean` : le pont injecte des chaînes.

### Étape 1.2 — Autoriser le préfixe public

- **Où** : `framework/packages/tooling/rspack-config/src/index.ts`, constante `PUBLIC_ENV_PREFIXES` (~ligne 230).
- **Faire** : `['EGEN_DEV_', 'EGEN_TENANT_', 'EGEN_CTX_']`.
- **Vérifier** : ajouter (dans le fichier de test voisin de `isPublicEnvKey`, à chercher) deux cas :
  `isPublicEnvKey('EGEN_CTX_MODE') === true` et `isPublicEnvKey('EGEN_CTXX_MODE') === false` (le `_` final du préfixe
  est obligatoire : on évite qu'une variable voisine soit publiée par accident).
- **Piège** : le commentaire au-dessus de la constante dit que cette liste est la **source unique** du « public » ;
  mettre à jour ce commentaire.

### Étape 1.3 — Défauts du framework

- **Où** : `framework/packages/tooling/rspack-config/.env.defaults`.
- **Faire** : ajouter un bloc commenté et **sûr** : `EGEN_CTX_MODE=off` (les autres variables restent **commentées**,
  documentées). Ne **rien** y mettre de métier ; aucun secret.
- **Vérifier** : un test de `resolvePublicEnv` (chercher l'existant) montre que `EGEN_CTX_MODE` vaut `off` sans `.env`
  consommateur et qu'un `.env` consommateur le surcharge.

### Étape 1.4 — Pont de build du shell

- **Où** : `framework/packages/shell/esm-app-shell/rspack.config.js` et `src/index.ejs`.
- **Faire** (calquer **exactement** le bloc tenant, lignes ~54-93, ~240, ~532 de `rspack.config.js`) :
  1. Définir `EGEN_CTX_ENV_TO_WINDOW_KEY` = objet `{ EGEN_CTX_MODE: 'egenCtxMode', … }` (les 13 variables de `05` §3).
  2. `assertSafeBridgeKeys('EGEN_CTX_*', [...Object.keys(table), ...Object.values(table)])`.
  3. Construire `egenCtxWindowOverrides` et `egenCtxConfigDef` exactement comme `egenTenantWindowOverrides` /
     `egenTenantConfigDef` (même `reduce`, même `JSON.stringify`).
  4. Ajouter `egenCtxConfigDef` : dans `buildHeadBootstrap({ bridges: [egenTargetConfigDef, egenTenantConfigDef, egenCtxConfigDef] })`
     et dans la liste des paramètres du rendu du template (à côté de `egenTenantConfigDef`, ~ligne 532).
  5. `index.ejs` : ajouter, **à la suite** du bloc tenant, un bloc identique conditionné par `egenCtxConfigDef && !egenBootstrap`.
- **Vérifier** : voir 1.6.
- **Piège** : oublier d'ajouter `egenCtxConfigDef` aux **deux** endroits (bootstrap *et* template) : la variable serait
  injectée dans un mode (avec/sans `egenBootstrap`) mais pas dans l'autre.

### Étape 1.5 — Pont de dev (`egen develop`)

- **Où** : `framework/packages/tooling/egen/src/commands/develop.ts` (tableau en tête, ~lignes 26-53).
- **Faire** : ajouter une ligne `{ envKey: 'EGEN_CTX_…', windowKey: 'egenCtx…', type: 'string' }` **par variable**,
  dans le même ordre que 1.4. Ajouter, près de la ligne qui logue le mode tenant (~ligne 129), un `logInfo` du mode
  de contexte quand il n'est pas `off`.
- **Vérifier** : test existant de `develop` (s'il existe) étendu ; sinon couvert par 1.7.
- **Piège** : ce tableau est une **recopie manuelle** de celui du shell (commentaire dans le fichier). Toute
  divergence est interceptée par le test de dérive (1.7).

### Étape 1.6 — Tests du pont du shell

- **Où** : `framework/packages/shell/esm-app-shell/tools/env-bridge.test.ts` (existant : s'en inspirer).
- **Faire** : ajouter des cas : (a) avec `EGEN_CTX_MODE=full`, le HTML/JS injecté contient `egenCtxMode` = `"full"` ;
  (b) sans variable, rien n'est injecté (`egenCtxConfigDef === null`) ; (c) variable booléenne passée en chaîne.
- **Vérifier** : `yarn workspace @egen-civitas/esm-app-shell test` vert.

### Étape 1.7 — Test de dérive des tables

- **Où** : nouveau test dans le framework (`esm-app-shell/tools/env-bridge-drift.test.ts`).
- **Faire** : le test **importe/lit** la table du shell (1.4) et la table de `develop.ts` (1.5) et vérifie :
  même ensemble de couples `variable → global`, même ordre, **toutes** les variables commencent par un préfixe de
  `PUBLIC_ENV_PREFIXES`, **tous** les globals sont déclarés dans `esm-globals` (lecture du fichier `types.ts` par
  expression régulière).
  Pour y parvenir proprement : **extraire** la table en un module partagé *si* c'est simple ; sinon, exporter la table
  du shell et lire celle de `develop.ts` par regex. Choisir l'option la plus simple et le dire dans le suivi.
- **Vérifier** : en retirant volontairement une ligne de `develop.ts`, le test **échoue** (essayer, puis annuler).
- **Pourquoi** : E11 — quatre copies manuelles = dérive certaine à terme.

### Étape 1.8 — Publier le framework

- **Faire** :
  1. `.changeset/<nom>.md` : `minor` pour `@egen-civitas/esm-globals`, `@egen-civitas/rspack-config`,
     `@egen-civitas/esm-app-shell`, `@egen-civitas/egen`. Texte : « Ajout du canal `EGEN_CTX_*` (pont `window.egenCtx*`). »
  2. PR `feat/ctx-env-bridge` → `main`, CI verte, fusion.
  3. Attendre la PR **« chore: release packages »** ouverte par la CI, la fusionner ; vérifier la publication npm.
  4. Dans le Core : `yarn deps:egen` puis `yarn deps:egen:check`, **commit du `yarn.lock`**.
- **Vérifier** : `yarn why @egen-civitas/esm-app-shell` dans le Core montre la nouvelle version.
- **Piège** : sans cette étape, tout ce qui suit **ne verra jamais** `window.egenCtx*` (le shell est un paquet
  pré-compilé).

---

## Partie B — Core (lecture et gating)

### Étape 1.9 — Pont de production du Core

- **Où** : `core/tools/serve-prod.mjs` (liste `BRIDGED`, ~ligne 64) et son test (`prepare-prod.test.mjs` /
  tests voisins — chercher ceux qui couvrent `BRIDGED`).
- **Faire** : ajouter les 13 entrées `['EGEN_CTX_MODE', 'egenCtxMode', 'string']`, … **dans le même ordre** que 1.4.
  Mettre à jour le commentaire d'en-tête (`EGEN_TENANT_*` → ajouter `EGEN_CTX_*`).
- **Vérifier** : lancer `node tools/serve-prod.mjs` avec `EGEN_CTX_MODE=full` ; la page servie contient
  `egenCtxMode`.
- **Test de dérive côté Core** (le framework ne peut pas lire ce fichier) : `tools/env-bridge-drift.test.mjs` lit la liste
  `BRIDGED` de `serve-prod.mjs` et vérifie que (a) elle contient exactement les 13 couples `EGEN_CTX_* → egenCtx*` de
  `05` §3, (b) chaque global est déclaré dans les types `Window` du paquet installé `@egen-civitas/esm-globals`.

### Étape 1.10 — Documenter dans `example.env`

- **Où** : `core/example.env`.
- **Faire** : ajouter une section « SYSTÈME DE CONTEXTE (Espace/Site) » **au même style** que la section tenant :
  philosophie, priorité, une rubrique par variable (valeurs, défaut, exemple **commenté**). Y dire clairement :
  *« Par défaut le système est OFF ; un déploiement qui utilisait déjà les sélecteurs d'Espace/Site doit poser
  EGEN_CTX_MODE=full. »*
- **Vérifier** : relecture par un pair ; le bloc ne contient **aucune** valeur métier.

### Étape 1.11 — `kernel/deployment.ts` (le lecteur unique)

- **Où** : créer `packages/apps/esm-spaces-sites-app/src/kernel/deployment.ts` et `deployment.test.ts`.
- **Faire** :
  1. Types : `CtxMode = 'off'|'spaces'|'full'`, `PersistKind = 'memory'|'local'|'http'`, et
     `DeploymentConfig` (mode, `levels:{spaces,sites}`, `defaultSpaceId`, `preset`, `bootstrapUrl`, `adminEnabled`,
     `adminPrivilege`, `locked`, `persist`, `persistUrl`, `remember`, `urlSync`, `spaceParam`, `tenantScoped`).
  2. `readDeployment(overrides?)` : lit `window.egenCtx*` via une petite fonction `win(key)` (même que le tenant :
     `undefined` si absent ou vide), applique défauts (`05` §3), normalise (énumérations, booléens), **avertit une fois**
     par valeur invalide (mémoriser les messages déjà émis).
  3. Règles : `levels.spaces = mode !== 'off'` ; `levels.sites = mode === 'full'` ; `adminEnabled` =
     (mode ≠ off) **et** `egenCtxAdmin !== 'off'`. Si `persist === 'http'` sans `persistUrl` → retombe sur `memory` +
     avertissement.
  4. Exporter aussi `isContextEnabled(): boolean` (= mode ≠ off) pour les composants.
  5. `overrides` : objet partiel appliqué **en priorité** (tests).
  6. **Mémoïsation** : la lecture est idempotente et peu coûteuse ; exposer `resetDeploymentCache()` pour les tests.
- **Tests** (table, `09` §2.1) : défaut sans global ; chaque valeur valide ; valeur inconnue → défaut + **un seul**
  `console.warn` ; booléens `false`/`0`/`FALSE`/`''` ; niveaux par mode ; `http` sans URL ; priorité `overrides`.
- **Vérifier** : `yarn workspace @egen-civitas/esm-spaces-sites-app test` vert.
- **Piège** : ne **pas** lire `window` au chargement du module (import-time) : lire à l'appel, pour que les tests
  puissent poser `window.egenCtxMode` avant.

### Étape 1.12 — Protéger le runtime par l'interrupteur

- **Où** : `src/index.ts`, `src/context-selectors/context-selectors.component.tsx`,
  `src/spaces/space-menu.component.tsx`, `src/spaces/space-selector.component.tsx`.
- **Faire** :
  1. `startupApp()` : appeler `readDeployment()` **d'abord**. Si mode `off` : publier l'état « éteint » (1.13) et
     **retourner avant** `defineConfigSchema` / `getConfig` / abonnements. (Le schéma de config n'est pas défini quand le
     système est éteint : zéro surcoût.)
  2. Les deux composants d'extension (`contextSelectors`, `spaceMenu`) : en tête, `if (!isContextEnabled()) return null;`
     (et, pour la cascade de sites, `if (!readDeployment().levels.sites)` → ne pas monter la cascade).
  3. Ne **rien** supprimer des `routes.json` (les extensions restent déclarées ; elles rendent `null`).
- **Vérifier** : voir 1.14.
- **Piège** : un hook appelé *avant* le `return null` conditionnel viole les règles des hooks si le retour est placé
  après certains hooks ; placer la condition dans un **composant enveloppe** (`<Gate>`) plutôt qu'au milieu d'un
  composant existant.

### Étape 1.13 — Publier l'état « éteint » (écrivain unique, version minimale)

- **Où** : `src/kernel/contribution-context.ts` (+ test).
- **Faire** : définir localement `CONTRIBUTION_CONTEXT_STORE = 'egen-contribution-context'` et l'interface
  `ContributionContext` (`04` §3.4) ; `publishContributionContext(partial)` écrit via `getGlobalStore`. En phase 1,
  seul l'état éteint/niveaux est publié (avec `overrides: {}`) ; les valeurs actives viennent en phase 2. (En phase 3, ce fichier importera
  la constante et le type **depuis le framework** et supprimera sa copie locale.)
- **Vérifier** : test : mode `off` → `enabled:false`, niveaux faux ; mode `full` → `enabled:true`, niveaux vrais.

### Étape 1.14 — Test d'acceptation de l'interrupteur (le « test qui prouve »)

- **Où** : `src/kernel/off-mode.acceptance.test.tsx`.
- **Faire** : avec `window.egenCtxMode` absent puis `'off'` : (a) rendre les deux extensions → **aucun nœud** DOM ;
  (b) `startupApp()` n'appelle **ni** `defineConfigSchema` **ni** `getConfig` (spies) ; (c) store neutre `enabled:false` ;
  (d) aucun `fetch` (spy). Puis `'full'` : les sélecteurs se rendent (avec la config de test neutre).
  Ajouter `deployment-single-reader.architecture.test.ts` : le test lit tous les fichiers de `src/` (hors
  `kernel/deployment.ts` et tests) et échoue si l'un contient `egenCtx`.
- **Vérifier** : tests verts ; en retirant la garde de 1.12 le test **échoue** (essayer).

### Étape 1.15 — Vérification manuelle en développement

- **Faire** : dans le `.env` local du Core, `EGEN_CTX_MODE=off` puis `yarn start` : plus de sélecteurs, console propre.
  Puis `EGEN_CTX_MODE=full` : les sélecteurs reviennent comme avant. Puis `spaces` : espaces sans cascade de sites.
- **Piège** : `yarn start` (`egen develop`) lit le `.env` **au lancement** : redémarrer après modification.

### Étape 1.16 — Documentation et suivi

- Mettre à jour le README de `esm-spaces-sites-app` (section « Activation »), cocher la phase dans le suivi,
  consigner les commits (framework PR n°, Core commit).

## Critères de sortie de la phase 1

- [ ] `EGEN_CTX_*` traversent build, dev et prod (preuve : test de dérive + essai manuel).
- [ ] Défaut `off` : rien de monté, rien d'appelé (test d'acceptation).
- [ ] Modes `spaces` / `full` donnent les bons niveaux dans le store neutre.
- [ ] Lecteur unique verrouillé par test d'architecture.
- [ ] Framework publié, Core aligné, `example.env` documenté, note de migration amorcée (R1).
