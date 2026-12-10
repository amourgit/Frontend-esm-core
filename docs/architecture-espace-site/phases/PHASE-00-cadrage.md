# Phase 0 — Cadrage, état de référence, branche

> **Objectif** : partir d'une base saine et d'un vocabulaire figé, pour que les phases suivantes ne se heurtent à
> aucune surprise. **Aucun code produit** dans cette phase (hors outillage de mesure).
> **Dépôts** : lecture des deux ; aucune écriture hors `docs/` et `SUIVI`.
> **Prérequis** : aucun. **Durée indicative** : une demi-journée.

---

## Étape 0.1 — Lire le dossier dans l'ordre

- **Faire** : lire `01`, `02`, `03`, `04`, `05`, `06`, puis `10`. Lire `07`, `08`, `09`, `11` en survol.
- **Vérifier** : vous pouvez expliquer *à voix haute* (a) pourquoi le système est éteint par défaut, (b) la différence
  entre catégorie A et catégorie B de réglages, (c) ce que fait `isContributionVisible` quand aucun site n'est actif.
- **Piège** : sauter `02` — le vocabulaire se retrouve ensuite dans chaque nom de fonction.

## Étape 0.2 — Mesurer l'état de référence (avant de toucher à quoi que ce soit)

- **Où** : racine du Core.
- **Faire** :
  1. `git checkout main && git pull && yarn install`.
  2. Lancer, **un par un**, et noter le résultat (vert / rouge + noms des tests rouges) :
     ```sh
     yarn turbo run test --filter="@egen-civitas/esm-spaces-sites-app"
     yarn turbo run test --filter="@egen-civitas/esm-sites-app"
     yarn turbo run test --filter="@egen-civitas/esm-navigation-app"
     yarn turbo run build --filter="@egen-civitas/esm-spaces-sites-app"
     yarn turbo run typescript --filter="@egen-civitas/esm-spaces-sites-app"
     ```
  3. Dans le **framework** : `yarn workspace @egen-civitas/esm-extensions test` et
     `yarn workspace @egen-civitas/esm-tenant test`.
- **Vérifier** : un tableau « état de référence » est recopié dans `SUIVI-ESPACE-SITE.md` §« Base de référence ».
- **Pourquoi** : sans cette mesure, on ne sait pas distinguer *vos* échecs des échecs **anciens** (déjà connus :
  typecheck/tests anciens, cf. règle `--no-verify`).
- **Piège** : le nom exact des paquets (`@egen-civitas/…` ou `@egen-civitas/…`) — lire le champ `name` du `package.json` de
  chaque app avant de filtrer (ex. `esm-spaces-sites-app` s'appelle `@egen-civitas/esm-spaces-sites-app`).

## Étape 0.3 — Convention de branches et de publication

- **Core** : on travaille par petits commits **directement sur `main`**, poussés dès que l'étape est validée et les
  tests verts (convention du dépôt).
- **Framework** : une branche par sujet (`feat/contribution-context`), **PR** vers `main`, puis fusion ; la
  publication passe par **changesets** (PR de version automatique « chore: release packages »).
- **Faire** : créer dans le suivi la table « Commits » (étape → commit Core / PR framework).
- **Vérifier** : vous savez où ajouter un fichier `.changeset/*.md` dans le framework (dossier `.changeset/` à la
  racine ; en lire un existant pour le format).

## Étape 0.4 — Inventaire des usages existants (grep outillé)

- **Faire** (racine du Core, puis du framework) et consigner les **comptes** dans le suivi :
  ```sh
  grep -rn "workspaces" packages --include=*.ts --include=*.tsx --include=*.json -l | grep -v node_modules
  grep -rn "egen-spaces-sites" packages --include=*.ts --include=*.tsx -l | grep -v node_modules
  grep -rn "sites-registry-slot" packages --include=*.ts --include=*.tsx --include=*.json -l | grep -v node_modules
  grep -rn "isNavEntryInWorkspace" packages --include=*.ts --include=*.tsx -l | grep -v node_modules
  ```
- **Vérifier** : la liste des **consommateurs** du store `egen-spaces-sites` est connue (ils ne doivent pas casser).
- **Pourquoi** : aucun nom de store ni de clé existant ne sera renommé ; ces consommateurs sont les garde-fous.

## Étape 0.5 — Comprendre le modèle à imiter : le système tenant

- **Où** : `framework/packages/framework/esm-tenant/src/{config/env.ts, setup.ts, types.ts}` et
  `framework/packages/shell/esm-app-shell/rspack.config.js` (lignes ~54-93) + `src/index.ejs` (~71-74).
- **Faire** : suivre **à la main** le trajet de `EGEN_TENANT_MODE` : `.env` → `process.env` → table
  `EGEN_TENANT_ENV_TO_WINDOW_KEY` → `Object.assign(window, …)` dans `index.ejs` → `win('egenTenantMode')` dans
  `env.ts` → `setupTenantSystem()`.
- **Vérifier** : vous savez dire **dans quel fichier** se trouve chacun de ces maillons (réponses dans `03` §2).

## Étape 0.6 — Comprendre la configuration runtime du Core

- **Où** : `core/tools/runtime-config.mjs`, `core/egen-config.example.json`, `core/docs/integration-apps/`
  (parties « configuration »).
- **Faire** : retrouver comment une clé de module (`@egen-civitas/esm-spaces-sites-app`) d'un fichier `configUrls`
  atteint `getConfig(moduleName)`.
- **Vérifier** : vous pouvez créer un `egen-config.json` local avec **un** espace et le voir dans les sélecteurs
  (test manuel, avant toute modification).
- **Piège** : le fichier est lu **à froid** (au démarrage du Core) : redémarrer après modification.

## Étape 0.7 — Confirmer les décisions ouvertes et figer

- **Faire** : relire `11-decisions-et-risques.md`. Les décisions **ouvertes** (D20, D21) ne bloquent pas ces phases :
  elles se tranchent aux étapes indiquées. Toute autre remise en cause se fait **par écrit** dans le suivi
  (« Décision modifiée : D? → raison »).
- **Vérifier** : le suivi contient la ligne « Phase 0 terminée — décisions figées ».

## Étape 0.8 — Critères de sortie de la phase 0

- [ ] Base de référence mesurée et consignée.
- [ ] Inventaire des consommateurs consigné.
- [ ] Trajet `.env` du tenant compris.
- [ ] Convention de publication (Core/framework) comprise.
- [ ] `SUIVI-ESPACE-SITE.md` : phase 0 cochée.
