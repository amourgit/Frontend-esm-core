# Phase 4 — Déclarations par les apps (internes et externes) et affectations

> **Objectif** : toute app, interne ou externe, **participe au contexte par déclaration** ; plus aucune valeur propre à
> une organisation n'est codée dans un `routes.json` du dépôt ; l'organisation peut **affecter** une contribution à
> des Espaces/Sites **par configuration** (sans éditer l'app).
> **Dépôt** : Core (+ test d'intégration externe). **Prérequis** : phases 2 et 3 (pipeline FW-05 publié, politique du Core en place — D35).
> **Concept nouveau — les affectations** : une **surcouche de configuration** qui remplace, pour une contribution
> donnée, ses `spaces` / `sites` / `sitesScope`. Elle ne modifie **jamais** le `routes.json` de l'app : elle est
> lue par le noyau, publiée dans le store neutre (`overrides`) et appliquée par `isContributionVisible` **du noyau du Core**, via la politique `egen-context`
> (étapes 3.7 et 3.8 ; D35, D36). Cela résout le problème « une app livrée ne peut pas connaître les `id` d'espaces d'un client ».

---

### Étape 4.1 — Inventaire des `meta` de contexte existantes

- **Faire** :
  ```sh
  grep -rn "\"workspaces\"" packages/apps --include=routes.json
  grep -rn "workspaces" packages/apps --include=*.ts --include=*.tsx -l | grep -v node_modules
  ```
  Dresser dans le suivi un tableau : *app / extension / valeur de `workspaces` / décision* (voir 4.8).
- **Vérifier** : le tableau couvre **toutes** les occurrences (comparer au nombre de résultats du grep).
- **Exemple connu** : `esm-sites-app/src/routes.json` contient des entrées avec `"workspaces": ["intranet"]`
  (valeur propre à un déploiement, **interdite** par `02` §4).

### Étape 4.2 — Étendre le test de cohérence des routes

- **Où** : `tools/check-nav-routes.mjs` (+ son test, s'il existe ; sinon en créer un `check-nav-routes.test.mjs`).
- **Faire** : ajouter les règles de `08` §8 (`spaces`/`sites` = tableaux de chaînes, `sitesScope`, `requires`, format des
  `id`) ; **échouer** si un `routes.json` du dépôt contient une valeur de `spaces`/`workspaces`/`sites` **différente
  de `'*'`** (principe : une app livrée ne cible pas d'`id` de client). Exception documentée : une liste d'autorisation
  `tools/context-meta-allowlist.json` (vide au départ) pour les cas justifiés.
- **Vérifier** : le script échoue sur la forme actuelle (`workspaces:["intranet"]`), preuve qu'il détecte ; il passera
  après 4.8.

### Étape 4.3 — Sites déclarés par les apps : champ d'appartenance

- **Où** : `src/sites/site-registry.ts` (lire d'abord comment il lit le slot `sites-registry-slot` et la forme de `meta`).
- **Faire** : accepter, dans la déclaration d'un site par une app, un champ **optionnel** `spaces` (tableau de chaînes,
  défaut `['*']`) ; le copier dans le site du registre. Documenter dans `08` §5 et le README de l'app.
- **Tests** : site déclaré sans `spaces` → `['*']` ; avec `spaces` → conservé ; valeur invalide → ignorée + issue de
  diagnostic.
- **Décision à consigner** : le champ d'appartenance est-il suffisant ou faut-il un champ `apps` ? **Retenu** :
  suffisant (une app qui « fournit des contenus » pour un site le fait en déclarant ses contributions avec
  `meta.sites`).

### Étape 4.4 — Modèle des affectations (configuration)

- **Où** : `src/kernel/model.ts`, `src/config-schema.ts`, `src/kernel/sources.ts`, `src/kernel/validate.ts` (+ tests).
- **Faire** : ajouter à la config un tableau `assignments` :
  ```json
  "assignments": [
    { "contribution": "<clé>", "spaces": ["id-espace"], "sites": ["id-site"], "sitesScope": "subtree" }
  ]
  ```
  - `contribution` : la **clé de contribution** (étape 4.5). `spaces`/`sites`/`sitesScope` : **remplacent** (pas
    de fusion) ceux déclarés par l'app ; un champ absent = on garde celui de l'app. `enabled:false` = affectation inactive.
  - Fusion par couches : par `contribution` (même règle que les espaces, `06` §2.1) ; défaut `[]`.
  - Validation : `contribution` non vide ; ids de format valide ; références d'espaces/sites **inconnues tolérées**
    (la structure peut évoluer indépendamment ; l'administration les **signale** dans Diagnostic, mais ne les efface pas).
- **Tests** : fusion, remplacement partiel, désactivation, entrée invalide ignorée sans exception.

### Étape 4.5 — Clé de contribution (identité stable)

- **Où** : lire `esm-navigation-app/src/hooks/useSlotNavEntries.ts` et le type `SlotNavEntry` ; lire comment
  `useExtensionSlotMeta` renvoie ses éléments.
- **Faire** : établir la **clé** = `<moduleName>/<nom de l'extension>` si le module est disponible dans les entrées du
  slot, sinon `<nom de l'extension>` seul. **Vérifier** l'unicité sur le dépôt :
  ```sh
  grep -rhn '"name"' packages/apps/*/src/routes.json | sort | uniq -d
  ```
  (doublons = clé ambiguë ⇒ obligation d'inclure le module). Documenter la règle choisie dans le suivi et `08`.
- **Faire aussi** : une fonction pure `contributionKey(entry)` dans le Core (un seul endroit), testée.
- **Piège** : si le module n'est pas exposé par le slot, **ne pas** bricoler : consigner et proposer une
  extension minimale **neutre** du framework (champ `moduleName` dans l'entrée de slot ; le pipeline FW-05 fournit déjà `moduleName` et `key` dans son contexte) — c'est un ajout générique acceptable, sans mot de la liste interdite (`16` §1, R2).

### Étape 4.6 — Publier les affectations dans le store neutre

- **Où** : `src/kernel/contribution-context.ts`.
- **Faire** : alimenter `overrides` (`Record<clé, { spaces?, sites?, sitesScope? }>`) depuis les affectations actives
  de la configuration fusionnée ; mêmes règles d'idempotence que 2.10.
- **Tests** : affectation ajoutée → `overrides` mis à jour ; retirée → disparue ; mode `off` → `overrides` vide.

### Étape 4.7 — La navigation applique les affectations

- **Où** : `esm-navigation-app/src/utils/buildNavItemsFromSlot.ts`.
- **Faire** : appeler `isContributionVisible(entry.meta, ctx, contributionKey(entry))` (le 3ᵉ paramètre active la
  surcouche). Repli local : appliquer l'`override` si présent, même dans la copie minimale.
- **Tests** : une entrée **sans** `meta` de contexte, affectée à `espace-b` → visible seulement dans `espace-b` ;
  une entrée déclarée pour `espace-a` par l'app, affectée à `espace-b` → seulement `espace-b` (remplacement).

### Étape 4.8 — Migrer les apps internes (supprimer les valeurs de client) — **avancée au 2 décembre 2026**

- **Faire**, pour **chaque** ligne du tableau de 4.1 :
  1. Retirer la valeur propre à un déploiement du `routes.json` : l'entrée n'a plus de déclaration, donc elle appartient à
     l'**Espace par défaut** (règle `14` §4) — elle reste visible au déploiement. Si l'app doit apparaître **dans tous les Espaces**,
     la remplacer par `"*"` (voir 4.13).
  2. Si le comportement actuel du déploiement de référence doit être **préservé**, ajouter l'affectation
     correspondante dans le **gabarit de ce déploiement** (phase 8) — jamais dans le code.
  3. Mettre à jour le test `routes.test.ts` de l'app.
- **Interdit** : toucher à la logique métier ou à l'authentification de ces apps (seul le `routes.json` change).
- **Vérifier** : `node tools/check-nav-routes.mjs` vert (4.2) ; tests de chaque app touchée verts.
- **Piège** : l'entrée de l'app « Sites » est traitée en phase 5 (reconstruction) — ne pas la modifier ici au-delà de
  `workspaces`.

### Étape 4.9 — Apps externes : traversée sans altération

- **Où** : `tools/external-apps.mjs`, `tools/sync-external-apps.mjs`, `tools/serve-prod.mjs` (snapshot de routes) et
  leurs tests `*.test.mjs` existants.
- **Faire** : ajouter un test qui fait passer un `routes.json` d'app externe contenant `meta.spaces`, `meta.sites`,
  `meta.sitesScope`, `meta.requires` à travers la chaîne et vérifie que le résultat servi les contient **à
  l'identique**. Si un maillon les supprime ou les réécrit, **corriger ce maillon uniquement** et consigner.
- **Vérifier** : test vert ; une app externe d'essai déclarant `meta.requires:['sites']` disparaît en mode `spaces`.

### Étape 4.10 — Outillage d'échafaudage

- **Où** : `tools/scaffold-app.py`.
- **Faire** : ne **pas** ajouter de `meta` de contexte au gabarit généré (règle : une app neuve est visible
  partout). Ajouter un commentaire/lien de documentation vers `08` dans le README généré.

### Étape 4.13 — Apps « globales » : déclarer `*`

- **Faire** : passer en revue **chaque** entrée de navigation et extension des 29 apps et décider : *propre au défaut* (aucune
  déclaration) ou *globale* (`"spaces": ["*"]`, et `"sites": ["*"]` si pertinent) — typiquement aide, recherche, notifications, profil,
  apparence. Consigner un tableau « app / entrée / décision / raison » dans le suivi. Seul le `routes.json` change.
- **Vérifier** : avec un second Espace créé, les entrées globales y apparaissent, les autres non (test d'intégration de la navigation).

### Étape 4.11 — Guide pour les équipes d'apps

- **Où** : `docs/guide-contexte-org.md` (nouveau).
- **Faire** : recopier et illustrer `08` pour des développeurs d'apps (déclarer, ne pas déclarer, affecter, apps
  externes, erreurs courantes, check-list de revue).

### Étape 4.12 — Suivi

- Mettre à jour le suivi ; clore le tableau de 4.1 (toutes les lignes « migrée »).

## Critères de sortie de la phase 4

- [ ] Plus aucune valeur de client dans un `routes.json` du dépôt (test 4.2 vert).
- [ ] Affectations : modèle, fusion, publication, application dans la navigation (testés).
- [ ] Apps externes : `meta` de contexte traversent la chaîne sans altération (test).
- [ ] Guide d'équipe publié.
