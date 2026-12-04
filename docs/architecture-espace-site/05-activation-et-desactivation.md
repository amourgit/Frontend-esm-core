# 05 — Activation et désactivation (l'interrupteur maître)

> Modèle à imiter : le système tenant (`EGEN_TENANT_MODE`, `framework/packages/framework/esm-tenant/src/config/env.ts`).
> Même philosophie : **éteint par défaut, zéro surcoût, une variable `.env`, un global `window`, une priorité claire.**

## 1. Les modes

`EGEN_CTX_MODE` :

| Valeur | Niveaux actifs | Description |
| --- | --- | --- |
| `off` (**défaut**) | aucun | Système éteint. Plateforme « sans contexte ». |
| `spaces` | Espaces | Espaces seulement. Pas de Sites : pas de cascade de sites, pas de page « Sites », `meta.sites` ignoré. |
| `full` | Espaces + Sites | Hiérarchie complète. |

Toute autre valeur (faute de frappe) → **`off`** + un avertissement console **une seule fois** (jamais de plantage).

> Pourquoi pas `sites` sans `spaces` ? Un Site vit dans une audience ; sans Espace, la notion d'audience disparaît et
> le Site devient un simple filtre fonctionnel — cas jugé rare, laissé à l'horizon (phase 11). Le mode `full` avec
> **un seul espace joker** couvre le besoin « sites seulement » sans code supplémentaire.

## 2. Comportement par mode (contrat vérifiable)

| Élément | `off` | `spaces` | `full` |
| --- | --- | --- | --- |
| Sélecteur d'Espace (TopBar) et menu d'Espace (panneau latéral) | absents (rendent `null`) | présents* | présents* |
| Cascade de sites (TopBar) | absente | absente | présente* |
| Store `egen-contribution-context` | `enabled:false` | `levels.sites:false` | tout actif |
| Store `egen-spaces-sites` | état initial vide, jamais alimenté | espaces seulement | complet |
| Registre de sites (`sites-registry-slot`) | **non lu** (aucun abonnement) | non lu | lu |
| Filtrage `meta.spaces` / `meta.workspaces` | **inactif** (tout visible) | actif : non déclaré = Espace par défaut | actif : idem |
| Filtrage `meta.sites` | inactif | inactif | actif : non déclaré = Site par défaut |
| Contributions avec `meta.requires` | masquées | masquées si elles exigent `sites` | visibles |
| Page et navigation de l'app « Sites » | masquées / « non disponible » | masquées | visibles |
| Administration du contexte | **absente** | présente (Espaces) | présente (Espaces + Sites) |
| Lecture/écriture dans l'URL (`?space=`, `/sites/{id}`) | aucune | espace seulement | espace + site |
| Mémoire de l'Espace actif (localStorage) | aucune | oui (si `EGEN_CTX_REMEMBER`) | oui |
| Requêtes réseau dues au système | **aucune** | aucune (sauf adaptateur `http`) | idem |

\* sous réserve de `selectors.showSpaces` / `selectors.showSites` (config de structure) et d'au moins un élément à
afficher. En mode ≠ `off` il existe toujours au moins l'Espace par défaut (`14`) : le sélecteur d'Espace est donc **visible même avec un seul Espace**.

**Test d'acceptation de l'interrupteur** (phase 1, étape 1.9) : avec `EGEN_CTX_MODE=off`, un test de rendu vérifie que
*aucun* nœud du système n'est monté, qu'aucun abonnement n'est créé et que `getContributionContext().enabled === false`.

## 3. Les variables d'environnement `EGEN_CTX_*`

Toutes **optionnelles**. Lues côté build/serveur, relayées au navigateur par `window.egenCtx*`.

| Variable | Global `window` | Valeurs | Défaut | Rôle |
| --- | --- | --- | --- | --- |
| `EGEN_CTX_MODE` | `egenCtxMode` | `off` \| `spaces` \| `full` | `off` | Interrupteur maître |
| `EGEN_CTX_DEFAULT_SPACE` | `egenCtxDefaultSpace` | un `id` | *(vide)* | Espace **par défaut** (pointeur) quand la configuration n'en désigne pas d'autre (surchargeable par la config de structure) |
| `EGEN_CTX_DEFAULT_SPACE_NAME` | `egenCtxDefaultSpaceName` | texte (≤ 80, sans `<` `>` ni contrôle) | *(aucun)* | **OBLIGATOIRE** si mode ≠ off : nom de l'Espace par défaut du système |
| `EGEN_CTX_DEFAULT_SITE_NAME` | `egenCtxDefaultSiteName` | texte (mêmes règles) | *(aucun)* | **OBLIGATOIRE** si mode = full : nom du Site par défaut du système |
| `EGEN_CTX_PRESET` | `egenCtxPreset` | nom de gabarit intégré | *(vide)* | Gabarit d'amorçage chargé comme **couche la plus basse** de structure (ex. `empty`) |
| `EGEN_CTX_BOOTSTRAP_URL` | `egenCtxBootstrapUrl` | URL/chemin d'un JSON | *(vide)* | Gabarit d'amorçage externe (prime sur `EGEN_CTX_PRESET`) |
| `EGEN_CTX_ADMIN` | `egenCtxAdmin` | `on` \| `off` | `on` si mode ≠ off | Autorise ou supprime l'administration du contexte |
| `EGEN_CTX_ADMIN_PRIVILEGE` | `egenCtxAdminPrivilege` | nom de privilège | `context.admin` | Privilège exigé pour l'administration |
| `EGEN_CTX_LOCK` | `egenCtxLock` | `true` \| `false` | `false` | **Verrouille** la structure : l'administration passe en lecture seule (déploiements pilotés par fichier) |
| `EGEN_CTX_PERSIST` | `egenCtxPersist` | `memory` \| `local` \| `http` | `memory` | Adaptateur de persistance des changements d'administration |
| `EGEN_CTX_PERSIST_URL` | `egenCtxPersistUrl` | URL | *(vide)* | Point d'accès de l'adaptateur `http` (contrat en phase 7) |
| `EGEN_CTX_REMEMBER` | `egenCtxRemember` | `true` \| `false` | `true` | Mémoriser l'Espace actif entre deux visites |
| `EGEN_CTX_URL_SYNC` | `egenCtxUrlSync` | `true` \| `false` | `true` | Refléter l'Espace actif dans l'URL (`?space=`) |
| `EGEN_CTX_SPACE_PARAM` | `egenCtxSpaceParam` | nom de paramètre | `space` | Nom du paramètre d'URL de l'Espace |
| `EGEN_CTX_TENANT_SCOPED` | `egenCtxTenantScoped` | `true` \| `false` | `false` | Préfixer clés de persistance et mémoire par le tenant actif |

Règles de lecture (proches de `esm-tenant`) : valeur absente ou vide → défaut ; booléens : `false`, `0`, `no` et `off`
(casse indifférente) = faux, tout le reste = vrai ; énumérations : valeur inconnue → défaut + avertissement unique.

## 4. Priorité des réglages de déploiement (catégorie A)

Les réglages de **cette table** sont des *décisions de déploiement*. Ils sont **autoritaires** : ni la configuration de
structure, ni l'interface d'administration ne peuvent les contredire (sinon l'administration pourrait rallumer ce que
l'exploitant a éteint — c'est le cœur du principe P1).

Du plus fort au plus faible :

1. Argument direct de `readDeployment({ … })` (tests, intégrations).
2. `window.egenCtx*` (pont injecté par le shell ou par `serve-prod`).
3. `EGEN_CTX_*` (lues au build/serveur, c'est la source de 2).
4. `.env.defaults` du framework (couche de défauts).
5. Valeurs par défaut internes (colonne « Défaut » ci-dessus).

> Remarque : 2 et 3 décrivent le **même** chemin (la variable d'environnement devient le global). Le tableau
> reprend la hiérarchie du tenant pour rester lisible par ceux qui la connaissent.

La configuration de **structure** (espaces, sites, sélecteurs — catégorie B) suit **une autre** hiérarchie, décrite
dans `06-configuration.md` §3.

## 4bis. Démarrage refusé (fail-fast)

Activé (`spaces` ou `full`) **sans** les noms par défaut — ou avec un réglage fourni mais invalide —, le serveur **ne démarre pas** et affiche un
rapport explicite (variable, problème, valeur lue, valeur à définir, où, comment désactiver). Règles et lignes de défense : `14` §3.3.

## 5. Mise en œuvre du canal `.env` (liste exhaustive des endroits à toucher)

Une famille de variables ajoutée = **plusieurs** modifications réparties sur deux dépôts. La phase 1 les liste étape par étape ; en voici la carte :

| # | Dépôt | Fichier | Modification |
| --- | --- | --- | --- |
| 1 | framework | `packages/tooling/rspack-config/src/index.ts` | `PUBLIC_ENV_PREFIXES` += `'EGEN_CTX_'` |
| 2 | framework | `packages/tooling/rspack-config/.env.defaults` | Bloc commenté `EGEN_CTX_*` (défauts sûrs, mode `off`) |
| 3 | framework | `packages/shell/esm-app-shell/rspack.config.js` | Table `EGEN_CTX_ENV_TO_WINDOW_KEY`, `assertSafeBridgeKeys('EGEN_CTX_*', …)`, passage au rendu `index.ejs` et à `buildHeadBootstrap({ bridges })` |
| 3b | framework | `packages/shell/esm-app-shell/src/index.ejs` | Bloc `Object.assign(window, <%= egenCtxConfigDef %>)` (calqué sur le bloc tenant) |
| 4 | framework | `packages/tooling/egen/src/commands/develop.ts` | Lignes `{ envKey, windowKey, type }` correspondantes + log d'information du mode |
| 5 | framework | `packages/framework/esm-globals/src/types.ts` | `Window.egenCtx*` (types, JSDoc) |
| 6 | core | `tools/serve-prod.mjs` | Entrées dans la liste `BRIDGED` |
| 7 | core | `example.env` | Documentation du bloc `EGEN_CTX_*` (voir la section tenant : même style) |

**Tests de dérive** : côté framework (phase 1, étape 1.7), un test vérifie que les tables 3 et 4 contiennent exactement
les mêmes couples `variable → global`, que chaque variable commence par un préfixe de la liste 1 et que chaque global
est typé (5) ; côté Core (étape 1.9), un test vérifie que la liste 6 contient les mêmes couples et que ses globals sont
déclarés dans les types publiés.

## 6. Garde-fous

- **Aucun secret** dans `EGEN_CTX_*` : le contenu est PUBLIC (servi au navigateur). `EGEN_CTX_PERSIST_URL` ne doit
  jamais contenir de jeton ; l'authentification de l'adaptateur `http` passe par la session existante.
- **Interrupteur non contournable** : le code qui lit le mode vit à **un seul endroit** (`kernel/deployment.ts`) ;
  un test d'architecture interdit toute autre lecture de `window.egenCtx*`.
- **Verrou** : si `EGEN_CTX_LOCK=true`, toutes les écritures d'administration sont refusées par le **noyau** (pas
  seulement grisées dans l'interface).
- **Migration des déploiements existants** : le défaut `off` retire les sélecteurs là où ils étaient affichés.
  Les déploiements qui les utilisent doivent poser `EGEN_CTX_MODE=full` (phase 10, étape 10.7 : note de migration et
  mise à jour de `example.env`).
