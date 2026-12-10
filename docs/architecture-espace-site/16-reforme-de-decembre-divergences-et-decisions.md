# 16 — Réforme de décembre 2026 : divergences, décisions D35 à D42, plan révisé

> Écrit le **8 décembre 2026**, après relecture complète des deux dépôts depuis le guide de reprise (2 décembre). Ce document
> dit **ce qui a changé autour de nous**, **ce que cela invalide** dans le dossier, **ce qui a été décidé** et **comment la suite
> s'enchaîne**. Il prime sur tout passage contraire des autres documents ; chacun a été amendé en conséquence (§6).
> Le fond du système (Espace/Site par défaut, modes `off` / `spaces` / `full`, store neutre) **ne change pas** : voir §4.

## 1. Ce qui a changé (faits vérifiés dans les dépôts)

| # | Réforme | Preuve | Effet sur notre système |
| --- | --- | --- | --- |
| R1 | **Plus de tenant** : une instance EGEN = une organisation ; chaîne **instance → espace → site** | ADR-21 (framework `59b3f83`, `cfaa0d4`) ; Core `c9fb04e2` | Déjà traité : **D34**. |
| R2 | **Le framework est neutre** : test `no-business-code` interdit dans son code les mots *plugin, espace, site, catalogue, éditeur, élève, étudiant, patient, concept, lieu, location, tenant* ; fonctionnement en **cliquet** (la baseline ne monte jamais) | `scripts/check-no-business-code.mjs` ; ADR-01, ADR-03 | **Invalide la partie A de l'ancienne phase 3** (types `spaces`/`sites` et `isContributionVisible` dans `esm-extensions`). |
| R3 | **Pipeline de politiques de visibilité** : `registerVisibilityPolicy` (FW-05) côté framework, **une** politique du Core (CO-02) qui lit le store `egen-contribution-context` ; CO-03 = « terminer les phases 3 et 4 **sur le mécanisme générique** » | Document d'architecture du système de plugins, §XI.5 et §XI.6 ; ADR-01, ADR-03 | Remplace le filtrage local de la navigation ; **nouvelle conception de la phase 3**. FW-05 n'est **pas encore dans le code** du framework. |
| R4 | **Système de plugins** : le Plugin Manager est l'autorité d'activation (globale à l'instance, restreinte par espace et par site) et l'écrivain faisant autorité des affectations | ADR-04 amendé, errata ADR-21 | Contrat de persistance (doc 13) : l'écrivain autorisé sera le Plugin Manager ; affectation « tout le plugin » à prévoir (D40). |
| R5 | **Shell et CLI `egen` vivent dans le Core** (`packages/shell/esm-app-shell`, `packages/tooling/egen`), plus dans le framework ni sur npm | framework `186ac9e`, `35322c0` ; Core `42b388fb`, `6d41bab0` | Le pont `.env` (`EGEN_CTX_*`), le build du shell et `serve-prod` sont **dans le même dépôt** : plus de « publication framework » pour eux (D41). |
| R6 | **`esm-styleguide` retiré** : l'UI appartient au Core, fusionnée dans **`@egen-civitas/ui-kit`** ; framework **8.0.0** (`esm-extensions` 2.7.1, `esm-react-utils` 3.2.0) ; Core `^8.0.0` | framework `ec863f4` ; Core `af1e82ad` | Les phases 5, 6, 7, 9 qui citent « les modales du styleguide » doivent lire **`@egen-civitas/ui-kit`** (D39). |
| R7 | **Cibles de build natives** (`web`, `android`, `ios`) : artefact autonome, CSP stricte, URL d'API absolue en `https`, pas de contournement d'authentification | `docs/cibles-de-build.md` du framework ; suite e2e du shell | La persistance `http` doit passer par le client central (`esm-api`) ; `local` reste valable ; les noms `EGEN_CTX_*` ne doivent pas évoquer un secret (règle G1, déjà tenue). |
| R8 | **`esm-runtime-config`** : configuration d'exécution du framework (clés publiées, priorités `core-code > core-runtime > env-bridge > défaut`) ; le Core la remplira par `framework.config.ts` (CO-11) | `packages/framework/esm-runtime-config` | **Aucune clé espace/site** ne doit entrer dans `FrameworkConfig` (R2). Nos 14 variables `EGEN_CTX_*` restent la propriété du Core. |
| R9 | **FW-06** : `NavEntryMeta`, `TOPBAR_NAV_SLOT`, `nav-behavior`… quittent le framework (dépréciation deux mineures / six mois) ; alias `workspaces` → `spaces` | document d'architecture, §XI.5 | Ne **pas** étendre `NavEntryMeta` du framework : le contrat de contexte vit dans le Core (D36). |
| R10 | **Outillage** : `deps:egen` ignore les paquets du workspace ; le hook pre-push rejoue `yarn verify` ; `ui-kit` a un `setup` jest-dom | Core `6bf0cd88`, `17ae00d1` | Mise à jour du guide de reprise (§3 et §4). |

## 2. Ce que cela invalide dans nos plans

1. **Phase 3, partie A (framework)** — types de contexte, `isContributionVisible`, getter/hook et mocks **dans `esm-extensions`** : interdit
   par R2 (mots *espace/site* dans le code du framework) et contraire à ADR-01 (« le framework ne peut pas connaître les axes de
   périmètre du Core »). **Remplacée** par FW-05 : un pipeline **neutre** ; l'espace et le site n'y apparaissent jamais.
2. **Phase 3, partie B (Core)** — « remplacer la copie locale du type par l'import du framework » (3.7) et « la navigation appelle
   `isContributionVisible` du framework avec repli local » (3.8) : sans objet. Le contrat reste **dans le noyau du Core** et la
   navigation **cesse de filtrer** (le pipeline filtre pour tout le monde).
3. **Phase 4** — « appliquée par `isContributionVisible` (framework) » : lire « par la politique du Core ». Les affectations
   restent appliquées par la même fonction pure, dans le Core.
4. **Phases 5, 6, 7, 9** — « modales et composants du styleguide du framework » : lire `@egen-civitas/ui-kit`.
5. **Guide de reprise** — versions publiées citées (`esm-app-shell` 4.4.1, `egen` 3.3.1), cycle « publier le framework puis
   `deps:egen` » pour le shell, étape 3 « framework puis Core » : à réécrire (§6).
6. **Document 03 (état des lieux)** — le code décrit a été déplacé ou supprimé : à actualiser.

## 3. Décisions

| # | Décision | Pourquoi |
| --- | --- | --- |
| **D35** | La **phase 3 est reconstruite sur FW-05 / CO-02**. Framework (partie A) : un pipeline `registerVisibilityPolicy` **générique**, appliqué aux extensions, pages et modals, **sans** aucun mot de la liste interdite. Core (partie B) : **une** politique `egen-context` qui lit le store neutre. | Seule voie compatible avec R2, ADR-01 et CO-02/CO-03. |
| **D36** | Le **contrat de contexte** (types `ContributionContext`/`ContributionContextMeta`, constante `egen-contribution-context`, fonction pure `isContributionVisible`) **reste dans le noyau du Core** (`esm-spaces-sites-app/src/kernel`). Les apps déclarent leurs contextes dans la `meta` de leurs extensions (données simples) ; un export de **types seuls** permet de les typer. Aucun couplage d'exécution entre apps. | Le framework n'a pas à connaître ces champs ; FW-06 retire déjà `NavEntryMeta` du framework. |
| **D37** | La politique du Core n'est enregistrée **que si le système est actif** (mode ≠ `off`) ; elle est **désenregistrée** quand le mode repasse à `off`. Un changement du store (Espace/Site actif, affectations) appelle `invalidateVisibility()`. | Règle « éteint = rien » ; réactivité sans polling. |
| **D38** | **Filtrage universel** : tout consommateur de contributions *assignées* (navigation, accueil, lanceur, accès rapide, panneau latéral…) est filtré automatiquement par le pipeline. L'**administration** (phases 5 et 6) a besoin de lister des contributions **sans filtre** pour les affecter : l'étape 3.11 spécifie et fournit cet accès (lecture des contributions enregistrées, ou exemption explicite de la politique pour un slot d'administration — choisie par test, côté framework **sans** mot métier). | Le filtre ne doit pas rendre invisible ce qu'il faut précisément pouvoir affecter. |
| **D39** | **UI** : `@egen-civitas/ui-kit` remplace `esm-styleguide` dans toutes les phases (modales de confirmation, tables, arbres, onglets, formulaires, notifications, primitives de sections et chrome-mask). | R6. |
| **D40** | **Persistance et affectations** : le contrat HTTP (doc 13) est **inchangé** ; l'écrivain faisant autorité sera, à terme, le Plugin Manager. Le modèle d'affectations (étape 4.4) est étendu **de façon additive** : une affectation peut viser une clé d'extension **ou** un identifiant de plugin (`plugin: <id>`) ; sans Plugin Manager, seule la clé d'extension est utilisée. | CO-03, R4. Additif : aucun test existant ne casse. |
| **D41** | **Cycle de travail** : le pont `.env`, le build du shell et `serve-prod` se modifient **dans le Core, en un seul commit** ; « publier le framework » ne concerne plus que FW-05 (et ses suites). `yarn deps:egen` est relancé à chaque publication du framework et **ignore** les paquets du workspace. | R5, R10. |
| **D42** | **Axes** : le modèle reste **espace → site** (R5 du plugin : « axes déclarés par configuration » = horizon). Aucun axe supplémentaire n'est implémenté ; la phase 11 le cadre. | Rester sur l'objectif ; ne pas sur-concevoir. |

## 4. Ce qui ne change pas (invariants)

Tout `14-espaces-et-sites-par-defaut.md` ; les modes `off` / `spaces` / `full` et le démarrage refusé sans noms par défaut ;
le store neutre `egen-contribution-context` (forme `ContributionContext`, `defaults`, `overrides`) ; les **14** variables
`EGEN_CTX_*` ; l'URL (`?space=`) et la mémoire (`egen:ctx:space`) ; la règle « aucune structure d'organisation dans le dépôt » ;
l'algorithme de visibilité de `04` §4 (appartenance par défaut) — seule sa **localisation** et son **point d'appel** changent.

## 5. Risques nouveaux

| # | Risque | Parade |
| --- | --- | --- |
| RN1 | FW-05 absent du framework publié : la phase 3 dépend d'une **publication** | Livrer FW-05 dans le framework (neutre, additif), puis publication par le propriétaire ; en attendant, la navigation garde son filtre local (repli testé). |
| RN2 | Le test `no-business-code` échoue si un mot interdit entre dans le framework (JSDoc, noms, chaînes) | Test de généricité dédié (3.5) ; exemples uniquement neutres (`"id-a"`, `"politique"`). |
| RN3 | Ordre des politiques : la politique d'activation des plugins (futur) et la nôtre partagent le pipeline | Champ `order` ; la nôtre a un ordre fixe documenté ; évaluation ET logique, échec fermé. |
| RN4 | Performance : le pipeline s'exécute à chaque calcul de slot | Cible du framework : < 16 ms par slot (200 extensions, 5 politiques) ; test de charge en 3.5. |
| RN5 | Administration aveugle (D38) | Étape 3.11 avant la phase 5. |
| RN6 | Les mocks du framework (`mock.tsx`, `mock-jest.tsx`) ne connaissent pas FW-05 : tests d'apps cassés | Ajouter les deux mocks dans la même PR (3.4). |

## 6. Documents amendés par cette réforme

`00` (bandeau, index), `03` (mise à jour de l'état des lieux), `04` (bandeau D35/D36), `11` (D35 à D42), `phases/PHASE-03`
(**réécrite**), `PHASE-04` (point d'application), `PHASE-06`, `PHASE-07`, `PHASE-09` (UI), `15` (état, cycle, reprise),
`SUIVI-ESPACE-SITE` (tableau de bord, phase 3, décisions, historique), et le présent `16`.

## 7. Plan révisé (ordre impératif)

1. **Phase 2** : 2.13 (mode `spaces`), 2.14 (intégration du noyau), 2.15 (README) — Core seul.
2. **Phase 3 A (framework)** : 3.1 → 3.5, puis 3.6 publication **par le propriétaire**, puis `yarn deps:egen` dans le Core.
3. **Phase 3 B (Core)** : 3.7 → 3.13.
4. Phases 4 à 11 inchangées dans leur objet ; elles lisent les amendements du §6.
