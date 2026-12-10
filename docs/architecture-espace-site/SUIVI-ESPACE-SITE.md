# Suivi d'avancement — Architecture Espace → Site → Apps

> **Point de reprise** : **REPRISE : lire `16-reforme-de-decembre-divergences-et-decisions.md` PUIS `15-guide-de-reprise.md`** (la réforme du 8 décembre a **reconstruit la phase 3** : D35 à D42). Phase 0 : faite ; phase 1 : faite sauf 1.15 (vérification manuelle en navigateur) ; phase 2 : 2.1 à 2.12 et 2.16 faites ; **prochaine étape : 2.13**, puis 2.14, 2.15, puis phase 3 sur FW-05. Aucune branche en attente.
> **Règle** : mettre à jour ce fichier à **chaque** étape terminée (case, commit, décisions, pièges) **avant** de pousser.
> Dossier de conception : [`00-LISEZ-MOI.md`](./00-LISEZ-MOI.md). Guide du développeur : [`10-guide-developpeur.md`](./10-guide-developpeur.md).

## 0. Reprise rapide (2 décembre 2026)

| Question | Réponse |
| --- | --- |
| Où en est-on ? | Phase 2, étape **2.13** (2.12 faite). **Réforme du 8 décembre étudiée** : `16-…` (D35 à D42), phase 3 réécrite. |
| Qu'est-ce qui reste de la phase 2 ? | Test 2.13, test d'intégration 2.14, README 2.15. |
| Et après ? | **Phase 3** : framework d'abord (3.1 → 3.6), **publication par le propriétaire**, puis Core (3.7 → 3.13). |
| Comment travailler ? | `15-guide-de-reprise.md` §3 (environnement), §4 (boucle, push **sans** `--no-verify`), §5 (principes et gabarits de tests), §6 (tests restants). |
| Fond à ne pas oublier | `14-espaces-et-sites-par-defaut.md` : Espace/Site par défaut, noms dans le `.env` (obligatoires), non déclaré = élément par défaut, aucune structure d'organisation dans le dépôt. |
| Points en suspens | 1.15 (vérification manuelle en navigateur) ; 4.13 (apps « globales » : choix métier du propriétaire, **non bloquant**) ; D20 (éditeur de paramètres générique, étape 6.1) ; D21 (contrat de persistance HTTP, étape 7.6). |

## 1. Tableau de bord

| Phase | Titre | Étapes | Faites | État |
| --- | --- | --- | --- | --- |
| 0 | [Cadrage, état de référence, branche](./phases/PHASE-00-cadrage.md) | 8 | 8 | Terminée |
| 1 | [Interrupteur maître et canal `.env` (`EGEN_CTX_*`)](./phases/PHASE-01-interrupteur-et-env.md) | 16 | 15 | En cours |
| 2 | [Noyau de contexte (modèle, sources, store, URL)](./phases/PHASE-02-noyau-de-contexte.md) | 16 | 13 | En cours |
| 3 | [Moteur de filtrage par Espace et par Site (reconstruit sur FW-05, D35)](./phases/PHASE-03-moteur-de-filtrage.md) | 13 | 0 | À faire |
| 4 | [Déclarations par les apps (internes et externes) et affectations](./phases/PHASE-04-declarations-des-apps.md) | 13 | 0 | En cours |
| 5 | [Reconstruction de l'app « Sites »](./phases/PHASE-05-app-sites.md) | 11 | 0 | À faire |
| 6 | [Espace d'administration](./phases/PHASE-06-administration.md) | 16 | 0 | À faire |
| 7 | [Persistance, import/export, audit](./phases/PHASE-07-persistance-et-audit.md) | 10 | 0 | À faire |
| 8 | [Gabarits et amorçage](./phases/PHASE-08-gabarits-et-amorcage.md) | 7 | 0 | À faire |
| 9 | [Durcissement : accessibilité, i18n, performance, sécurité, hors-ligne](./phases/PHASE-09-durcissement.md) | 11 | 0 | À faire |
| 10 | [Documentation, tests d'architecture, release, migration](./phases/PHASE-10-documentation-et-livraison.md) | 9 | 0 | À faire |
| 11 | [Horizon (hors périmètre immédiat, cadré)](./phases/PHASE-11-horizon.md) | 0 | 0 | À faire |
| **Total** | | **130** | **36** | |

Légende : `[ ]` à faire · `[~]` en cours · `[x]` fait · `[!]` bloqué (voir §5 Questions).

## 2. Base de référence (à remplir à l'étape 0.2)

| Commande | Résultat (vert/rouge) | Tests rouges connus (noms) | Date |
| --- | --- | --- | --- |
| `test` — `@egen-civitas/esm-spaces-sites-app` | vert | aucun | 2026-12-01 |
| `test` — `@egen-civitas/esm-sites-app` | vert (13 tests) | aucun | 2026-12-01 |
| `test` — `@egen-civitas/esm-navigation-app` | vert (51 tests) | aucun | 2026-12-01 |
| `build` — `@egen-civitas/esm-spaces-sites-app` | vert | aucun | 2026-12-01 |
| `typescript` — `@egen-civitas/esm-spaces-sites-app` | vert | aucun | 2026-12-01 |
| framework `esm-extensions` (test) | vert (101 tests) **après build complet** des paquets internes (sans `dist`, les suites échouent à l'import) | aucun | 2026-12-01 |
| framework `esm-tenant` (test) | vert (42 tests) après build complet | aucun | 2026-12-01 |
| framework : chaîne complète `turbo run lint test typescript` | tests et typescript **verts** (98 tâches) ; `lint` **rouge préexistant** dans 8 paquets (`egen`, `esm-angular-utils`, `esm-app-shell`, `esm-embed-*`, `esm-styleguide`, `esm-vue-utils`) sur des fichiers non touchés par le chantier ; le lint n'est pas dans la CI du framework | à traiter hors chantier | 2026-12-01 |
| **Chaîne complète Core** `yarn verify` (checks + `turbo run lint test typescript`, 91 tâches) | **vert** avec `--concurrency=4` ; un test de `@egen-civitas/ui-kit` (AbortError « animation canceled ») échoue parfois en pleine charge, vert seul (2/2) | `@egen-civitas/ui-kit` : instabilité préexistante, non liée au chantier | 2026-12-01 |
| `yarn test:tools` | vert (78/78) | aucun | 2026-12-01 |
| `yarn deps:egen:check` | **rouge préexistant** : 3 plages et 2 entrées `yarn.lock` `@egen-civitas/*` en retard (ex. `esm-embed-host` 0.6.0 → 0.7.0) | à traiter hors chantier (ne pas mélanger) | 2026-12-01 |

## 3. Étapes (cocher au fur et à mesure ; ajouter le commit ou la PR)

Format d'une ligne : `- [ ] **N.M** Titre — _commit/PR :_ — _notes :_`

### Phase 0 — Cadrage, état de référence, branche

- [x] **0.1** Lire le dossier dans l'ordre — _commit/PR :_ a7a866e — _notes :_ dossier rédigé puis relu (liens vérifiés, 0 cassé)
- [x] **0.2** Mesurer l'état de référence (avant de toucher à quoi que ce soit) — _commit/PR :_ — — _notes :_ voir §2 ; chaîne complète 91/91 verte, 78/78 tests d'outils verts
- [x] **0.3** Convention de branches et de publication — _commit/PR :_ — — _notes :_ hooks husky actifs après install : pre-commit = lint-staged + extract-translations ; pre-push = `yarn verify`. Plus aucun `--no-verify` (consigne du 2026-12-01)
- [x] **0.4** Inventaire des usages existants (grep outillé) — _commit/PR :_ — — _notes :_ voir §4.1 et §4.2
- [x] **0.5** Comprendre le modèle à imiter : le système tenant — _commit/PR :_ — — _notes :_ trajet suivi : serve-prod `BRIDGED` / shell `EGEN_TENANT_ENV_TO_WINDOW_KEY` → `window.egenTenant*` → `esm-tenant/src/config/env.ts`
- [x] **0.6** Comprendre la configuration runtime du Core — _commit/PR :_ — — _notes :_ trajet suivi : `EGEN_CONFIG_URLS` (serve-prod) → `configUrls` → shell `run.ts createConfigLoader` → `provide` → `getConfig`. Essai manuel d'affichage non fait (pas de navigateur)
- [x] **0.7** Confirmer les décisions ouvertes et figer — _commit/PR :_ — — _notes :_ D20 et D21 restent ouvertes (étapes 6.1/6.13 et 7.6)
- [x] **0.8** Critères de sortie de la phase 0 — _commit/PR :_ — — _notes :_ phase 0 terminée

### Phase 1 — Interrupteur maître et canal `.env` (`EGEN_CTX_*`)

- [x] **1.1** Déclarer les types `Window` — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ types `Window.egenCtx*` (13 champs) dans `esm-globals/src/types.ts`
- [x] **1.2** Autoriser le préfixe public — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ `PUBLIC_ENV_PREFIXES` += `EGEN_CTX_` ; test `public-env.test.ts` (13 cas dont `EGEN_CTXX_` refusé)
- [x] **1.3** Défauts du framework — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ `.env.defaults` : `EGEN_CTX_MODE=off` ; testé via `resolvePublicEnv` (défaut, `.env` consommateur, `process.env`)
- [x] **1.4** Pont de build du shell — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ table `EGEN_CTX_ENV_TO_WINDOW_KEY` + garde-fou + bootstrap natif + paramètre de gabarit + bloc `index.ejs` ; rendu Web inchangé octet pour octet quand rien n'est défini (snapshot)
- [x] **1.5** Pont de dev (`egen develop`) — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ `develop.ts` : 13 lignes + log d'info du mode ; 2 tests d'intégration (défaut `off`, valeurs transmises)
- [x] **1.6** Tests du pont du shell — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ `env-bridge.test.ts` (6 cas) + `bootstrap.test.ts` (2 cas) ; shell : 191 tests verts
- [x] **1.7** Test de dérive des tables — _commit/PR :_ fw aea1faa (PR #191) — _notes :_ `tools/env-bridge-drift.test.ts` : compare shell ↔ develop ↔ préfixes ↔ types `Window`, pour tenant ET ctx
- [x] **1.8** Publier le framework — _commit/PR :_ fw PR #191 / #193 — _notes :_ changeset `ctx-env-bridge` ; PR #191 fusionnée (3ddd89f) ; release #193 ; versions : esm-globals 2.6.0, rspack-config 3.1.0, esm-app-shell 4.3.0, egen 3.1.0 ; Core aligné (`yarn deps:egen:check` vert, pont présent dans `node_modules`)
- [x] **1.9** Pont de production du Core — _commit/PR :_ Core, voir §8 — _notes :_ `BRIDGED` de `serve-prod.mjs` : 13 entrées ; `tools/env-bridge-drift.test.mjs` (5 tests : liste exacte, chaînes, doublons, types `Window` publiés, pont du shell installé) ; mutation vérifiée (une ligne retirée ⇒ échec). Essai serveur réel non fait (pas de `dist`)
- [x] **1.10** Documenter dans `example.env` — _commit/PR :_ Core, voir §8 — _notes :_ `example.env` : section « SYSTÈME DE CONTEXTE » (13 variables, priorité, note de migration, aucune valeur métier) ; `.env.development` (déploiement de référence) pose `EGEN_CTX_MODE=full` pour conserver le comportement
- [x] **1.11** `kernel/deployment.ts` (le lecteur unique) — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/deployment.ts` + 42 tests : défauts, niveaux par mode, avertissement unique, booléens (`false/0/no/off`), `http` sans URL ⇒ `memory`, nom de paramètre d'URL validé, surcharges, mémoïsation ; lecture à l'appel (pas à l'import)
- [x] **1.12** Protéger le runtime par l'interrupteur — _commit/PR :_ Core, voir §8 — _notes :_ `ContextGate` (outer/inner : éteint ⇒ aucun hook des enfants ne s'exécute) sur `ContextSelectors` et `SpaceMenu` ; la cascade de sites n'est montée qu'au niveau `sites` ; `startupApp` délègue à `kernel/boot.ts` (`startContextSystem`) ; `EGEN_CTX_DEFAULT_SPACE` utilisé si la config ne fixe pas d'espace par défaut (jusqu'en 2.3 le schéma impose encore un défaut : la config gagne)
- [x] **1.13** Publier l'état « éteint » (écrivain unique, version minimale) — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/contribution-context.ts` : type, constante, `DISABLED_CONTEXT`, `contextFromDeployment`, `publishContributionContext` idempotent (copie locale, remplacée par le framework en 3.7)
- [x] **1.14** Test d'acceptation de l'interrupteur (le « test qui prouve ») — _commit/PR :_ Core, voir §8 — _notes :_ `off-mode.acceptance.test.tsx` (15 tests : off sans variable / off explicite / spaces / full) + `deployment-single-reader.architecture.test.ts` ; mutation vérifiée (garde retirée ⇒ 5 échecs)
- [~] **1.15** Vérification manuelle en développement — _commit/PR :_ — — _notes :_ vérification manuelle en navigateur (`yarn start` off/spaces/full) NON faite (pas de navigateur dans cet environnement) ; équivalents automatisés : test d'acceptation (rendu/hooks/réseau), tests framework du pont de dev (`"egenCtxMode":"off"` / `"full"` dans le HTML servi). À refaire à la main par un développeur
- [x] **1.16** Documentation et suivi — _commit/PR :_ Core, voir §8 — _notes :_ README de l'app : section « Activation » ; suivi à jour ; doc 05 §3 alignée sur la lecture des booléens

### Phase 2 — Noyau de contexte (modèle, sources, store, URL)

- [x] **2.1** Fixtures et utilitaires de test neutres — _commit/PR :_ Core, voir §8 — _notes :_ `src/test-utils/context-fixtures.ts` (+ test : aucun terme interdit, arbre cohérent, ids conformes, objets neufs à chaque appel) ; 140 tests de l'app verts
- [x] **2.2** `kernel/model.ts` : types, identifiants, migrations — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/model.ts` + `kernel/issues.ts` + 62 tests (202 au total, build/lint/typecheck verts). **D24** : `normalizeLayer` (forme, sans défauts) + `withDefaults` (après fusion) au lieu d'un seul `normalizeConfig` — nécessaire pour que la fusion distingue « non défini » de « défaut ». `schemaVersion: null` refusé (`INVALID_VERSION`), seule l'absence vaut v1
- [x] **2.3** Refonte de `config-schema.ts` (suppression des valeurs métier) — _commit/PR :_ Core, voir §8 — _notes :_ `config-schema.ts` refondu : défauts vides (`spaces`, `sites.items`, `defaultSpaceId`), nouveaux champs (`schemaVersion`, `nameKey`, `icon`, `order`, `enabled`, `privileges`, `spaces` du site, `administration.spaceId`), descriptions neutres ; `config-schema.test.ts` (9 tests : aucun terme interdit, défauts vides, descriptions, id seul champ sans défaut) ; tests existants passés aux fixtures neutres ; `sitesFromConfig` accepte des éléments partiels ; README mis à jour. 211 tests verts. **Limite connue (D25)** : le framework remplit les défauts des éléments de config, donc une couche `config` ne distingue pas « non défini » de « défaut » pour les booléens (`selectors.*`) et les chaînes vides ; la fusion (2.4) traite `''` comme non défini et remplace un élément ENTIER par id (l'administration écrit des éléments complets)
- [x] **2.4** `kernel/sources.ts` : fusion des couches — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/sources.ts` : `layersFromSources` (ordre imposé preset < config < persisted < admin) + `mergeLayers` (fusion par `id`/`contribution`, remplacement entier de l'élément en gardant sa place, ajout des nouveaux, désactivation par `enabled:false`, scalaires « plus haute définie gagne », `''` = non défini pour `defaultSpaceId`/`administration.spaceId` mais valeur propre pour les routes, `extra` fusionné, origine par élément, aucune mutation ni tableau partagé) ; `origin` ajouté au modèle (`withDefaults` : `config` par défaut) ; 23 tests (234 au total, chaîne verte)
- [x] **2.5** Validation tolérante et tampon de diagnostic — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/validate.ts` (`validateRuntimeConfig` : ids invalides, noms manquants → id, parent introuvable / son propre parent / cycle via `buildSiteTree` réutilisé, espace par défaut inconnu ou désactivé, références d'espaces inconnues → « tous », routes dangereuses refusées — `findDuplicateIds` pour les doublons d'une même couche) + `kernel/diagnostics.ts` (tampon par source, console une seule fois par code+cible, abonnements) + `kernel/issues.ts` ; 54 tests dont 11 entrées absurdes et 300 configurations pseudo-aléatoires (graine fixe), chaîne de 5 000 niveaux ; 288 tests au total. Correctif au passage : `withDefaults` conserve une route vide explicite (`??` au lieu de `||`)
- [x] **2.6** Lien Espace ↔ Site dans le registre — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/registry.ts` : `sitesVisibleInSpace` (appartenance `spaces`, héritage du parent, `*`/vide = tous, parent inconnu n'masque pas l'enfant, cycles tolérés, 5 000 niveaux) et `ancestorsOf` (plus proche → plus lointain, site inclus) ; `SiteNode.spaces` ; sites déclarés par les apps : `spaces` valide conservé, invalide ignoré (avance 4.3) ; `useSiteRegistry` : sélecteurs filtrés par l'Espace actif, registre PUBLIÉ complet, site actif invisible remplacé par le Site par défaut au changement d'Espace ; mode `spaces` : registre non lu (déjà garanti par `ContextGate`). 450 tests
- [x] **2.7** `kernel/active-context.ts` : résolution du contexte actif — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/active-context.ts` : `resolveActive` pure — Espace : URL > courant > mémoire > défaut > premier ; Site : URL > courant > Site par défaut > premier visible, jamais mémorisé ; choix invalides écartés ; **jamais « aucun »** en mode actif (D30) ; niveaux éteints → `null` ; 18 tests (table de priorités, invariant, pureté). Pas encore branchée au store (étape 2.11)
- [x] **2.8** URL et mémoire : entrées et sorties — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/url-sync.ts` (`readSpaceFromUrl` : valeur d'URL = entrée non fiable, id valide seulement ; `urlWithSpace` préserve chemin/paramètres/ancre et retourne `null` si déjà correct = anti-boucle ; `writeSpaceToUrl` en `replaceState` jamais `pushState`, état d'historique conservé ; `subscribeUrl` popstate + routage single-spa ; `EGEN_CTX_URL_SYNC`/`EGEN_CTX_SPACE_PARAM`) + `kernel/remember.ts` (`localStorage`, jamais le site, clé `egen:ctx:space` ou préfixée tenant, stockage qui lève → jamais d'exception, valeur altérée ignorée, `EGEN_CTX_REMEMBER`) ; 26 tests. Pas encore branchés au démarrage (2.11)
- [x] **2.9** Étendre le store existant (sans le casser) — _commit/PR :_ Core, voir §8 — _notes :_ Store `egen-spaces-sites` étendu **sans rien renommer** : `enabled`, `levels`, `version: 1` (état initial éteint), `setContextLevels` (idempotent, aucune référence partagée), `setSpaces` (conserve Espace actif et défaut tant qu'ils existent) ; `boot.ts` publie les niveaux dès le démarrage ; tous les tests existants du store passent (états initiaux adaptés) ; 503 tests
- [x] **2.10** Publier le store neutre complet — _commit/PR :_ Core, voir §8 — _notes :_ `deriveContributionContext` (niveaux, Espace/Site ACTIFS, défauts, ancêtres du site actif mémoïsés sur (registre, site), niveau éteint = neutre, `overrides` conservés) + `startContextPublisher` (suit le store principal, republie seulement si changé — idempotent ; relit l'état dans l'écouteur car les arguments varient selon l'implémentation du store) ; `boot.ts` le démarre ; `withDefaultsFrom` supprimé ; 510 tests
- [x] **2.11** Câblage dans `startupApp()` — _commit/PR :_ Core, voir §8 — _notes :_ `kernel/space-sync.ts` : `applyInitialSpace` (URL > mémoire > défaut ; le choix « courant » du store n'est PAS consulté au démarrage car il ne contient que le défaut posé par l'initialisation et masquerait la mémoire) + `startSpaceSync` (store → URL/mémoire en `replaceState` une seule écriture ; URL → store si l'Espace existe ; anti-boucle ; arrêt propre) ; `boot.ts` : la synchronisation ne démarre QU'APRÈS la résolution initiale (sinon la pose du défaut écrasait `?space=` avant lecture) ; tests de bout en bout (URL, mémoire, défaut, éteint) ; 532 tests. Les sites restent suivis par `useSiteFromUrl` (route `/sites/{id}`) et le Site par défaut par le registre
- [x] **2.12** Sélecteurs : zéro élément, filtrage par espace — _commit/PR :_ voir `git log` (test 2.12) — _notes :_ code en place avec 2.6 et 2.16 ; tests ajoutés dans `context-selectors.test.tsx` : cascade filtrée par l'Espace actif (changement d'Espace), `showSpaces=false` masque le sélecteur mais publie les Espaces, « tous les sites » revient au Site par défaut (jamais `null`) ; `showSites=false` et Espace unique déjà couverts.
- [~] **2.13** Mode `spaces` : ignorer les sites — _commit/PR :_ — — _notes :_ CODE EN PLACE : `ContextGate level="sites"` ⇒ en mode `spaces` le registre n'est jamais lu, `levels.sites:false`. **RESTE : un test explicite avec des sites dans la config** (`15` §2 « 2.13 »)
- [ ] **2.14** Test d'intégration du noyau — _commit/PR :_ — _notes :_
- [ ] **2.15** Documentation et suivi — _commit/PR :_ — _notes :_
- [x] **2.16** Entités par défaut du système (Espace par défaut, Site par défaut ; reprise de 2.3, 2.4, 2.5, 2.7) — _commit/PR :_ Core 7dac60d, 714d67c ; framework PR #204 (release : esm-app-shell 4.4.1, esm-globals 2.8.0, egen 3.3.1) — _notes :_ Entités par défaut (D27-D32) + noms par défaut fournis par le `.env` et démarrage refusé sinon (D33) : `tools/ctx-env.mjs` (17 tests), `DeploymentError`, parité serveur/navigateur ; framework aligné ; tools 102/102 ; chaîne complète 91/91

### Phase 3 — Moteur de filtrage par Espace et par Site (reconstruit sur FW-05, D35)

_Partie A — framework (neutre : aucun mot de la liste interdite)_

- [ ] **3.1** Types et registre des politiques (`registerVisibilityPolicy`, `explainVisibility`, `invalidateVisibility`) — _commit/PR :_ — _notes :_
- [ ] **3.2** Application aux extensions (`getAssignedExtensionsFromSlotData`) — _commit/PR :_ — _notes :_
- [ ] **3.3** Pages et modals passent par le même pipeline — _commit/PR :_ — _notes :_
- [ ] **3.4** Exports publics, mocks (`mock.tsx`, `mock-jest.tsx`), détection de capacité — _commit/PR :_ — _notes :_
- [ ] **3.5** Généricité (`no-business-code`) et performance — _commit/PR :_ — _notes :_
- [ ] **3.6** Publier le framework (par le propriétaire) puis `yarn deps:egen` — _commit/PR :_ — _notes :_

_Partie B — Core_

- [ ] **3.7** Contrat de contexte et `isContributionVisible` dans le noyau du Core — _commit/PR :_ — _notes :_
- [ ] **3.8** Politique du Core `egen-context` (CO-02) : enregistrement, invalidation, désenregistrement — _commit/PR :_ — _notes :_
- [ ] **3.9** La navigation cesse de filtrer (repli si FW-05 absent) — _commit/PR :_ — _notes :_
- [ ] **3.10** Réactivité — _commit/PR :_ — _notes :_
- [ ] **3.11** Fil d'Ariane, inventaire des consommateurs, administration non filtrée (D38) — _commit/PR :_ — _notes :_
- [ ] **3.12** Test d'intégration bout en bout — _commit/PR :_ — _notes :_
- [ ] **3.13** Documentation et suivi — _commit/PR :_ — _notes :_

### Phase 4 — Déclarations par les apps (internes et externes) et affectations

- [ ] **4.1** Inventaire des `meta` de contexte existantes — _commit/PR :_ — _notes :_
- [ ] **4.2** Étendre le test de cohérence des routes — _commit/PR :_ — _notes :_
- [ ] **4.3** Sites déclarés par les apps : champ d'appartenance — _commit/PR :_ — _notes :_
- [ ] **4.4** Modèle des affectations (configuration) — _commit/PR :_ — _notes :_
- [ ] **4.5** Clé de contribution (identité stable) — _commit/PR :_ — _notes :_
- [ ] **4.6** Publier les affectations dans le store neutre — _commit/PR :_ — _notes :_
- [ ] **4.7** La navigation applique les affectations — _commit/PR :_ — _notes :_
- [~] **4.8** Migrer les apps internes (supprimer les valeurs de client) — _commit/PR :_ Core, voir §8 — _notes :_ valeurs d'organisation retirées des `routes.json` (23 occurrences, 4 apps) ; reste : tableau 4.2 du suivi, `check-nav-routes` (4.2) et décision des apps « globales » (4.13)
- [ ] **4.9** Apps externes : traversée sans altération — _commit/PR :_ — _notes :_
- [ ] **4.10** Outillage d'échafaudage — _commit/PR :_ — _notes :_
- [ ] **4.11** Guide pour les équipes d'apps — _commit/PR :_ — _notes :_
- [ ] **4.12** Suivi — _commit/PR :_ — _notes :_
- [ ] **4.13** Apps « globales » : déclarer `*` — _commit/PR :_ — _notes :_

### Phase 5 — Reconstruction de l'app « Sites »

- [ ] **5.1** Inventaire de l'existant — _commit/PR :_ — _notes :_
- [ ] **5.2** Concevoir la cible (décisions) — _commit/PR :_ — _notes :_
- [ ] **5.3** Supprimer les données et les entrées en dur — _commit/PR :_ — _notes :_
- [ ] **5.4** Page « Liste des sites » — _commit/PR :_ — _notes :_
- [ ] **5.5** Page « Site actif » (hôte) — _commit/PR :_ — _notes :_
- [ ] **5.6** Onglet « Applications » du site — _commit/PR :_ — _notes :_
- [ ] **5.7** Slot `site-section-slot` et documentation — _commit/PR :_ — _notes :_
- [ ] **5.8** `home-sections` — _commit/PR :_ — _notes :_
- [ ] **5.9** Traductions et neutralité — _commit/PR :_ — _notes :_
- [ ] **5.10** Tests de l'app — _commit/PR :_ — _notes :_
- [ ] **5.11** Suivi — _commit/PR :_ — _notes :_

### Phase 6 — Espace d'administration

- [ ] **6.1** Inventaire de l'existant réutilisable — _commit/PR :_ — _notes :_
- [ ] **6.2** Squelette : route, entrée de navigation, chargement différé, gating — _commit/PR :_ — _notes :_
- [ ] **6.3** `kernel/commands.ts` : commandes sur les Espaces — _commit/PR :_ — _notes :_
- [ ] **6.4** Commandes sur les Sites — _commit/PR :_ — _notes :_
- [ ] **6.5** Commandes sur les réglages et les affectations — _commit/PR :_ — _notes :_
- [ ] **6.6** Annuler / rétablir — _commit/PR :_ — _notes :_
- [ ] **6.7** Verrou et diagnostic exposés à l'interface — _commit/PR :_ — _notes :_
- [ ] **6.8** Coque de l'administration — _commit/PR :_ — _notes :_
- [ ] **6.9** Écran « État / Diagnostic » — _commit/PR :_ — _notes :_
- [ ] **6.10** Écran « Espaces » — _commit/PR :_ — _notes :_
- [ ] **6.11** Écran « Sites » (arbre) — _commit/PR :_ — _notes :_
- [ ] **6.12** Écran « Contributions » (inventaire + affectations) — _commit/PR :_ — _notes :_
- [ ] **6.13** Écran « Paramètres » — _commit/PR :_ — _notes :_
- [ ] **6.14** Internationalisation — _commit/PR :_ — _notes :_
- [ ] **6.15** Tests d'ensemble — _commit/PR :_ — _notes :_
- [ ] **6.16** Suivi — _commit/PR :_ — _notes :_

### Phase 7 — Persistance, import/export, audit

- [ ] **7.1** Le port de persistance — _commit/PR :_ — _notes :_
- [ ] **7.2** Adaptateur `memory` — _commit/PR :_ — _notes :_
- [ ] **7.3** Adaptateur `local` — _commit/PR :_ — _notes :_
- [ ] **7.4** Lecture de la couche `persisted` au démarrage — _commit/PR :_ — _notes :_
- [ ] **7.5** Chemin d'écriture et statut — _commit/PR :_ — _notes :_
- [ ] **7.6** Contrat et adaptateur `http` — _commit/PR :_ — _notes :_
- [ ] **7.7** Export / import avec prévisualisation du diff — _commit/PR :_ — _notes :_
- [ ] **7.8** Journal d'audit — _commit/PR :_ — _notes :_
- [ ] **7.9** Réinitialisation maîtrisée — _commit/PR :_ — _notes :_
- [ ] **7.10** Suivi — _commit/PR :_ — _notes :_

### Phase 8 — Gabarits et amorçage

- [ ] **8.1** Gabarit intégré `empty` et chargeur — _commit/PR :_ — _notes :_
- [ ] **8.2** Exemples de gabarits dans le dépôt — _commit/PR :_ — _notes :_
- [ ] **8.3** Test de validité des exemples — _commit/PR :_ — _notes :_
- [ ] **8.4** Corriger `egen-config.example.json` — _commit/PR :_ — _notes :_
- [ ] **8.5** Écran d'accueil de l'administration (démarrage assisté) — _commit/PR :_ — _notes :_
- [ ] **8.6** Préserver le comportement du déploiement de référence — _commit/PR :_ — _notes :_
- [ ] **8.7** Documentation et suivi — _commit/PR :_ — _notes :_

### Phase 9 — Durcissement : accessibilité, i18n, performance, sécurité, hors-ligne

- [ ] **9.1** Accessibilité — _commit/PR :_ — _notes :_
- [ ] **9.2** Internationalisation — _commit/PR :_ — _notes :_
- [ ] **9.3** Robustesse (aucun écran cassé) — _commit/PR :_ — _notes :_
- [ ] **9.4** Performance — _commit/PR :_ — _notes :_
- [ ] **9.5** Hors-ligne — _commit/PR :_ — _notes :_
- [x] **9.6** ~~Multi-tenant~~ RETIRÉE (D34) — _commit/PR :_ c9fb04e2 — _notes :_ plus de tenant dans le framework ni dans le Core
- [ ] **9.7** Revue de sécurité — _commit/PR :_ — _notes :_
- [ ] **9.8** Journalisation et télémétrie — _commit/PR :_ — _notes :_
- [ ] **9.9** Cas limites de navigation — _commit/PR :_ — _notes :_
- [ ] **9.10** Responsive — _commit/PR :_ — _notes :_
- [ ] **9.11** Suivi — _commit/PR :_ — _notes :_

### Phase 10 — Documentation, tests d'architecture, release, migration

- [ ] **10.1** Refonte du README de `esm-spaces-sites-app` — _commit/PR :_ — _notes :_
- [ ] **10.2** Guides — _commit/PR :_ — _notes :_
- [ ] **10.3** Schéma des routes — _commit/PR :_ — _notes :_
- [ ] **10.4** Test d'architecture « aucune valeur en dur » — _commit/PR :_ — _notes :_
- [ ] **10.5** Test d'architecture « dépendances » — _commit/PR :_ — _notes :_
- [ ] **10.6** Test E2E léger — _commit/PR :_ — _notes :_
- [ ] **10.7** Migration et compatibilité — _commit/PR :_ — _notes :_
- [ ] **10.8** Check-list de livraison — _commit/PR :_ — _notes :_
- [ ] **10.9** Clôture et retour d'expérience — _commit/PR :_ — _notes :_

### Phase 11 — Horizon (hors périmètre immédiat, cadré)


## 4. Tableaux à compléter pendant les phases

### 4.1 Consommateurs du store `egen-spaces-sites` (étape 0.4)

| App / fichier | Ce qu'il lit | Risque de casse |
| --- | --- | --- |
| `esm-navigation-app/src/hooks/useSpacesSitesState.ts` | Store `egen-spaces-sites` (espace/site actifs) | Élevé : alimente le filtrage de la navigation |
| `esm-navigation-app/src/breadcrumb-context.ts` | Store `egen-spaces-sites` (chaîne de sites du fil d'Ariane) | Moyen |
| `esm-spaces-sites-app/src/store/*` | Propriétaire (seul écrivain) | — |

Autres inventaires (étape 0.4) : `sites-registry-slot` utilisé par `esm-sites-app` (`index.ts`, `routes.json`) et `esm-spaces-sites-app` (`site-registry.ts`, `config-schema.ts`) ; `isNavEntryInWorkspace` utilisé seulement par `esm-navigation-app` (`buildNavItemsFromSlot.ts` + 2 fichiers de test). Les occurrences de `workspaces` dans `packages/ui-kit` (blocs `sidebar-10/15`) sont **sans rapport** (composants copiés).

### 4.2 Contributions et `meta` de contexte existantes (étape 4.1)

| App | Extension | Valeur de `workspaces`/`spaces` | Décision | Migrée |
| --- | --- | --- | --- | --- |
| `esm-informations-app` | 12 entrées de navigation | `["intranet"]` | à traiter (4.8) | non |
| `esm-sites-app` | 5 entrées de navigation | `["intranet"]` | reconstruction (phase 5) | non |
| `esm-annuaire-app` | 3 entrées de navigation | `["intranet"]` | à traiter (4.8) | non |
| `esm-offline-tools-app` | 3 entrées de navigation | `["intranet"]` | à traiter (4.8) | non |

### 4.3 Consommateurs de listes de contributions (étape 3.11)

| App | Liste | Décision (filtrer / non) | Raison |
| --- | --- | --- | --- |

### 4.4 Inventaire de `esm-sites-app` (étape 5.1)

| Fichier | Rôle | Source de données | Décision |
| --- | --- | --- | --- |

### 4.5 Mesures de performance (étape 9.4)

| Mesure | Jeu (2 000 sites / 8 niveaux) | Objectif | Résultat |
| --- | --- | --- | --- |
| Recalcul complet du noyau | | < 50 ms | |
| Changement de site actif | | < 16 ms | |

### 4.6 Revue de sécurité (étape 9.7) — preuves

| Ligne de la check-list | Preuve (test / commit) |
| --- | --- |

## 5. Questions ouvertes (journal des blocages)

Format : `date — étape — question — **proposition de décision** — statut`. Toujours proposer une décision et avancer avec.

| Date | Étape | Question | Décision proposée | Statut |
| --- | --- | --- | --- | --- |

## 6. Décisions

Les décisions de départ D1 à D23 sont dans [`11-decisions-et-risques.md`](./11-decisions-et-risques.md).
Toute décision **modifiée ou ajoutée** en cours de route se note ici : `date — D? — ancien → nouveau — raison`.

| Date | Décision | Changement | Raison |
| --- | --- | --- | --- |
| 2026-12-08 | **D35** à **D42** (nouvelles) | Voir `16-reforme-de-decembre-divergences-et-decisions.md` §3 : phase 3 reconstruite sur FW-05/CO-02 (D35) ; contrat dans le noyau du Core (D36) ; politique active seulement hors mode `off` (D37) ; filtrage universel, administration non filtrée (D38) ; `@egen-civitas/ui-kit` remplace `esm-styleguide` (D39) ; affectation additive « tout le plugin », Plugin Manager écrivain (D40) ; shell et pont `.env` dans le Core, `deps:egen` ignore le workspace (D41) ; axes limités à espace → site (D42) | Réforme du framework (neutralité, système de plugins) et du Core (shell, `egen`, ui-kit) |
| 2026-12-07 | **D34** (nouvelle) | Le tenant n'existe plus (ADR-21 du framework) : chaîne **Espace → Site → Apps** ; `EGEN_CTX_TENANT_SCOPED` / `tenantScoped` supprimés (14 variables `EGEN_CTX_*`) ; clé de mémoire unique `egen:ctx:space` ; **étape 9.6 retirée** ; D17 caduque | Le framework a supprimé `esm-tenant` ; retrait côté Core fait par Samuel (c9fb04e2) |
| 2026-12-02 | **D33** (nouvelle) | Noms de l'Espace et du Site par défaut fournis par le `.env` (`EGEN_CTX_DEFAULT_SPACE_NAME`, `EGEN_CTX_DEFAULT_SITE_NAME`), obligatoires dès que le système est actif ; démarrage REFUSÉ sinon (serveur : `tools/ctx-env.mjs` ; application : `DeploymentError`) ; remplace les noms par clés de traduction | Consigne du propriétaire du produit |
| 2026-12-02 | **D27 à D32** (nouvelles) ; **D4 caduque** ; **D26 remplacée par D32** | Règle d'amorçage `14` : Espace par défaut et Site par défaut fournis par le système ; contribution non déclarée = élément par défaut ; Espace/Site actifs toujours définis ; aucune structure d'organisation dans le dépôt | Consigne du propriétaire du produit : « 100 % configuré, pas de données en dur ; au déploiement seulement l'Espace et le Site par défaut, toutes les apps dedans, tout modifiable à chaud » |
| 2026-12-02 | D26 (nouvelle) | La structure du déploiement de référence (4 Espaces d'origine, `defaultSpaceId`) est portée par `egen-config.json` du Core, chargé par `yarn start` (`--config-file egen-config.json`) ; en production, `EGEN_CONFIG_FILE` | Le Core pilote tout : les variables de déploiement dans ses `.env*`, la structure dans sa configuration runtime ; avance l'étape 8.6 pour corriger la régression de la phase 2.3 |
| 2026-12-01 | D25 (nouvelle) | Fusion : un élément d'une couche haute REMPLACE l'élément de même `id` en entier ; une chaîne vide vaut « non défini » pour les scalaires ; `selectors.*` de la couche `config` sont toujours « définis » (défauts du framework) | Les défauts du schéma sont appliqués par le framework avant que le noyau ne voie la couche ; les gabarits ne devraient donc pas porter `selectors` |
| 2026-12-01 | D24 (nouvelle) | `normalizeConfig` unique (plan 2.2) → `normalizeLayer` (forme, sans défauts) + `withDefaults` (après fusion) | La fusion par couches doit distinguer un champ non défini d'une valeur par défaut |

Décisions **ouvertes** à trancher : **D20** (éditeur générique de paramètres, étape 6.1/6.13) · **D21** (contrat de persistance HTTP, étape 7.6).

## 7. Pièges rencontrés (à alimenter)

| Date | Étape | Piège | Parade |
| --- | --- | --- | --- |
| 2026-12-02 | 2.11 | Démarrer la synchronisation store → URL AVANT la résolution initiale : l'initialisation du store pose l'Espace par défaut, l'écouteur l'écrit dans l'URL et efface `?space=` avant qu'on le lise | `syncStarted ||= (startSpaceSync(...), true)` seulement après `applyInitialSpace` |
| 2026-12-02 | 2.11 | Les écouteurs du store reçoivent des arguments différents selon l'implémentation (mock sans argument, store réel avec état) | Toujours relire `store.getState()` dans l'écouteur |
| 2026-12-02 | 2.4 | Le push est bloqué par une instabilité de `@egen-civitas/ui-kit` (test) ou par des commits distants qui invalident le cache turbo en cours de route | `yarn verify --concurrency=3` en tranches (`timeout 295`) pour remplir le cache, `git pull --rebase`, puis `git push` immédiat |
| 2026-12-02 | 2.16 | Le pont `.env` est dans le framework : ajouter 2 variables exige une release du framework AVANT toute mise en ligne du Core (sinon `window.egenCtxDefault*Name` est vide et l'application refuse de démarrer) | PR framework #204 fusionnée ; le Core n'est poussé qu'après la publication (#208) et `yarn deps:egen` |
| 2026-12-02 | 2.16 | Le motif de contrôle `/[\u0000-\u001f]/` est refusé par ESLint (`no-control-regex`) | Test par code de caractère (`codePointAt`), identique côté serveur |
| 2026-12-02 | 2.16 | `i18next` utilise « . » comme séparateur de clés : l'extracteur écrit `ctx.defaults.x` en JSON IMBRIQUÉ ; `fr.json` à la main doit l'être aussi | Plus de clé pour les noms par défaut (D33) ; pour toute autre clé à points, JSON imbriqué |
| 2026-12-02 | 2.16 | Activer l'Espace par défaut AVANT la lecture de la configuration l'empêche ensuite d'en désigner un autre (le store conserve l'Espace actif existant) | `boot.ts` n'applique la structure qu'après `getConfig` (et en repli si elle échoue) |
| 2026-12-02 | 2.16 | Valider les sites de la configuration seuls rattachait à la racine un site dont le PARENT est déclaré par une app | `externalSiteIds` passé à la validation (le registre connaît les deux sources) |
| 2026-12-02 | 2.16 | Les autres apps lisent `name` dans le store : une clé de traduction non résolue s'affichait « default » | Les mappers publient le **nom affichable** (clé résolue par `useEntityLabel`), la clé reste disponible |
| 2026-12-02 | 1.12 / 2.3 | **Régression constatée en navigateur** : plus de sélecteurs d'Espace/Site et des apps disparues de la navigation. Cause 1 : `EGEN_CTX_MODE` éteint par défaut (voulu) sans que l'environnement du développeur le pose ; cause 2 : `WorkspaceProvider` passait `spaceId ?? ''` et le filtre par Espace masquait donc toute entrée déclarée `workspaces:["intranet"]` (informations, annuaire, sites, outils hors-ligne) dès qu'aucun Espace n'était actif ; cause 3 : le retrait des 4 Espaces par défaut (2.3) sans structure de remplacement dans le Core | (1) `buildNavItemsFromSlot` ne filtre plus quand aucun Espace n'est actif (testé) ; (2) la structure de référence du Core vit dans `egen-config.json`, chargée par `yarn start` (`--config-file`) ; (3) `EGEN_CTX_MODE=full` déjà dans `.env.development` ; (4) à retenir pour la phase 3 : « pas d'Espace actif = rien n'est filtré » est une règle de `isContributionVisible` |
| 2026-12-02 | 1.15 | Serveur de développement complet impossible dans l'environnement de l'assistant (4 Go de RAM : processus tué) ; `pkill -f "egen develop"` tue aussi le shell appelant | Vérification en navigateur à faire par un développeur ; ne jamais `pkill -f` avec un motif présent dans sa propre ligne de commande |
| 2026-12-01 | 2.4 | Après un `git pull`, un `node_modules` périmé fait échouer des apps voisines (ex. `esm-login-app#typescript` : nouveau lien de workspace dans `yarn.lock`) — faux rouge au pre-push | `yarn install` après tout pull qui touche `yarn.lock` |
| 2026-12-01 | 2.4 | Le hook pre-push lance `yarn verify` à concurrence par défaut : un test lourd d'une autre app (`esm-ui-kit-app` « chaque entrée se rend », 30 s) peut dépasser son délai sous charge ; vert seul | Lancer d'abord `yarn verify --concurrency=4` détaché (`setsid nohup`) pour remplir le cache turbo, puis pousser |
| 2026-12-01 | 2.4 | Commit distant `26ec8d8` (embed) : test à 4 arguments sur `publish` alors que le type de l'hôte publié (0.9.0) n'en a que 3 → `typescript` rouge pour tout le monde | Correctif minimal du test (`as any`, comme la ligne voisine), commit séparé `8f28a66`, hors chantier |
| 2026-12-01 | 1.14 | Le mock officiel du framework exporte `defineConfigSchema` comme fonction simple (pas un espion) : `expect(...).not.toHaveBeenCalled()` lève « is not a spy » | `defineConfigSchema: vi.fn()` ajouté à `createFrameworkMock()` (test-utils) |
| 2026-12-01 | 1.14 | Règles ESLint testing-library/jest-dom : `render()` doit être déstructuré (pas `const menu = render()`), préférer `.not.toBeInTheDocument()` à `toBeNull()` | Respecter ces règles dès l'écriture ; le lint est dans `yarn verify` |
| 2026-12-01 | 1.12 | `yarn lint` lancé dans le dossier d'une app : « command not found: eslint » | Toujours passer par `yarn turbo run lint --filter=…` depuis la racine |
| 2026-12-01 | 1.12 | Un composant d'extension qui appelle `useConfig`/`useSpacesFromConfig` AVANT une garde `return null` s'exécuterait même éteint (et `useConfig` sans schéma défini échoue) | Pattern outer/inner : `ContextGate` autour d'un composant interne qui porte les hooks |
| 2026-12-01 | 1.4 | Le gabarit `index.ejs` est un template **lodash** (html-webpack-plugin), pas EJS : `-%>` provoque un `SyntaxError` ; une nouvelle balise `<% } %>` sur sa propre ligne ajoute un `\n` et casse le snapshot du rendu Web | Chaîner `<% } %><% if (...) { %>` sur la même ligne : rendu inchangé quand rien n'est défini |
| 2026-12-01 | 1.2 | `resolvePublicEnv` ne lit les `.env` que depuis une racine de monorepo (`package.json` avec `workspaces`) : un test avec un dossier temporaire simple ne voyait pas le `.env` | Créer un `package.json` `{workspaces}` dans le dossier de test |
| 2026-12-01 | 1.6 | `prettier --write` sur un glob (`tools/*.test.ts`) a reformaté un fichier non touché (`publish-contract.test.ts`) | Formater fichier par fichier, relire `git diff --stat` avant de committer |
| 2026-12-01 | 1.8 | Framework : sans build complet des paquets internes, les tests et typecheck échouent à l'import (`dist` manquants) — faux rouge | `yarn turbo run build` complet avant de mesurer |
| 2026-12-01 | 0.2 | `yarn` absent du PATH du bac à sable ; le yarn embarqué (`.yarn/releases`) plante (WASM `libzip`) | `npm i @yarnpkg/cli-dist@4.10.3` dans `/tmp`, wrapper `yarn` : l'installation passe, `yarn.lock` inchangé |
| 2026-12-01 | 0.2 | `yarn verify` lancé en arrière-plan sans `setsid` : processus tué (SIGHUP, code 129) pris à tort pour un échec de `ui-kit#typescript` | Lancer en `setsid nohup`, relire le journal ; relancer la tâche seule pour trancher |
| 2026-12-01 | 0.2 | Test `ui-kit` instable en forte parallélité (AbortError d'animation) | `--concurrency=4` ; ne pas l'attribuer au chantier |

## 8. Commits et publications

| Étape(s) | Dépôt | Commit / PR | Version publiée (le cas échéant) |
| --- | --- | --- | --- |
| 0.1 à 0.8 | Core | 632f7f1 | — |
| 1.1 à 1.8 | Framework | aea1faa → PR #191 (3ddd89f) ; release PR #193 | esm-globals 2.6.0, rspack-config 3.1.0, esm-app-shell 4.3.0, egen 3.1.0 |
| 1.9 à 1.16 | Core | 08f7d31 | — |
| 2.1 à 2.5 | Core | 0d71a4b, cad859b, 87bc944, 32ce32c, 9e203d9… | — |
| 2.16 | Core | c186e65, 4949d78, 7dac60d, 714d67c | framework : esm-app-shell 4.4.1, esm-globals 2.8.0, egen 3.3.1 |
| 2.6 | Core | (voir `git log`) | — |

## 9. Historique du dossier

| Date | Modification |
| --- | --- |
| 2026-12-01 | Création du dossier de conception et du plan (phases 0 à 11), aucune étape exécutée. |
| 2026-12-02 | Ajout de `14-espaces-et-sites-par-defaut.md` ; correction de 00 à 12 et des phases 2, 3, 4, 5, 6, 8, 10 ; nouvelles étapes 2.16 et 4.13 ; 4.8 avancée. |
| 2026-12-07 | Amendement D34 : retrait du tenant (chaîne Espace → Site), étape 9.6 retirée ; documents 00, 02, 09, 11, 13 et phases 2, 7, 9, 11 mis à jour ; les mentions restantes (phases 0 et 1, 03, 10) décrivent la construction historique et ne font plus foi. |
| 2026-12-08 | Réforme étudiée : nouveau document `16` (divergences R1 à R10, décisions D35 à D42, risques R15 à R20, plan révisé) ; phase 3 **réécrite** (FW-05 / CO-02) ; documents 00, 03, 04, 11, 15 et phases 4, 6, 7, 9 amendés. |
