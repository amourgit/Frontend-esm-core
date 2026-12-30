# EGEN — Agent : phases et étapes du développement frontend, avec suivi

| | |
|---|---|
| **Statut** | Plan de référence **et** fichier de suivi (les cases sont cochées au fur et à mesure) |
| **Créé le** | 25 novembre 2026 |
| **Périmètre** | **Frontend uniquement** : le framework (`Frontend-esm-framework`) et deux apps du Core (`Frontend-esm-core`). Le backend d'agents, le Runtime Providers et la Capability Gateway sont **hors périmètre** : le frontend les rencontre par des **contrats d'interface** et un **simulateur** (§4). |
| **Document d'architecture** | `integration-ai-interaction-agent.md` (même dossier) : il dit **pourquoi** et **comment le système se comporte**. Le présent document dit **quoi construire, dans quel ordre, et comment vérifier**. |

---

## Comment lire ce document

**Cases à cocher.**

| Case | Sens |
|---|---|
| `[x]` | Fait **et validé** (la preuve est indiquée). |
| `[~]` | En cours. |
| `[ ]` | À faire. |

**Format de chaque étape.** Chaque étape contient trois parties, toujours dans cet ordre :

| Partie | Contenu |
|---|---|
| **À faire** | Le travail **technique exact** : paquets, fichiers, interfaces, comportements. |
| **Résultat attendu** | Ce qui est **observable** quand l'étape est terminée. |
| **Vérification** | La **commande** ou le **test** qui le prouve. Une étape sans vérification n'est pas cochée. |

**Règle de cochage.** Une case n'est cochée qu'après avoir exécuté sa vérification. Pour une phase : toutes ses cases sont cochées, ses tests passent, `main` est à jour et validé (voir §1).

---

## 1. Règles de travail

1. **La documentation d'abord.** Avant de coder une phase, ses contrats (types, schémas, messages) sont écrits ici ou dans le document d'architecture. Rien ne sort de la documentation.
2. **Les phases se suivent dans l'ordre** (F0, puis F1, etc.), sauf les parallélismes indiqués au §3.
3. **Une base saine d'abord.** Aucun code de la nouvelle architecture n'est écrit avant que la phase F0 soit **entièrement cochée et validée**. [DÉCISION]
4. **Pousser sur `main` à la fin de chaque étape vérifiée**, dans le dépôt concerné. `main` reste toujours à jour **et** validé. Pas de branches inutiles.
5. **Toute vérification non faite est notée** dans la section « Vérifications non faites » du §13, jamais oubliée.
6. **Toute incohérence ou ambiguïté** constatée est consignée au §14 et corrigée dans la documentation (une seule vérité).
7. **Tests de bout en bout** : chaque phase qui touche l'écran ajoute ses scénarios au dossier `e2e/` du Core et ils doivent passer avant de cocher la phase.
8. **Jamais de couleur codée en dur** dans une nouvelle interface : uniquement les jetons du thème. Tout texte passe par l'i18n.

---

## 2. Avancement

| Phase | Objet | Dépôts | Statut |
|---|---|---|---|
| **F0** | Base saine : retrait radical de l'ancienne implémentation | Framework, Core | `[x]` **validée** (CI verte ; hors dépôt : F0.16, F0.17) |
| **F1** | Contrats et squelettes | Framework | `[x]` — **terminée** : F1.1 à F1.8 ; les sept paquets `esm-agent-*` sont publiés en `0.1.0` ; **prochaine tâche : F2.1** (voir §20) |
| **F2** | Canal de communication | Framework | `[x]` — **terminée** : F2.1 à F2.8 ; publiée |
| **F3** | Interaction Runtime : le moteur | Framework | `[ ]` — **F3.1 à F3.5 faites** ; prochaine tâche : **F3.6** (voir §20) |
| **F4** | Overlay visible : curseur, halos, bulles | Framework | `[ ]` |
| **F5** | État des runs et kit d'interface | Framework | `[ ]` |
| **F6** | App `esm-agent-app` : panneau, indicateur, réglages | Core | `[ ]` |
| **F7** | Apps en iframe | Framework, Core | `[ ]` |
| **F8** | Guidage et relecture dans le navigateur | Framework | `[ ]` |
| **F9** | App `esm-tutorials-app` : bibliothèque de tutoriels | Core | `[ ]` |
| **F10** | Durcissement et mise en production | Tous | `[ ]` |

## 3. Dépendances entre phases

```
F0 ─► F1 ─► F2 ─┬─► F5 ─► F6 ─┬─► F8 ─► F9 ─► F10
              │            │
              └─► F3 ─► F4 ─┘
                    └──────────► F7 (aussi : SDK embed publié)
```

- **F2 et F3** peuvent avancer en parallèle après F1 (le moteur d'interaction n'a besoin que des **types** de F1, pas du canal).
- **F4** dépend de F3. **F5** dépend de F2.
- **F6** a besoin de F2, F3, F4 et F5.
- **F7** a besoin de F3 et du SDK embed publié.
- **F8** a besoin de F4 et F6. **F9** a besoin de F8.

---

## 4. Frontière avec le backend : ce que le frontend suppose

Le frontend ne dépend **d'aucun** composant backend pour être développé et testé. Il dépend de **contrats**, que le **simulateur** (`esm-agent-testing`, F1) remplace :

| Contrat | Défini dans | Ce que le frontend attend |
|---|---|---|
| Protocole de messages `egen-agent.v1` | Annexe A du document d'architecture, implémenté en F1 | Enveloppes, types de messages, codes d'erreur |
| Ordres d'exécution **signés** (`tool.call` avec signature JWS) | F2 | Claims `aud`, `sub`, `iat`, `exp`, `jti`, `runId`, `actionId` |
| Ouverture du canal | F2 | Par cookie de session **ou** par ticket court à usage unique (mobile) |
| Clés publiques de vérification (JWKS) | F2, F6 | URL ou jeu de clés publiques fourni par la configuration |
| Flux d'événements `run.event` avec `seq` croissant | F5 | Reprise par `run.sync` |
| Catalogue de capacités (descripteurs) | F2, F3 | Publié par le navigateur (`tools.sync`), filtré par droits |

Tout écart constaté entre un contrat et le backend réel est consigné au §14.

---

## 5. Phase F0 — Base saine : retrait radical de l'ancienne implémentation

**Objectif.** [DÉCISION] Supprimer **totalement** l'ancienne implémentation, jugée trop rigide et mal adaptée, afin de coder la nouvelle architecture sur une **base saine**. La recherche du jeton « ai » ne doit plus renvoyer aucun résultat dans le code.

**Critère de validation.** La commande du §F0.13 ne renvoie **rien** dans le framework, et rien dans le Core hors les exceptions documentées. Le build, le typage et les tests passent dans les deux dépôts, avec les **dernières versions publiées** du framework.

### Étapes

- [x] **F0.1 — Sauvegarde**
  - **Fait.** Tag annoté `pre-retrait-assistance-2026-11-25` dans les deux dépôts : l'état précédent reste récupérable (`git checkout pre-retrait-assistance-2026-11-25`).
  - **Preuve.** Tag publié sur le framework ; tag du Core publié avec ce suivi.

- [x] **F0.2 — Framework : paquets supprimés**
  - **Fait.** Les **sept paquets** de l'ancienne couche (configuration, canal, contexte, événements, extensions, outils, façade) et le document de migration associé sont supprimés. Aucun dossier `esm-ai-*` ne subsiste.
  - **Preuve.** `ls packages/framework | grep -c esm-ai` renvoie `0` ; aucune dépendance `esm-ai-*` dans un `package.json`.

- [x] **F0.3 — Framework : styleguide**
  - **Fait.** Le dossier `assistant/` est supprimé (orbe, robot 3D, scène Spline, saisie de prompt, fond d'érosion récursive, modale « verre d'eau », modes, sons). Jetons CSS `--ui-ai-*` supprimés. Dépendances `three`, `@types/three`, `@react-three/fiber`, `@splinetool/react-spline`, `@splinetool/runtime` retirées.
  - **Preuve.** Build et tests du styleguide verts ; aucune référence restante.

- [x] **F0.4 — Framework : façade**
  - **Fait.** `esm-framework` ne dépend plus de la façade de l'ancienne couche et ne la ré-exporte plus.
  - **Preuve.** `npm view @egen-civitas/esm-framework dependencies` ne contient aucun paquet de l'ancienne couche.

- [x] **F0.5 — Framework : SDK embed**
  - **Fait.** La capacité d'outils pilotés par un agent est retirée de `esm-embed-protocol`, `esm-embed-host`, `esm-embed-client` et `esm-embed-testing` (code, tests, README). Le catalogue passe à **11 capacités**.
  - **Preuve.** Tests : protocole 50, hôte 37, client 22, testing 30, tous verts.

- [x] **F0.6 — Framework : shell et outillage**
  - **Fait.** Pont des variables d'environnement de l'ancienne couche vers `window` supprimé (configuration du shell, gabarit `index.ejs`, bootstrap natif) ; conteneur dédié retiré ; test du garde-fou des ponts réécrit sur `EGEN_TENANT_*` ; snapshot de bootstrap mis à jour (seul le bloc retiré disparaît) ; préfixe de variable publique retiré de `rspack-config` ; commentaires de l'outil `egen` et script `verify-pack-install` nettoyés.
  - **Preuve.** Tests du shell verts ; diff du snapshot limité au bloc retiré.

- [x] **F0.7 — Régression détectée et corrigée : sons d'interface**
  - **Fait.** `playXboxSound` (synthèse audio d'interface, **sans lien avec l'IA**) se trouvait dans l'ancien dossier `assistant/` et était utilisé par les apps Annuaire, Informations et Sites. Il est **restitué** dans `esm-styleguide/src/ui-sound/`, avec un test.
  - **Preuve.** Test `xbox-audio.test.ts` (3 tests) vert ; apps concernées compilent.

- [x] **F0.8 — Framework : release publiée**
  - **Fait.** Changesets rédigés ; PR de release fusionnées (#158, #159, puis les suivantes). Publiés sur npm : `esm-framework` 6.0.0 puis 6.1.0, `esm-styleguide` 7.0.0 puis 7.1.0, `esm-app-shell` 4.0.0 puis 4.0.1, `rspack-config` 3.0.0, `esm-embed-*` 0.4.0 puis 0.5.0 (d'autres chantiers ont publié des versions plus récentes depuis).
  - **Preuve.** `npm view @egen-civitas/<paquet> version`.

- [x] **F0.9 — Framework : vérification**
  - **Fait.** Build complet, tests et typage de tout le framework.
  - **Preuve.** Build 36/36 ; tests et typage 63/63 ; lint : aucune erreur ajoutée (11 erreurs préexistantes, dans des fichiers non touchés).

- [x] **F0.10 — Core : suppression et usages**
  - **Fait.**
    - L'ancienne **app d'assistant** est supprimée.
    - `esm-login-app` : retrait de l'ancien mécanisme d'actions déclarées et de la dépendance.
    - `esm-annuaire-app` : retrait de la bannière décorative « AI Review Analysis ».
    - `esm-home-app` : retrait de la section « assistant » de la vitrine de composants, des tests et de **8 clés de traduction**.
    - `esm-notifications-app` : retrait du conteneur dédié à l'ancienne app.
    - `esm-embed-app` : retrait du câblage des outils d'agent (conversion, services, fournisseurs, tests).
    - Outils (`tools/embed-apps.mjs`, `tools/external-apps.mjs`, `tools/sync-external-apps.mjs`), `.env.development`, `.github/dependabot.yml`, script e2e, changesets et **documentation** : références retirées ou reformulées.
  - **Preuve.** Voir §F0.13.

- [x] **F0.11 — Core : dépendances à jour (`yarn deps:egen`)**
  - **Fait.** `yarn deps:egen` aligne toutes les plages `@egen-civitas/*` sur les **dernières versions publiées** ; `yarn install` régénère le lockfile.
  - **Preuve.** « Toutes les plages @egen-civitas/* sont à jour » ; `grep -c 'esm-ai' yarn.lock` renvoie `0`.

- [x] **F0.12 — Cohérence du SDK embed dans le Core**
  - **Fait.** Le test de comptage des capacités de `esm-embed-app` passe de 12 à 11 ; documentation 17 et 18 alignée.
  - **Preuve.** Tests de `esm-embed-app` : 39/39.

- [x] **F0.13 — Contrôle final « plus rien »**
  - **Commande** (à exécuter à la racine de chaque dépôt) :

```bash
git grep -nIE '(^|[^A-Za-z0-9])(ai|AI|Ai)([^a-z]|$)|[a-z0-9]AI([A-Z]|[^A-Za-z]|$)|[a-z0-9]Ai[A-Z]' -- . \
  ':!yarn.lock' ':!.yarn' ':!**/CHANGELOG.md' ':!docs/integration-ai' ':!*.png' ':!*.jpg' ':!*.ico'
```

  - **Ce que le motif reconnaît.** Le jeton **isolé** (`ai`, `AI`, `esm-ai-x`, `AI_X`) et ses formes **camelCase** (`useAIx`, `getAIx`, `AiChat`). Il **ne** reconnaît **pas** les mots ordinaires qui contiennent « ai » (`main`, `email`, `failed`…).
  - **Résultat.** **Framework : 0 occurrence.** **Core : 1 occurrence**, le texte commercial du pied de page (§F0.17).
  - **Contrôles complémentaires, tous à zéro.** Chemins de fichiers ; dossiers `esm-ai-*` ; dépendances dans les `package.json` ; occurrences dans `yarn.lock` ; identifiants exportés par les anciens paquets et importés par le code actif ; références à l'assistant, au robot, à Spline, à Three.js dans le code.
  - **Exceptions documentées** (exclues de la commande) : historiques de versions (`CHANGELOG.md`, générés), `yarn.lock` (reflète les paquets publiés), dossier `docs/integration-ai/` (documentation de la nouvelle architecture).

- [x] **F0.14 — Core : vérification**
  - **Fait.** Typage de toutes les apps, tests de toutes les apps, build des apps touchées.
  - **Preuve.** Typage des **28** apps : 28/28 ; tests des **28** apps : 28/28 ; build (bundling) des 6 apps touchées (login, annuaire, accueil, embed, notifications, informations) : 6/6, avec les dernières versions publiées du framework (`esm-framework` 6.x, `esm-styleguide` 7.x, `esm-embed-*` 0.5).

- [x] **F0.15 — Tests de bout en bout**
  - **Fait.** Les tests de bout en bout du Core exigent Docker et des navigateurs Playwright, non disponibles dans l'environnement de travail : ils sont exécutés par la **CI** du Core (`e2e.yml`).
  - **Preuve.** CI du Core sur le commit `98f0ac72` : **E2E Tests : succès**, **Egen CI (Build & verify, Publication) : succès**, CodeQL : succès, Check documentation : succès.

- [ ] **F0.16 — Action hors dépôt : dépréciation sur npm** *(non bloquante)*
  - **À faire par un propriétaire npm.** Les anciens paquets restent publiés sous leurs anciennes versions (npm interdit de retirer une version publiée). Aucun dépôt ne les utilise plus. Recommandé : `npm deprecate '@egen-civitas/esm-ai-*' "Remplacé par la nouvelle architecture esm-agent-*"`.

- [ ] **F0.17 — Décision : texte commercial du pied de page** *(à trancher par le propriétaire)*
  - **Constat.** `esm-footer-app/translations/en.json` contient la phrase d'accroche de l'entreprise (« Digital and AI solutions… »). Ce n'est pas du code. Elle est la **seule** occurrence restante du Core. Elle est conservée tant que le propriétaire ne décide pas de la reformuler.

**Sortie de phase F0.** Toutes les étapes bloquantes sont cochées et validées. Les deux dernières (F0.16, F0.17) sont des décisions ou actions **hors dépôt** et ne bloquent pas F1.


---

## 6. Nommage normatif de la nouvelle architecture

[DÉCISION] La recherche du mot **« ai »** dans le code ne doit plus rien renvoyer. Pour que cela reste vrai **après** la construction de la nouvelle architecture, celle-ci utilise le vocabulaire **« agent »**. Un test de nommage (étape F1.5) l'impose.

| Élément | Nom normatif |
|---|---|
| Protocole du canal | `egen-agent.v1` |
| Capacité de négociation du suivi des runs | `agent-runs.v1` |
| Paquet du protocole et des types | `@egen-civitas/esm-agent-protocol` |
| Paquet du canal WebSocket | `@egen-civitas/esm-agent-channel` |
| Paquet du moteur d'interaction | `@egen-civitas/esm-agent-interaction` |
| Paquet de l'overlay (curseur, halos, bulles) | `@egen-civitas/esm-agent-overlay` |
| Paquet de l'état des runs | `@egen-civitas/esm-agent-runs` |
| Paquet du guidage et de la relecture | `@egen-civitas/esm-agent-guide` |
| Paquet de test (simulateur de canal, fixtures) | `@egen-civitas/esm-agent-testing` |
| Kit d'interface | `esm-styleguide/src/agent/` |
| App de réglages et de suivi (Core) | `@egen/esm-agent-app` |
| App bibliothèque de tutoriels (Core) | `@egen/esm-tutorials-app` |
| Capacité du SDK embed | `agent-tools` |
| Attributs de balisage | `data-agent-id`, `data-agent-risk`, `data-agent-sensitive`, `data-agent-forbidden`, `data-agent-busy` |
| Droits | `agent.runs.audit`, `agent.tutorials.create`, `agent.tutorials.publish` |
| Jetons de thème | `--egen-agent-*` |

> Le document d'architecture (`integration-ai-interaction-agent.md`) est mis à jour avec ces noms : les identifiants qu'il cite pour **l'ancienne** implémentation sont marqués `[ARCHIVE]`.

---

## 7. Phase F1 — Contrats et squelettes

**Objectif.** Poser le socle sur lequel tout le reste s'appuie : les **types**, les **messages**, les **codes d'erreur**, les **validateurs**, le **simulateur**, et les **squelettes de paquets**. Aucune logique d'interface.

**Pré-requis.** F0 entièrement cochée.

- [x] **F1.1 — Paquet `esm-agent-protocol` : types**
  - **À faire.** Créer `packages/framework/esm-agent-protocol/`. Y écrire les types de l'annexe A du document d'architecture : `ExecutionMode`, `PresentationStyle`, `Plane`, `RiskClass`, `RunState`, `StepState`, `Run`, `Step`, `Action`, `Target`, `Observation`, `ActionResult`, `JournalEvent`, `CapabilityDescriptor`, `Script`, `ScriptParameter`, `Tutorial`. Ajouter l'enveloppe `Envelope<T> = { v, id, type, ts, replyTo?, payload }`.
  - **Résultat attendu.** Le paquet compile et exporte ces types, sans aucune dépendance d'exécution.
  - **Vérification.** `yarn turbo run build typescript --filter=@egen-civitas/esm-agent-protocol` réussit.
  - **Fait (2026-11-30).** Paquet créé dans `Frontend-esm-framework`, commit `5d59c1d` sur `main`. Fichiers : `src/types.ts` (types de l'annexe A **recopiés tels quels**, plus `TutorialFormat` que `Tutorial` utilise), `src/envelope.ts` (`Envelope<T>`), `src/index.ts` (ré-exports), `src/types.test-d.ts` (tests de types), `README.md`, `package.json` (version `0.0.0`, **aucune dépendance d'exécution**), `tsconfig*.json`, `vitest.config.ts`. Choix de forme : voir I3.
  - **Preuve.** `yarn turbo run build typescript test --filter=@egen-civitas/esm-agent-protocol` : 3 tâches réussies, **20 tests de types** verts, aucune erreur de type. **Contrôle négatif** : en retirant volontairement `'free'` de `ExecutionMode`, le test échoue (puis rétabli). ESLint et Prettier sans erreur. Contrôle de nommage (§F0.13) : **0** occurrence dans le nouveau paquet.

- [x] **F1.2 — Catalogue des messages et codes d'erreur**
  - **À faire.** Définir chaque type de message du canal : `session.hello`, `context.update`, `tools.sync`, `tools.delta`, `tool.call`, `tool.result`, `tool.cancel`, `run.event`, `run.snapshot`, `run.control`, `run.observation`, `run.sync`, `conversation.message`, `conversation.delta`, `conversation.end`, `conversation.error`, `speech.request`, `speech.audio`, `ping`, `pong` (**complétés par la décision I6 : `session.welcome`, `conversation.audio`, `conversation.audio_chunk`, soit 23 messages**), avec le **payload typé** de chacun. Exporter les **codes d'erreur** de l'annexe E comme constante `ERROR_CODES` et type union `ErrorCode`.
  - **Résultat attendu.** Chaque message a un type précis ; chaque code d'erreur a une définition (origine, sens, réessai possible).
  - **Vérification.** Un test vérifie que `ERROR_CODES` contient exactement les codes de l'annexe E (aucun oublié, aucun en trop).
  - **Fait (2026-11-30).** Framework, commit `c5a7c4e` sur `main`. `src/messages.ts` : **20 messages**, un payload typé chacun, classés par sens (`ClientMessagePayloads` : 11 ; `ServerMessagePayloads` : 9), avec `MessageType`, `TypedEnvelope<K>`, `ClientMessage`, `ServerMessage`, `AgentMessage`. `RunControlPayload` a **un membre par commande** (`approve`/`deny` exigent `approvalId`). `src/error-codes.ts` : `ERROR_CODES` (**34 codes**, avec origine, sens, texte de nouvel essai et `retryable` : `no`/`yes`/`conditional`) et `ErrorCode`. `Envelope.ts` passe en `number` (voir I3). Formes reprises de l'archive : voir I7. Messages cités ailleurs mais absents de la liste : voir I6.
  - **Preuve.** `yarn turbo run build typescript test --filter=@egen-civitas/esm-agent-protocol` : 3 tâches réussies, **73 tests** verts (35 de types, 38 sur les codes). La table de l'annexe E est **copiée telle quelle** dans `src/__fixtures__/annexe-e-codes.md` ; le test la compare ligne à ligne (code, origine, sens, nouvel essai). **Contrôles négatifs** : code retiré, code ajouté, origine modifiée → le test échoue, dans les trois cas. Un premier essai de `RunControlPayload` (plusieurs commandes dans un même membre) a été **rejeté par les tests de types** puis corrigé. ESLint, Prettier, nommage (0) : sans erreur. Le paquet publié ne contient ni tests ni fixtures (`npm pack --dry-run`).

- [x] **F1.3 — Validateurs d'exécution**
  - **À faire.** Écrire des fonctions pures, sans dépendance : `validateEnvelope`, `validateToolCall`, `validateRunEvent`, `validateRunControl`, `validateCapabilityDescriptor` (**complétés par les décisions I10 et I14 : `validateScript`, `validateTarget`, `validateObservation` et le contrat des ordres signés `signed-call`**). Elles renvoient `null` si la valeur est valide, sinon une **phrase d'erreur précise** (même convention que `esm-embed-protocol`). Refuser : champs inconnus critiques, tailles hors bornes, types incorrects.
  - **Résultat attendu.** Aucune donnée mal formée ne franchit le validateur.
  - **Vérification.** Tests unitaires avec cas valides et invalides pour chaque validateur ; couverture des branches d'erreur.
  - **Fait (2026-11-30).** Framework, commit `fcd71a9` sur `main`. `src/validators.ts` : les 5 validateurs, plus les **constantes exportées** `DEFAULT_VALIDATION_LIMITS`, `MAX_DEPTH`, `MAX_NODES`, `FORBIDDEN_KEYS` et les listes d'énumération. Règles : types, longueurs, tailles et nombres hors bornes refusés ; valeur inconnue d'une énumération fermée refusée ; clés `__proto__`/`constructor`/`prototype` refusées à toute profondeur ; champs supplémentaires inoffensifs tolérés (F2.2 : l'ajout futur d'un champ ne casse aucun client). `validateRunEvent` exige que l'événement soit **cohérent** avec son message (`runId`, `seq`). `run.control` : une règle par commande. Choix de forme : voir I8 et I9.
  - **Preuve.** `yarn turbo run build typescript test --filter=@egen-civitas/esm-agent-protocol` : 3 tâches réussies, **245 tests** verts (170 pour les validateurs + une vérification de types qui aligne les listes d'énumération sur les unions). **Couverture de `validators.ts` : 100 %** (instructions, branches, fonctions, lignes). **Contrôles négatifs** : clés interdites ignorées, `approve` sans `approvalId` accepté, commande inconnue acceptée, cohérence `seq` ignorée → **chaque cassure fait échouer au moins un test**. Aucune valeur ne fait lever un validateur (test de robustesse sur 18 entrées hostiles). ESLint, Prettier, nommage (0) : sans erreur. Aucune dépendance d'exécution.

- [x] **F1.4 — Fixtures de contrat**
  - **À faire.** Copier les exemples de l'annexe C (extrait de journal) et D (script) du document d'architecture dans `__fixtures__/`, plus un plan du run et un descripteur de capacité par plan. Ajouter des tests qui valident chaque fixture avec les validateurs.
  - **Résultat attendu.** Le document d'architecture et le code ne peuvent plus diverger sans qu'un test échoue.
  - **Vérification.** `yarn workspace @egen-civitas/esm-agent-protocol test` vert.
  - **Fait (2026-11-30).** Framework, commit `eafae8c` sur `main`. Dans `src/__fixtures__/` : annexes **B** (2 descripteurs), **C** (journal, 15 événements), **D** (script) et **E** (codes) **extraites du document par un script** (`scripts/sync-fixtures.mjs`, rien n'est retapé), plus `plan-run-s4.ts` (plan du run, 6 étapes, typé `Step[]`). `src/fixtures.test.ts` passe chaque fixture aux validateurs et les **recoupe entre elles** : événements de l'annexe C dans un `run.event` valide ; plan contre `plan.created` et `step.started` ; plan et script contre les intentions de l'annexe D ; plan et journal contre les observations ; actions annoncées contre les descripteurs (plan et classe de risque) ; codes d'erreur contre `ERROR_CODES` ; chaque action du script comme `tool.call` valide ; `{{paramètres}}` contre les paramètres déclarés. Le mode `--check` du script **détecte** qu'une annexe a changé sans que les fixtures suivent. Écarts trouvés : voir I10 et I11.
  - **Preuve.** `yarn turbo run build typescript test --filter=@egen-civitas/esm-agent-protocol` : 3 tâches réussies, **288 tests** verts. **Contrôles négatifs** (chacun fait échouer la commande) : `seq` à 0 dans l'annexe C ; code d'erreur inconnu ; mode de s4 changé dans le plan ; placeholder vers un paramètre inexistant ; plan du descripteur Provider passé à `interface` ; **erreur de type seule** dans le plan (tests verts, code de sortie 1 : « Unhandled Source Error ») ; document modifié → `--check` sort en erreur et nomme les deux annexes B. Deux défauts découverts par ces contrôles et corrigés : `prettier --write` **reformatait les fixtures** (elles sont désormais dans `.prettierignore`), et le plan n'était pas relu par le compilateur (ajout de `fixtures.test-d.ts`). ESLint, Prettier, nommage (0) : sans erreur. Ni fixtures, ni tests, ni script dans le paquet publié (`npm pack --dry-run`).

- [x] **F1.5 — Test de nommage**
  - **À faire.** Ajouter un test (dans `esm-agent-testing` ou à la racine) qui parcourt les fichiers suivis par git et **échoue** si le jeton « ai » réapparaît, hors liste d'exceptions documentée (changelogs, lockfile, `docs/integration-ai/`, texte commercial). Écrire l'expression régulière **sans écrire le jeton en clair** (la construire par morceaux) pour que le test ne se détecte pas lui-même.
  - **Résultat attendu.** Toute réintroduction de l'ancien vocabulaire fait échouer la CI.
  - **Vérification.** Le test passe sur le dépôt ; il échoue si on ajoute volontairement le jeton dans un fichier de test temporaire.
  - **Fait (2026-11-30).** **À la racine de chaque dépôt**, dans le motif déjà en place (`scripts/` côté framework, `tools/` côté Core) : `check-naming.mjs` (le contrôle, avec code de sortie 1) et `check-naming.test.mjs` (`node:test`). Framework : commit `4e0db91`, branché sur la CI (étape « Contrôle de nommage ») et sur `yarn verify:naming`. Core : commit `8bec8ae8`, branché sur `yarn verify` (donc sur la CI « Egen CI ») et sur `yarn verify:naming`. Le jeton n'est **écrit nulle part en clair** : il est assemblé par morceaux, de même que les chemins et textes d'exception qui le contiennent. Le contrôle couvre les fichiers suivis **et** les nouveaux fichiers non ignorés. **Exceptions** (chacune avec sa raison, dans `EXCEPTIONS`) : verrou et journaux de versions ; dossier de documentation (à la racine seulement) ; traductions des langues autres que `en` et `fr` ; **Core seulement** : la ligne exacte du pied de page (I1) et le code amont `packages/ui-kit/src/registry/`. Les exceptions de I5 sont donc **appliquées** ; elles restent **à confirmer** par le propriétaire.
  - **Preuve.** Framework : `node --test scripts/*.test.mjs` 15/15 ; Core : 11/11. **Contrôles négatifs réels** : le jeton ajouté dans un fichier de test temporaire (non suivi) fait sortir le contrôle en code 1 en nommant le fichier et la ligne, et il repasse après retrait ; une **autre ligne** du fichier du pied de page est refusée (l'exception est étroite) ; le jeton hors du registre du ui-kit est refusé. Le contrôle s'est d'abord **détecté lui-même** (deux commentaires contenaient le jeton) : reformulés. CI du Core sur `8bec8ae8` : « Egen CI », CodeQL, E2E et documentation **verts**.

- [x] **F1.6 — Squelettes des autres paquets**
  - **À faire.** Créer `esm-agent-channel`, `esm-agent-interaction`, `esm-agent-overlay`, `esm-agent-runs`, `esm-agent-guide`, `esm-agent-testing` en copiant les conventions d'un paquet existant (`package.json`, `tsconfig.json`, `tsconfig.build.json`, build `swc`, tests `vitest`, `eslint`, `README.md`). Chaque README décrit **responsabilité, ce qu'il ne fait pas, API publique prévue**.
  - **Résultat attendu.** `yarn build` et `yarn typescript` passent sur toute l'arborescence, paquets vides compris.
  - **Vérification.** `yarn turbo run build typescript` vert.
  - **Fait (2026-12-01).** Framework, commit `107393a` sur `main`. Six paquets dans `packages/framework/` : `esm-agent-channel`, `-interaction`, `-overlay`, `-runs`, `-guide`, `-testing`. Conventions copiées de `esm-agent-protocol` : `package.json`, `tsconfig.json`, `tsconfig.build.json`, build `swc`, tests `vitest` (sans fichier de test : `--passWithNoTests`), ESLint, `src/index.ts` minimal (`export {};`) et `README.md`. Chaque README dit **responsabilité, ce que le paquet ne fait pas, API publique prévue** (avec l'étape de phase qui la construit) ; tout est tiré du tableau des composants (§ « Chaque composant a une responsabilité ») et des étapes F1.7, F2, F3, F4, F5 et F8, sans rien inventer. **Les six paquets sont `"private": true`** : voir I13.
  - **Preuve.** Suite **complète** du framework rejouée sur l'état exact poussé (après rebase sur le distant) : `yarn install --immutable` ; **build 43/43**, **tests 41/41**, **typage 36/36** ; nommage 0 ; `node --test scripts/*.test.mjs` vert ; `publint`, `attw` et `pack-install` à zéro erreur ; lint : 35/42, soit **les 7 échecs préexistants de I12 et aucun autre** (les 6 nouveaux paquets sont verts). `yarn.lock` : 90 lignes ajoutées (les 6 espaces de travail), **0 retirée**.

- [x] **F1.7 — Simulateur de canal `esm-agent-testing`**
  - **À faire.** Un faux serveur WebSocket (Node, bibliothèque `ws`) pilotable par script : envoyer des `tool.call` signés, des `run.event`, simuler coupure, latence, doublons, messages trop gros. Fournir aussi un **faux navigateur** (fabrique d'un `window`/DOM minimal) et des **faux connecteurs**.
  - **Résultat attendu.** Tout le frontend peut être testé sans backend.
  - **Vérification.** Un test de démonstration envoie un `tool.call` et reçoit un `tool.result` à travers le simulateur.
  - **Fait (2026-12-01).** Framework, commit `87b7a3f` sur `main`, dans `packages/framework/esm-agent-testing/`. **Simulateur** (`simulator.ts`) : faux serveur WebSocket (`ws`) sur `127.0.0.1`, port libre ; `sendToolCall` émet des ordres **signés** (JWS ES256 compact ; claims `aud`, `sub`, `iat`, `exp` à 120 s, `jti` = `callId`, `runId`, `actionId` ; clés éphémères, `signing.ts`, par `node:crypto` seul) ; `sendRunEvent`, `sendToolCancel`, `send`, `sendRaw` ; pannes : `dropConnection` (coupure brutale), `closeConnection`, latence (`latencyMs`, `setLatency`), doublons (`sendDuplicate`), message trop gros (`sendOversized`, `maxClientMessageBytes`) ; réception validée par `validateEnvelope` (`received`, `invalid` avec la phrase d'erreur) ; `pong` automatique ; `waitFor`, `waitForConnection`, `waitForDisconnect` ; **`play`** = le « faux planificateur scripté » de l'architecture. **Faux navigateur** (`fake-browser.ts`) : `window` et DOM réels par `happy-dom`. **Faux connecteurs** (`fake-connectors.ts`) : plan Provider, descripteur validé à l'inscription, `ActionResult` normalisés, `retryable` tiré de l'annexe E. Dépendances : `ws`, `happy-dom` (déjà dans le lockfile) et `esm-agent-protocol` (résolu en **local**, pas vers le stub npm). **Non fait volontairement** : le refus d'un ticket de connexion déjà utilisé (c'est la vérification de **F2.3**, qui étendra le simulateur) et la réponse du serveur à `session.hello` (message non défini : I6).
  - **Preuve.** Suite **complète** du framework sur l'état poussé : `install --immutable` ; build 43/43, tests 41/41 (dont **85** pour ce paquet), typage 36/36 ; nommage 0 ; `publint`, `attw`, `pack-install` à zéro erreur ; lint 35/42 = **les 7 échecs de I12, aucun autre**. Test de démonstration vert : `session.hello`, `tool.call` signé reçu, validé par `validateToolCall`, **signature vérifiée** par un code indépendant du signataire, `tool.result` renvoyé et reçu. Couverture du paquet : **98,9 % des lignes**. Stabilité : 3 exécutions consécutives identiques. **7 contrôles négatifs** (mauvais `aud`, `jti` ≠ `callId`, borne de taille non transmise, coupure propre au lieu de brutale, signature DER au lieu de r‖s, latence ignorée, `pong` ignoré) : chacun fait échouer au moins un test. Deux défauts de **mes tests** corrigés en route (code 1006 côté serveur lors d'un message trop gros ; aide de test qui lève sur du JSON invalide). Le paquet reste `"private": true` (I13).

- [x] **F1.8 — Changeset et publication de départ**
  - **À faire.** **Retirer `"private": true` des six paquets squelettes (I13)**, puis ajouter un changeset (`minor`) pour les nouveaux paquets en `0.1.0`. Les paquets restent en `0.x` tant que les contrats ne sont pas stabilisés.
  - **Résultat attendu.** La PR de release crée les paquets, et la publication npm réussit.
  - **Vérification.** `npm view @egen-civitas/esm-agent-protocol version` renvoie `0.1.0`.
  - **État (2026-12-02), historique : côté dépôt FAIT, publication en attente du propriétaire.** Framework, commit `7b19390` sur `main` : `"private": true` retiré des six paquets ; changeset `minor` `.changeset/agent-f1-contrats-et-squelettes.md` pour les **sept** paquets `esm-agent-*`. **Aperçu simulé** (`changeset version`, puis tout rétabli) : les sept passent en `0.1.0`, la dépendance de `esm-agent-testing` sur `esm-agent-protocol` devient `^0.1.0`, les changelogs sont générés. **La PR de release #196** (« chore: release packages ») est ouverte, fusionnable, et contient les sept `package.json` `esm-agent-*` en `0.1.0` **avec** les montées de version du propriétaire (`sdk`, `esm-embed-*`) : la publier publie donc aussi ces paquets-là. **Je ne l'ai pas fusionnée** : sa fusion déclenche la publication, irréversible.
  - **Preuve (avant le push).** Suite complète sur l'état poussé : build 43/43, tests 41/41, typage 36/36, nommage 0 ; lint 35/42 = les 7 échecs de I12 ; **`publint`, `attw` et `pack-install` à zéro erreur, avec les sept paquets examinés** (`OK` pour chacun dans `pack-install`). Après le push : workflow `Release` vert, **aucune publication** (`esm-agent-protocol` toujours en `0.0.0`, les six autres en 404).
  - **Publication vérifiée (2026-12-02).** Le propriétaire a fusionné la PR de release. `npm view` renvoie **`0.1.0`** pour les **sept** paquets : `esm-agent-protocol`, `-channel`, `-interaction`, `-overlay`, `-runs`, `-guide`, `-testing`. La vérification de F1.8 est vraie ; la case est cochée.

**Sortie de phase F1.** Contrats gelés en `0.1.x`, simulateur disponible, CI verte, test de nommage actif.

**Sortie de phase F1 : ATTEINTE (2026-12-02).** Paquets publiés en `0.1.0`, simulateur disponible, CI verte, test de nommage actif dans les deux dépôts. Les décisions de sécurité et de format prises ensuite (I6, I10, I14) font évoluer les contrats : elles sont poussées avec un changeset `minor` (`esm-agent-protocol` et `esm-agent-testing` passeront en `0.2.0` à la fusion de la prochaine PR de release).

---

## 8. Phase F2 — Canal de communication

**Objectif.** Un client WebSocket **fiable**, **sécurisé** et **modulaire** entre le navigateur et le backend, reconstruit proprement.

**Pré-requis.** F1.

- [x] **F2.1 — Connexion et machine à états**
  - **À faire.** Dans `esm-agent-channel`, une classe `AgentChannel` avec les états `idle` → `connecting` → `open` → `closing` → `closed`. Reconnexion automatique avec **recul exponentiel et jitter** (délai initial, plafond, nombre max configurables). Battement `ping`/`pong`. Taille maximale de message configurable (rejet au-delà).
  - **Résultat attendu.** Après une coupure, le canal se rétablit seul ; aucun message trop gros n'est accepté.
  - **Vérification.** Tests avec **horloge simulée** : coupure, rétablissement, plafond de tentatives, message oversize.
  - **Fait (2026-12-02).** Framework, commit `d44916f` sur `main`, dans `packages/framework/esm-agent-channel/src/agent-channel.ts`. `AgentChannel` : états `idle`, `connecting`, `open`, `closing`, `closed` ; `open()`, `close()`, `send()`, abonnements `onStateChange`, `onMessage`, `onError` ; reconnexion avec recul exponentiel et jitter ; battement `ping`/`pong` ; taille maximale en octets ; constructeur `WebSocket`, hasard et adresse (chaîne ou fonction, pour les tickets de F2.3) **injectables**. Décisions de conception : I15. Un changeset `minor` est en attente (`esm-agent-channel` passera en `0.2.0` à la fusion de la prochaine PR de release).
  - **Preuve.** Suite **complète** du framework sur l'état poussé : `install --immutable` ; build 43/43, tests 41/41 (dont **99** pour le canal : 84 avec faux socket et **horloge simulée**, 15 avec de **vrais sockets** contre le simulateur), typage 36/36 ; nommage 0 ; `publint`, `attw`, `pack-install` à zéro erreur ; lint 35/42 = **les 7 échecs de I12, aucun autre**. Couverture du canal : **99 % des branches, 100 % des lignes**. Stabilité : 5 exécutions identiques. **10 contrôles négatifs** (plafond de tentatives ignoré, recul constant, compteur remis à zéro à l'ouverture, reconnexion après 1008, taille approximée en caractères, message trop gros accepté, battement sans effet, anciens sockets non ignorés, envoi non validé, abonné défaillant fatal) : chacun fait échouer au moins un test. Défauts trouvés **en relisant mon propre code** et corrigés avant les tests : taille sous-estimée pour les textes courts accentués ; un second événement `close` du même socket programmait une seconde reconnexion ; cinq gardes inatteignables supprimées plutôt que laissées comme du code mort.

- [x] **F2.2 — Poignée de main et négociation**
  - **À faire.** À l'ouverture, envoyer `session.hello` : `clientId`, `protocol`, `locale`, `capabilities` (dont `agent-runs.v1`), `resumeSessionId`. Le serveur répond par **`session.welcome`** (`sessionId`, `protocol`, `capabilities` **retenues**, `heartbeatMs?` ; décision I6) ; le client n'utilise **que** celles-ci, et le `sessionId` annoncé est le `sub` de tous les ordres signés de la session. Un serveur ancien qui ignore une capacité continue de fonctionner.
  - **Résultat attendu.** L'ajout futur d'un message ne casse aucun client existant.
  - **Vérification.** Tests : serveur qui accepte tout, accepte partiellement, refuse tout.
  - **Fait (2026-12-02).** Framework, commit `2d5ebb4` sur `main`. **Protocole** : `validateSessionHello`, `validateSessionWelcome`, `PROTOCOL_VERSION`, `MIN_HEARTBEAT_MS`, `MAX_HEARTBEAT_MS` (client et serveur valident la même forme). **Canal** : option `session` de `AgentChannel` ; `session.hello` à **chaque** ouverture avec la dernière session à reprendre ; **prêt** (`ready`, `open()` tenu) seulement après `session.welcome` ; `send` refuse avant (`NOT_READY`) et tout message applicatif reçu avant est écarté ; intersection des capacités ; délai de réponse ; protocole incompatible sans reconnexion ; session effacée à chaque coupure ; battement annoncé par le serveur adopté, plancher d'une seconde ; API `ready`, `currentSession`, `hasCapability`, `onSession`. **Simulateur** : option `protocol`. Règles consignées dans l'architecture (§12.5, « Poignée de main et session ») et décisions de conception : I16. Un changeset `minor` couvre les trois paquets (en attente de la prochaine PR de release).
  - **Preuve.** Suite **complète** du framework sur l'état poussé : `install --immutable` ; build 43/43, tests 41/41 (canal **160**, protocole **529**, simulateur **105**), typage 36/36, **lint 42/42 (code 0)** ; nommage 0 ; `publint`, `attw`, `pack-install` à zéro erreur. Couverture : canal **100 %** des lignes et des branches, validateurs de session **100 %**. Stabilité : 3 exécutions identiques, **code de sortie 0 vérifié**. Les trois cas exigés sont testés en horloge simulée **et** avec de vrais sockets : serveur qui accepte tout, partiellement, refuse tout. **12 contrôles négatifs**, chaque mutation étant **vérifiée comme appliquée** : intersection supprimée, `send` non gardé, message avant le welcome remis, protocole incompatible accepté, reprise supprimée, session non effacée à la coupure, battement annoncé ignoré, plancher d'une seconde retiré, second welcome accepté, welcome invalide accepté, absence de réponse sans effet, battement avant le welcome : chacune fait échouer au moins un test. Raccord F2.2 → F2.4 testé : un ordre signé reçu après la négociation a pour `sub` le `sessionId` annoncé, et toute la chaîne de vérification du protocole passe.

- [x] **F2.3 — Authentification de l'ouverture**
  - **À faire.** Deux modes configurables : **cookie de session** (web) et **ticket court à usage unique** (natif, sans cookie) obtenu par une requête authentifiée avant d'ouvrir le WebSocket. Aucune valeur secrète n'est écrite dans les journaux ni dans l'adresse affichée.
  - **Résultat attendu.** Le canal s'ouvre sur web **et** sur mobile natif.
  - **Vérification.** Tests des deux modes ; test qu'un ticket déjà utilisé est refusé par le simulateur.
  - **Note (F1.7).** Le simulateur ne gère pas encore les tickets : **F2.3 doit l'étendre** (émission d'un ticket à usage unique, refus du rejeu, refus d'un ticket absent) dans `esm-agent-testing`, avant d'écrire ce test.
  - **Fait (2026-12-14).** Framework, commit `ea7f0a7` sur `main`. Option `auth` d'`AgentChannel` : `cookie` (par défaut) ou `ticket` (`getTicket`, appelée avant **chaque** connexion, délai borné, interrompue par `close()`). Ticket présenté en **sous-protocole** ; contrat dans le protocole (`CHANNEL_SUBPROTOCOL`, `TICKET_SUBPROTOCOL_PREFIX`, `isValidChannelTicket`) ; erreur `AUTH_FAILED` sans reprendre la cause. Simulateur : `auth`, `issueTicket()`, refus `missing`/`unknown`/`expired`/`replayed` (1008). Décision : I17.
  - **Preuve.** Deux modes testés, ticket rejoué refusé, aucune fuite (adresse, états, erreurs, messages) ; 5 contrôles négatifs détectés.

- [x] **F2.4 — Vérification des ordres signés**
  - **À faire.** Vérifier la signature JWS de chaque `tool.call` avec la bibliothèque `jose`, puis appliquer le **contrat de `esm-agent-protocol`** (module `signed-call`, décision I14) dans cet ordre : (1) message valide (`validateToolCall`) ; (2) en-tête : algorithme de la liste blanche **`ES256`** (jamais `none`, jamais `HS*`) et `typ` dédié `egen-agent-call+jwt` (`validateToolCallJwsHeader`) ; (3) signature vérifiée avec la clé issue du JWKS public ; (4) claims conformes (`validateToolCallClaims`) : **`aud`** = `egen-agent:frontend`, **`sub`** = le `sessionId` de `session.welcome`, **`iat`/`exp`** (`checkClaimsTimeWindow` : 120 s au plus, dérive d'horloge de 30 s tolérée), **`jti`** (unique : mémoire bornée des identifiants vus), **`tool`**, **`arguments`**, `timeoutMs`, **`runId`**, **`actionId`** ; (5) le message en clair est **identique** aux claims (`matchSignedPayload`), sinon refus ; (6) **le frontend exécute `toolCallFromClaims`, jamais les champs en clair**. Trois modes : `off`, `warn`, `enforce`. Un ordre invalide n'atteint **jamais** un outil.
  - **Résultat attendu.** Un ordre forgé, **altéré**, expiré, rejoué ou destiné à un autre frontend est refusé avec `UNSIGNED_CALL`.
  - **Vérification.** Tests (le simulateur sait déjà produire chaque cas) : signature valide, mauvaise clé, `aud` faux, `sub` faux, expiré, trop ancien, daté du futur, `jti` rejoué, **`arguments` ou `tool` modifiés après signature**, **contenu signé différent du contenu en clair**, en-tête `typ` ou `alg` incorrects, claim `actionId` absent en `enforce`.
  - **Fait (2026-12-14).** Framework, commit `9d34077`. `tool-call-verifier.ts` (`createToolCallVerifier`, `jose` épinglé en 6.2.19 dans le verrou) ; modes `off`, `warn`, `enforce` ; anti-rejeu borné. Décision : I18.
  - **Preuve.** Tous les cas listés sont testés (dont l'en-tête, la copie simultanée et le champ ajouté en clair) ; 7 mutations détectées (l'une après ajout d'un test).

- [x] **F2.5 — Modules et répartiteur d'outils**
  - **À faire.** API `defineChannelModule({ name, attach(channel) })` pour étendre le canal. Un **répartiteur** reçoit `tool.call`, trouve l'outil dans le registre, applique le **délai maximal**, renvoie `tool.result` (ou `ERROR`), et gère `tool.cancel`. Le registre est une interface : F3 y enregistre ses outils.
  - **Résultat attendu.** Ajouter un module ne modifie pas le cœur du canal.
  - **Vérification.** Test d'un module de démonstration ; test de délai dépassé et d'annulation.
  - **Fait (2026-12-14).** Framework, commit `9d34077`. `modules.ts` (`defineChannelModule`, `attachChannelModules`, `ChannelPort`), `tool-registry.ts`, `tool-dispatcher.ts`. Le cœur d'`AgentChannel` n'a pas changé pour les modules. Décision : I19.
  - **Preuve.** Module de démonstration, délai dépassé, annulation avant et pendant l'exécution, outil inconnu, droits, exception sans détail ; mutations détectées.

- [x] **F2.6 — Publication du catalogue**
  - **À faire.** `tools.sync` (catalogue complet) puis `tools.delta` (ajouts/retraits). Le catalogue est **filtré par droits** de l'utilisateur courant (`requiredPrivileges`).
  - **Résultat attendu.** L'agent ne voit que ce que l'utilisateur peut faire.
  - **Vérification.** Test : changement de droits → `tools.delta` correct.
  - **Fait (2026-12-14).** Framework, commit `9d34077`. `tool-catalog.ts` (`createToolCatalog`) : `tools.sync` à chaque session, `tools.delta` ensuite ; droits et abonnement aux droits **injectés** par l'application.
  - **Preuve.** Changement de droits et de registre → `tools.delta` exacts, aucun envoi sans changement, nouvelle `tools.sync` après coupure.

- [x] **F2.7 — Reprise par `run.sync`**
  - **À faire.** Le canal mémorise le dernier `seq` reçu par run. À la reconnexion, il envoie `run.sync { runId, afterSeq }`. Il détecte **un trou** de numéros et redemande.
  - **Résultat attendu.** Aucun événement perdu, aucun doublon appliqué.
  - **Vérification.** Test avec trous, doublons et désordre simulés.
  - **Fait (2026-12-14).** Framework, commit `9d34077`. `run-sync.ts` (`createRunSync`) : remise ordonnée et unique, `run.sync` sur trou et à la reconnexion, `run.snapshot` pris en compte, mémoire et nouvelles demandes bornées.
  - **Preuve.** Trous, doublons, désordre aléatoire, instantané, reconnexion ; 3 mutations détectées (l'une après ajout d'un test).

- [x] **F2.8 — Publication**
  - **À faire.** README complet, changeset, publication.
  - **Vérification.** `npm view @egen-civitas/esm-agent-channel version`.
  - **Fait (2026-12-14).** README et changesets ; PR de release #242 fusionnée (framework `600e07a`). `npm view` : `esm-agent-channel` **0.4.0**, `-protocol` **1.1.0**, `-testing` **0.4.0**. La CI de `600e07a` a échoué sur un test sensible à la durée ; les tests ont été rendus déterministes (`d60e1e0`).

**Sortie de phase F2.** Canal publié ; tests de sécurité F2.4 verts ; fonctionne sur web et en simulation mobile.

**Sortie de phase F2 : ATTEINTE (2026-12-14)** contre le simulateur. L'ouverture par ticket reste à éprouver avec le vrai backend et sur cible Capacitor (F10.3).

---

## 9. Phase F3 — Interaction Runtime : le moteur

**Objectif.** La bibliothèque qui, **dans la page**, lit l'écran et agit dessus, sur **tout** élément, avec toutes les protections locales.

**Pré-requis.** F1 (types). F2 n'est pas nécessaire pour les étapes F3.1 à F3.7.

- [x] **F3.1 — Perception : `ui.describe`**
  - **À faire.** Produire un instantané `{ snapshotId, route, title, dialogOpen, focus, truncated, elements[] }`. Chaque élément : `ref`, `role`, `name` (nom **accessible** calculé selon les règles ARIA), `value`, `state`, `visible`, `bounds`, `declaredId?`, `riskHint?`, `frameId`. Retenir les éléments **interactifs** visibles et les **repères**. Masquer la valeur des champs mot de passe ou `data-agent-sensitive`. Plafonner la taille (`truncated`). `ref` valide pour son `snapshotId` seulement.
  - **Résultat attendu.** Pour une page du Core, l'instantané contient tous les contrôles utiles, sans aucune valeur secrète.
  - **Vérification.** Tests sur des pages types du styleguide ; test de masquage ; test `STALE_REF`.
  - **Fait (2026-12-14).** Framework, commit `dd724bf`. `esm-agent-interaction` : `createPerception` (`describe`, `resolveRef`), sous `src/perception/` (`roles`, `snapshot-store`, `perception`). Les **types de l'instantané** vivent dans le protocole (`UiSnapshot`, `UiElement`, `UiElementState`, `UiRect`, `UiRiskHint`, avec un test de types qui reprend l'exemple du §13.3). Dépendance : `dom-accessibility-api` 0.7.1 pour le nom accessible. Décisions : I22.
  - **Preuve.** 39 tests sur des pages types (formulaire, repères, rôles explicites, éléments cachés, arbre d'ombre, plafonds) ; masquage : le secret n'apparaît nulle part dans l'instantané sérialisé ; `STALE_REF` pour instantané inconnu ou ancien, référence inconnue, élément retiré, remplacé, renommé, rôle changé ; 16 mutations toutes détectées.
  - **Limite connue.** Le faux navigateur n'a pas de mise en page : `bounds` et le recouvrement ne se prouvent que dans un vrai navigateur (F3.9). Le test des bornes passe par des mesures simulées.
  - **Pages « du styleguide »** : `esm-styleguide` n'existe plus dans le framework (I20) ; les pages types sont écrites dans les tests, au plus près de celles du Core. À rejouer sur de vraies pages du Core en F3.9.

- [x] **F3.2 — Cibles**
  - **À faire.** Résoudre un descripteur `Target` (`declaredId`, `ref`, `role`+`name`, `label`, `text`, `within`, `nth`, `appId`, `frameId`, `route`) selon l'algorithme du §13.4 du document d'architecture : comparaison insensible à la casse et aux accents, résultat **unique** ou `AMBIGUOUS_TARGET`, jamais « le premier ». Vérifier l'actionnabilité (visible, activé, non recouvert) sinon `NOT_INTERACTABLE`.
  - **Résultat attendu.** Deux éléments de même nom provoquent `AMBIGUOUS_TARGET` avec la liste des candidats.
  - **Vérification.** Tests : unique, ambigu, absent, recouvert, désactivé.
  - **Fait (2026-12-14).** Framework, commit `4ca0b68`. `esm-agent-interaction`, sous `src/targets/` : `createTargetResolver` (`locate`, `resolve`, `check`), `normalize` (casse, accents, blancs, langue), `pool` (périmètre de recherche borné), `actionability` (visible, activé, non recouvert). La perception expose en plus `inspect`, `lastSnapshotId` et `refFor`. Décisions : I23.
  - **Preuve.** 49 tests (unique, ambigu avec candidats et références utilisables, absent avec suggestions, recouvert par une fenêtre, désactivé, masqué, hors fenêtre, retiré, langue turque, zones interdite et sensible, arbre d'ombre, cible invalide) ; 28 mutations toutes détectées (dont deux révélées par un test renforcé après coup).
  - **Limite connue.** Le recouvrement et le hors-fenêtre se prouvent ici avec une mise en page **simulée** (`elementFromPoint`, boîtes) ; la preuve en vrai navigateur reste F3.9.

- [x] **F3.3 — Actionneurs**
  - **À faire.** Implémenter `ui.click` (simple, double, clic droit), `ui.hover`, `ui.type`, `ui.select_option`, `ui.toggle`, `ui.press_key`, `ui.scroll`, `ui.drag`, `ui.upload`, `ui.focus`, `ui.wait_for`. Chaque geste déclenche la **séquence d'événements réels** d'un humain (survol, pression, relâchement, clic ; focus avant saisie). Pour les champs gérés par React : poser la valeur par le **mécanisme natif** puis déclencher l'événement de saisie. `ui.upload` n'accepte qu'un **`fileId`** du stockage de la plateforme.
  - **Résultat attendu.** Chaque geste produit l'effet attendu sur les composants du styleguide.
  - **Vérification.** Voir F3.9 (matrice de composants).
  - **Fait (2026-12-14).** Framework, commit `3232a1e`. `esm-agent-interaction`, sous `src/actuators/` : `createActuators` (onze gestes : `click`, `hover`, `type`, `selectOption`, `toggle`, `pressKey`, `scroll`, `drag`, `upload`, `focus`, `waitFor`), `engine-events` (événements marqués, `isEngineEvent`), `pointer`, `typing`, `keys`, `ports`, `context`. En plus : `src/fields.ts` et `src/observation/evaluate.ts` (évaluation d'une `Observation`, que F3.6 réutilisera) ; le résolveur accepte un périmètre imposé (`scope`) et sait dire si un texte est présent (`containsText`) ; la perception sait si une fenêtre est ouverte (`isDialogOpen`). Décisions : I24.
  - **Ports** (les actionneurs n'en dépendent que par ces formes) : `guard` **obligatoire** (F3.5), `observer.settle` (F3.4), `presenter.beforeGesture` (F4), `files.load` (stockage), `clock`.
  - **Preuve.** 109 tests d'actionneurs (200 pour le paquet) : séquences d'événements dans l'ordre, valeur posée par le setter natif, vérification du résultat, garde avant tout événement, présentation avant le geste, attente d'une cible, interruption, secrets ni écrits ni rendus ; une soixantaine de mutations, **toutes détectées** (six survivants au premier passage, tous fermés par un test renforcé ou un comportement corrigé).
  - **Limite connue.** « Chaque geste produit l'effet attendu sur les composants du styleguide » reste à prouver sur de **vrais composants dans un vrai navigateur** : c'est la matrice F3.9. Ici, le faux navigateur n'a ni mise en page, ni fenêtre de liste native, ni vrais effets par défaut (que `pressKey` et `type` rejouent pour les cas courants).

- [x] **F3.4 — Observateur**
  - **À faire.** Détecter la **stabilité** de l'écran (aucun changement de l'arbre pendant un délai, `aria-busy` et `data-agent-busy` absents, au plus `stabilizeTimeoutMs`). Détecter l'**intervention de l'utilisateur** : événements `isTrusted` pendant une action → émettre `USER_INTERRUPTED`. **Marquer** les événements produits par le moteur pour ne pas les confondre avec ceux de l'utilisateur.
  - **Résultat attendu.** Un clic réel de l'utilisateur pendant une action déclenche la pause ; les gestes du moteur ne la déclenchent jamais.
  - **Vérification.** Tests : intervention réelle simulée, gestes du moteur, page qui charge.
  - **Fait (2026-12-14).** Framework, commit `a816a8a`. `esm-agent-interaction`, sous `src/observer/` : `createObserver` (`settle`, `waitUntilStable`, `guard`, `onIntervention`, `needsRefresh`), `veil` (verrouillage optionnel), `interruptionResult` (`USER_INTERRUPTED`). Aucune bibliothèque : la documentation n'en désigne pas pour cette étape et les API standard du navigateur suffisent (`MutationObserver`, `isTrusted`, API d'animations, `aria-busy`). L'observateur se branche dans `createActuators({ observer })`. Décisions : I25.
  - **Couverture.** Stabilité : changements de l'arbre **y compris dans les arbres d'ombre** (découverts à l'ajout), `aria-busy`, `data-agent-busy`, animations **finies** en cours (pas celles qui tournent sans fin), sondes d'activité fournies par l'application, délai de calme et échéance réglables, rapport qui dit pourquoi l'écran n'est pas stable. Reprise en main : pointeur, clavier, molette, toucher, composition de texte ; une seule reprise par geste ; l'action reçoit un `AbortSignal` ; ni la touche ni la cible conservées ; commandes de l'agent exclues, même dans un arbre d'ombre ; hors action, le geste est su (`needsRefresh`). Verrouillage de la saisie [PROPOSITION] en option, désactivé par défaut.
  - **Preuve.** 59 tests de l'observateur (259 pour le paquet), dont tous les gestes du moteur joués sous surveillance sans fausse reprise en main ; une trentaine de mutations toutes détectées ; tests sans durée devinée (horloge simulée, actions retenues) après qu'une exécution complète en CI a montré deux tests fragiles ; éprouvés sous charge.
  - **Limite connue.** Les événements de confiance sont simulés dans les tests (un script ne peut pas en produire) : la preuve avec de **vrais gestes** d'un navigateur piloté est F3.9 (Playwright). Un geste de l'utilisateur **dans une iframe** n'atteint pas la page parente : l'observateur de l'iframe le signale (phase F9).

- [x] **F3.5 — Garde locale**
  - **À faire.** Refuser : saisie dans un champ mot de passe (`SENSITIVE_FIELD`), zone `data-agent-forbidden` (`FORBIDDEN_ZONE`), navigation hors du site ou lien `javascript:` (`NAVIGATION_BLOCKED`), fichier hors `fileId` (`FILE_NOT_ALLOWED`), dépassement de débit (`RATE_LIMITED`). **Aucun outil d'exécution de code arbitraire** n'existe.
  - **Résultat attendu.** Chaque refus a son code et un message clair.
  - **Vérification.** Un test par refus.
  - **Fait (2026-12-30).** Framework, commit `e74a25a`. `esm-agent-interaction`, sous `src/guard/` : `createLocalGuard` (`check`, `checkNavigation`), `navigation`. Elle remplit le port `ActionGuard` des actionneurs. `GuardRequest` gagne `submit` et `sameGesture`. Deux trous des actionneurs corrigés au passage : l'option d'une liste construite et le champ de fichier désigné n'étaient pas jugés par la garde. Décisions : I26.
  - **Preuve.** Un test par refus, puis les contournements (bouton dans un lien, étiquette, arbre d'ombre, `formaction`, attribut `form`, adresse relative au protocole, schéma masqué) ; la garde branchée aux actionneurs : aucun événement ne part après un refus ; le code du moteur n'évalue aucun texte comme du code (test) ; 338 tests dans le paquet ; mutations détectées.
  - **Limite connue.** Une page qui navigue par son propre code (`onclick`, routeur, `window.open`) ne se devine pas depuis le geste : le backend et le classement des risques (F6) restent nécessaires.

- [ ] **F3.6 — Rapporteur et vérification**
  - **À faire.** Chaque action renvoie `ActionResult` avec une **observation** (route, titre, fenêtre ouverte/fermée, messages `aria-live`, notifications) et, si demandé, une **vérification** `{ expected, observed, ok }`. Valeurs sensibles masquées.
  - **Résultat attendu.** Le backend peut décider si l'action a réussi sans regarder l'écran.
  - **Vérification.** Tests : confirmation présente, absente.

- [ ] **F3.7 — Actions déclarées et balisage**
  - **À faire.** API `declareAgentAction({ id, kind, risk, label, ... })` et hook React `useAgentAction`. Types `click`, `fill`, `toggle`, `select`, `drag`, `upload`, `hover`, avec champ **`risk`** (`reversible`, `irreversible`, `sensitive`). Lecture des attributs `data-agent-id`, `data-agent-risk`, `data-agent-sensitive`, `data-agent-forbidden`, `data-agent-busy`. Une cible avec `declaredId` est **préférée** : ses droits et son risque s'appliquent.
  - **Résultat attendu.** Une app peut déclarer ses actions et le moteur les utilise en priorité.
  - **Vérification.** Tests : action déclarée utilisée, risque déclaré prioritaire.

- [ ] **F3.8 — Enregistrement des capacités**
  - **À faire.** Publier dans le registre du canal (F2.5) les descripteurs de tous les outils `ui.*` et de `navigate` (même origine uniquement). Chaque descripteur suit `CapabilityDescriptor` (plan `interface`, risque de base, délai, schéma des paramètres).
  - **Résultat attendu.** Le catalogue contient les outils du moteur.
  - **Vérification.** Test : `tools.sync` contient exactement la liste attendue.

- [ ] **F3.9 — Matrice de tests des composants**
  - **À faire.** Pour chaque composant interactif du styleguide (Popover, Command, Select, Combobox, MorphSelect, Autocomplete, Dialog/Modal, Tabs, Accordion, Checkbox, Switch, Slider, Calendar, menus déroulants, table), un test qui exécute les gestes du moteur et vérifie l'effet. Exécuter aussi dans un **vrai navigateur** (Playwright) pour les composants sensibles aux séquences d'événements.
  - **Résultat attendu.** Le moteur sait agir sur **tous** les composants que le Core utilise ; les cas qui exigent une séquence particulière sont corrigés dans l'actionneur.
  - **Vérification.** La matrice est entièrement verte ; la liste des composants testés figure dans le README.

- [ ] **F3.11 — Étapes interactives : capacité fondamentale du moteur** [DÉCIDÉ, 2026-12-14]
  - **À faire.** Spécification : document d'architecture §13.13. **(a) Contrat** (`esm-agent-protocol`) : types `InteractionStep`, `ExpectedAction`, `CompletionCondition`, `Verification`, `StepOutcome`, `InteractionProgress` ; validateur `validateInteractionStep` ; champ facultatif `ScriptStep.interaction` ; changeset `minor`. **(b) Exécuteur** (`esm-agent-interaction`) : `createStepRunner`, qui n'utilise que des **ports** (cibles F3.2, actionneurs F3.3, observateur F3.4, garde F3.5, vérification F3.6 ; overlay et attente d'accord facultatifs). Le contrat (a) peut être écrit tout de suite ; l'exécuteur (b) vient **après F3.1 à F3.7**, et avant F3.10.
  - **Résultat attendu.** La même définition d'étape est jouée par l'utilisateur, par l'agent ou par les deux, sans aucun code propre aux tutoriels.
  - **Vérification.** Tests avec faux DOM et horloge simulée : chaque action attendue, condition composée, succès, échec, échéance, reprise ; un geste marqué du moteur ne valide jamais une étape de l'utilisateur ; une écriture n'est jamais relancée à l'aveugle.

- [ ] **F3.10 — Publication**
  - **Vérification.** `npm view @egen-civitas/esm-agent-interaction version`.

**Sortie de phase F3.** Scénario S1 (sans curseur) validé par un test de bout en bout contre le simulateur.

---

## 10. Phase F4 — Overlay visible : curseur, halos, bulles

**Objectif.** Le **visuel**, qui est la partie la plus importante du projet : un curseur fluide, des mises en évidence et des commentaires, **sans jamais bloquer** l'utilisateur.

**Pré-requis.** F3.

- [ ] **F4.1 — Conteneur isolé**
  - **À faire.** Dans `esm-agent-overlay`, un conteneur monté **une seule fois**, dans un **Shadow DOM**, au-dessus de tout (y compris des fenêtres modales), avec `pointer-events: none`. API `mountOverlay()` / `unmountOverlay()` idempotentes.
  - **Résultat attendu.** L'overlay ne reçoit jamais de clic et n'est pas stylé par les apps.
  - **Vérification.** Test : un clic traverse l'overlay ; les styles d'une app ne l'affectent pas.

- [ ] **F4.2 — Trajectoire du curseur (code repris, licence MIT)**
  - **À faire.** Porter le **moteur de trajectoire** d'AgentCursor (fonction pure qui produit des positions avec leurs instants) dans le paquet, en TypeScript. **Conserver la mention de licence et de copyright** dans un fichier `NOTICE` du paquet. Adapter : durée selon la distance, courbe fluide, vitesse réglable (lent, normal, rapide).
  - **Résultat attendu.** Une trajectoire va du point A au point B en un temps borné, de façon monotone, sans saut.
  - **Vérification.** Tests de propriétés : début = A, fin = B, temps croissant, durée dans les bornes. `NOTICE` présent.

- [ ] **F4.3 — Curseur et animation de clic**
  - **À faire.** Dessiner un curseur (SVG) qui suit la trajectoire, persiste entre deux actions d'un même run et disparaît à la fin. Animation de **clic** (ondulation).
  - **Résultat attendu.** Le curseur se déplace vers la cible **avant** l'action réelle, qui s'exécute ensuite **sur l'élément**.
  - **Vérification.** Test : ordre curseur → action ; capture d'écran de référence (Playwright).

- [ ] **F4.4 — Halo et numéro d'étape**
  - **À faire.** `highlight(target, { label?, step? })` : contour lumineux autour de la cible, numéro optionnel. Suit le défilement et le redimensionnement.
  - **Résultat attendu.** La cible reste entourée même si la page défile.
  - **Vérification.** Tests de défilement et de redimensionnement.

- [ ] **F4.5 — Bulle de commentaire**
  - **À faire.** Placer un petit panneau **près** de la cible sans la recouvrir, avec gestion des **bords** de la fenêtre (retournement). Le texte est aussi relayé à une zone `aria-live` polie.
  - **Résultat attendu.** La bulle est toujours entièrement visible et lue par les lecteurs d'écran.
  - **Vérification.** Tests de positionnement aux quatre bords ; test `aria-live`.

- [ ] **F4.6 — Écran tactile**
  - **À faire.** Sur appareil tactile, **pas de curseur** : une **impulsion** (cercle) marque l'endroit visé.
  - **Vérification.** Test avec détection tactile simulée.

- [ ] **F4.7 — Thème et mouvement réduit**
  - **À faire.** Toutes les couleurs viennent de **jetons** `--egen-agent-*` ajoutés au thème du styleguide ; **aucune couleur en dur**. `prefers-reduced-motion` : trajectoires raccourcies, sans animation décorative.
  - **Résultat attendu.** L'overlay suit le thème clair/sombre et le réglage de mouvement.
  - **Vérification.** Test qui échoue s'il trouve une couleur littérale ; test du mouvement réduit.

- [ ] **F4.8 — Décalage pour les iframes**
  - **À faire.** Fonction `mapRectFromFrame(rect, frameElement)` qui convertit des coordonnées d'une iframe vers la page (position et échelle). Un seul niveau d'iframe pour la v1.
  - **Vérification.** Tests avec décalages et échelles variés.

- [ ] **F4.9 — Publication**
  - **Vérification.** `npm view @egen-civitas/esm-agent-overlay version`.

**Sortie de phase F4.** Scénario S2 (visuel, didactique) validé en bout en bout, avec captures de référence.

---

## 11. Phase F5 — État des runs et kit d'interface

**Objectif.** Un **état** fiable des runs côté navigateur, et les **composants d'interface** réutilisables pour les afficher.

**Pré-requis.** F2.

- [ ] **F5.1 — Réducteur d'événements**
  - **À faire.** Dans `esm-agent-runs`, un réducteur **pur** `reduce(state, runEvent)` qui construit l'état d'un run (plan, étapes, action courante, mode effectif, approbation en attente, erreurs, bilan). Règles : ordre par `seq`, **doublon ignoré**, **trou détecté** (demande `run.sync`).
  - **Résultat attendu.** Rejouer la même suite d'événements, même avec doublons ou désordre, donne **le même état**.
  - **Vérification.** Tests de propriétés sur des suites aléatoires d'événements (idempotence, ordre).

- [ ] **F5.2 — Sélecteurs et contrôles**
  - **À faire.** Sélecteurs : plan avec états, action courante, étiquette de mode, bascules, approbations. Fonctions de **contrôle** qui envoient `run.control` : `pause`, `resume`, `cancel`, `next`, `approve`, `deny`, `set_style`, `set_mode`. Une commande n'est jamais appliquée localement : l'état change **seulement** quand le backend l'annonce.
  - **Résultat attendu.** L'interface reflète toujours la vérité du backend.
  - **Vérification.** Tests avec le simulateur : commande → événement → état.

- [ ] **F5.3 — Hooks React**
  - **À faire.** `useRun(runId)`, `useRuns()`, `useRunControls(runId)`, branchés sur le canal.
  - **Vérification.** Tests avec le simulateur et Testing Library.

- [ ] **F5.4 — Kit d'interface dans le styleguide**
  - **À faire.** Dans `esm-styleguide/src/agent/`, avec **Tailwind et jetons uniquement** : `ModeBadge` (icône **et** texte pour les trois modes), `StyleBadge`, `PlanList`, `StepRow`, `ActionCard`, `CommentaryFeed`, `ApprovalCard`, `RunControls`, `RunTimeline`. Chaque composant a ses **histoires Storybook** et un test d'accessibilité (axe).
  - **Résultat attendu.** Aucun composant ne dépend du canal : ils reçoivent des **props**.
  - **Vérification.** `yarn workspace @egen-civitas/esm-styleguide test` vert ; audit axe sans violation.

- [ ] **F5.5 — Notifications de fin**
  - **À faire.** Quand un run se termine ou attend un accord alors que l'utilisateur n'est plus sur la page, envoyer une notification par le système de notifications du Core.
  - **Vérification.** Test : événement `run.finished` hors focus → notification créée.

- [ ] **F5.6 — Publication**
  - **Vérification.** `npm view @egen-civitas/esm-agent-runs version` et nouvelle version du styleguide.

**Sortie de phase F5.** État reconstructible, composants documentés, accessibles et thémés.

---

## 12. Phase F6 — App `esm-agent-app` (Core)

**Objectif.** L'**app vierge et propre** qui assemble tout dans le Core. [DÉCISION : le paramétrage côté frontend se fait dans une app vierge et propre.] Elle **remplace** l'ancienne app d'assistant, supprimée en F0, et n'en reprend **rien**.

**Pré-requis.** F2, F3, F4, F5.

**Règle de conception.** L'app n'a **aucune logique métier** : elle **assemble** les paquets du framework, **configure** et **affiche**.

- [ ] **F6.1 — Création de l'app**
  - **À faire.** `python3 tools/scaffold-app.py` pour créer `packages/apps/esm-agent-app` (`@egen/esm-agent-app`), avec `routes.json`, `config-schema`, i18n `en`/`fr`, tests.
  - **Résultat attendu.** L'app est chargée par le shell sans rien afficher d'anormal.
  - **Vérification.** `yarn verify:nav`, `yarn turbo run build typescript test --filter=@egen/esm-agent-app`.

- [ ] **F6.2 — Démarrage**
  - **À faire.** Au démarrage de l'app : créer le canal (`esm-agent-channel`), installer l'Interaction Runtime, monter l'overlay **une seule fois**, enregistrer les outils. À l'arrêt : tout démonter proprement (écouteurs, overlay, canal).
  - **Résultat attendu.** Aucune fuite : recharger l'app ne duplique ni overlay ni écouteurs.
  - **Vérification.** Test de montage/démontage répétés.

- [ ] **F6.3 — Panneau d'activité**
  - **À faire.** Extension sur `shell-rail-right-slot` (avec `ToolWindowMeta`) qui affiche le run courant avec le kit F5.4 : plan, action en cours, commentaires, contrôles, étiquettes de mode.
  - **Résultat attendu.** Pendant un run, l'utilisateur **suit** chaque action et peut mettre en pause, avancer, arrêter.
  - **Vérification.** Test de bout en bout S1 et S8 (intervention, reprise).

- [ ] **F6.4 — Indicateur de la barre du haut**
  - **À faire.** Extension sur `topbar-l2-right-slot` : un voyant « L'agent agit » avec le mode courant ; un clic ouvre le panneau.
  - **Vérification.** Test d'affichage et de clic.

- [ ] **F6.5 — Fenêtre d'approbation**
  - **À faire.** Une boîte de dialogue du **Core** (jamais dans une iframe), marquée `data-agent-forbidden`, qui n'accepte **que des clics de confiance** (`isTrusted`). Contenu : ce qui va être fait, où, paramètres masqués, conséquence, boutons **Autoriser** / **Refuser** / **Voir l'écran**. Focus géré, annoncée aux lecteurs d'écran.
  - **Résultat attendu.** L'agent ne peut pas s'auto-approuver, même par un clic simulé.
  - **Vérification.** Test : un `click()` programmatique sur « Autoriser » est **ignoré** ; un clic réel est accepté.

- [ ] **F6.6 — Page « Agent »**
  - **À faire.** Route `/agent` : **historique** des runs, **détail** d'un run (consultation en lecture seule, §19 du document d'architecture), et **Réglages** (F6.7).
  - **Vérification.** Tests des trois vues, y compris l'accès refusé sans droit d'audit.

- [ ] **F6.7 — Réglages et configuration**
  - **À faire.** `defineConfigSchema` avec : adresse du canal, mode d'ouverture (cookie ou ticket), adresse du ticket, clés publiques (JWKS), `enforceSignedCalls`, style par défaut, rythme par défaut (`manual`/`auto`), vitesse, commentaire vocal, `stabilizeTimeoutMs`, surcharges du lexique de risque. Page de réglages utilisateur avec validation et messages d'erreur.
  - **Résultat attendu.** Aucune valeur de configuration n'est écrite en dur dans le code.
  - **Vérification.** Tests du schéma (valeurs par défaut, valeurs invalides) et de la page.

- [ ] **F6.8 — Droits**
  - **À faire.** Déclarer `agent.runs.audit` et protéger les extensions et routes concernées par `privileges`.
  - **Vérification.** Test avec et sans droit.

- [ ] **F6.9 — Bout en bout**
  - **À faire.** Ajouter à `e2e/` les scénarios S1, S2, S7, S8 contre le **simulateur**.
  - **Vérification.** Les scénarios passent dans la CI.

- [ ] **F6.10 — Documentation de l'app**
  - **À faire.** `README` de l'app : rôle, ce qu'elle ne fait pas, configuration, schéma des extensions.

**Sortie de phase F6.** L'agent simulé agit dans le Core, l'utilisateur le suit et le contrôle, et peut régler le comportement.

---

## 13. Phase F7 — Apps en iframe

**Objectif.** L'agent lit et agit **dans** une app déployée ailleurs et montée par iframe, comme sur une page du Core.

**Pré-requis.** F3 et le SDK embed publié (`esm-embed-*`).

- [ ] **F7.1 — Capacité `agent-tools` du SDK embed**
  - **À faire.** Dans `esm-embed-protocol` : ajouter la capacité `agent-tools` (hôte → app : `invoke`; app → hôte : `register`), avec validateurs. Dans `esm-embed-host` : table de capacité avec **espaces de noms par autorisation**. Dans `esm-embed-client` : installer automatiquement l'Interaction Runtime et enregistrer ses outils. Mettre à jour `esm-embed-testing`.
  - **Résultat attendu.** Une app qui intègre le client devient pilotable ; sans autorisation de l'opérateur, la capacité est refusée.
  - **Vérification.** Tests du protocole, de l'hôte, du client ; conformité via `esm-embed-testing`.

- [ ] **F7.2 — Routage par `frameId`**
  - **À faire.** Le répartiteur du canal reconnaît `frameId` et appelle `invoke` vers la bonne iframe ; l'hôte valide la forme et la taille du résultat.
  - **Vérification.** Test avec deux iframes simultanées.

- [ ] **F7.3 — Curseur au-dessus d'une iframe**
  - **À faire.** L'iframe renvoie les coordonnées de la cible dans son cadre ; l'hôte applique `mapRectFromFrame` (F4.8) ; **le clic réel est exécuté dans l'iframe**.
  - **Vérification.** Test de bout en bout du scénario S6.

- [ ] **F7.4 — Iframe sans SDK**
  - **À faire.** Détecter l'absence de coopération et renvoyer `IFRAME_NOT_COOPERATIVE`. Permettre de **naviguer vers** l'app et de **la mettre en évidence comme un bloc**.
  - **Vérification.** Test de la variante sans SDK.

- [ ] **F7.5 — Cycle de vie**
  - **À faire.** `IFRAME_NOT_READY` tant que `lifecycle.ready` n'est pas reçu ; désenregistrement des outils quand l'iframe disparaît ; un run en cours passe en pause (`FRAME_GONE`).
  - **Vérification.** Tests de chargement et de fermeture.

- [ ] **F7.6 — Confiance dans l'iframe**
  - **À faire.** Les rapports d'une iframe sont **non fiables** ; le risque retenu est le **maximum** entre les indications de l'iframe, le manifeste approuvé et la règle conservatrice.
  - **Vérification.** Test : une iframe qui déclare un risque minimal ne l'abaisse pas.

**Sortie de phase F7.** Scénario S6 validé, y compris la variante sans SDK.

---

## 14. Phase F8 — Guidage et relecture dans le navigateur

**Règle** [DÉCIDÉ, 2026-12-14] : cette phase **consomme** l'exécuteur d'étapes de F3.11 (architecture §13.13). Elle n'écrit **pas** de second moteur : F8.1 à F8.4 ajoutent le lecteur, les contrôles et les formulaires autour de lui.

**Objectif.** Rejouer une procédure **sous les yeux** de l'utilisateur, soit en le **guidant** (il fait les gestes), soit en **relisant** ce qui s'est passé. Le guidage n'a **pas besoin du backend d'agents**.

**Pré-requis.** F4 et F6.

- [ ] **F8.1 — Lecteur de script**
  - **À faire.** Dans `esm-agent-guide`, un lecteur qui prend un `Script` (étapes, cibles à critères multiples, commentaires, critères de réussite) et un jeu de **paramètres**, et pilote l'overlay étape par étape.
  - **Résultat attendu.** Pour chaque étape : halo sur la cible, bulle avec la consigne.
  - **Vérification.** Tests sur un script de démonstration et un faux DOM.

- [ ] **F8.2 — Validation des gestes de l'utilisateur**
  - **À faire.** Une étape est validée quand : un clic **de confiance** a lieu sur la cible ; ou le champ contient une valeur **du bon type** (jamais comparée au contenu exact) ; ou une option est choisie ; ou la route attendue est atteinte.
  - **Résultat attendu.** Un mauvais clic n'avance pas l'étape.
  - **Vérification.** Tests : bon geste, mauvais geste, geste hors cible.

- [ ] **F8.3 — Contrôles du lecteur**
  - **À faire.** **Indice** (consigne plus détaillée), **Montrer** (l'agent fait **cette** étape, puis rend la main : appel au canal si disponible), **Passer**, **Précédent**, **Quitter**. Barre de progression. Utilisable au clavier.
  - **Vérification.** Tests clavier et lecteur d'écran.

- [ ] **F8.4 — Cibles `real` et `training`**
  - **À faire.** Deux comportements : `real` (« je fais vraiment la tâche », avertissement avant chaque étape qui enregistre pour de vrai) et `training` (entraînement sur l'environnement de démonstration ; **refusé** si aucun environnement de démonstration n'est configuré).
  - **Vérification.** Tests des deux cibles et du refus.

- [ ] **F8.5 — Formulaire de paramètres**
  - **À faire.** À partir des `ScriptParameter` (nom, libellé, type, obligatoire, défaut, validation, exemple), construire un formulaire avec validation et messages clairs.
  - **Vérification.** Tests des types texte, nombre, date, choix, référence, fichier.

- [ ] **F8.6 — Mode relecture (`review`)**
  - **À faire.** Une chronologie **en lecture seule** d'un run : étapes, commentaires, résultats, modes, bascules, approbations, erreurs, avec filtres. Aucune exécution.
  - **Vérification.** Tests de filtrage ; test qu'aucune action ne peut être déclenchée depuis cette vue.

- [ ] **F8.7 — Bout en bout**
  - **À faire.** Ajouter S12 (partie guide) à `e2e/`.
  - **Vérification.** Scénario vert en CI.

- [ ] **F8.8 — Publication**
  - **Vérification.** `npm view @egen-civitas/esm-agent-guide version`.

**Sortie de phase F8.** L'utilisateur peut s'entraîner et se faire guider ; la relecture est disponible.

---

## 15. Phase F9 — App `esm-tutorials-app` (Core) : bibliothèque de tutoriels

**Objectif.** Que l'utilisateur **retrouve** un tutoriel et le **visionne sous la forme qu'il choisit** : revivre en réel, guide pas à pas, fiche écrite, captures annotées, vidéo. [DÉCISION : toutes les formes, au choix de l'utilisateur]

**Pré-requis.** F8.

- [ ] **F9.1 — Création de l'app**
  - **À faire.** `tools/scaffold-app.py` → `@egen/esm-tutorials-app`, avec `routes.json`, i18n `en`/`fr`, tests. Une **responsabilité distincte** de `esm-agent-app`.
  - **Vérification.** `yarn verify:nav` et build/tests de l'app.

- [ ] **F9.2 — Liste et recherche**
  - **À faire.** Liste filtrable par application, thème, langue, rôle, statut ; recherche texte ; tri.
  - **Vérification.** Tests des filtres et de la recherche.

- [ ] **F9.3 — Page d'un tutoriel et sélecteur de format**
  - **À faire.** Titre, objectif, prérequis, durée, et un **sélecteur** qui propose **tous les formats disponibles** (`live`, `guide`, `sheet`, `shots`, `video`). Un format absent est grisé avec la raison ou propose **Générer**.
  - **Vérification.** Tests d'affichage selon les formats disponibles.

- [ ] **F9.4 — Lecteurs**
  - **À faire.** **Fiche** (étapes numérotées, impression, export Markdown/PDF) ; **galerie de captures** avec texte alternatif ; **lecteur vidéo** avec **sous-titres WebVTT** et vitesse réglable ; lancement de **Revivre** et **M'entraîner** (F8).
  - **Vérification.** Tests d'accessibilité (axe) et clavier pour chaque lecteur.

- [ ] **F9.5 — Fraîcheur et obsolescence**
  - **À faire.** Afficher « Vérifié le *date* sur l'interface *version* » ou « Peut-être obsolète » ; bouton « Ce tutoriel ne fonctionne plus » ; signalement à l'auteur.
  - **Vérification.** Tests des états.

- [ ] **F9.6 — Création et publication**
  - **À faire.** Parcours **Brouillon → Relecture → Publié → Obsolète** avec droits distincts (`agent.tutorials.create`, `agent.tutorials.publish`). Écran de **prévisualisation** où l'auteur confirme l'anonymisation ; la publication est **bloquée** tant qu'une valeur détectée comme réelle subsiste.
  - **Vérification.** Tests du parcours et du blocage.

- [ ] **F9.7 — Bout en bout**
  - **À faire.** Ajouter S11 (côté lecteur) et S12 aux scénarios `e2e/`.
  - **Vérification.** Scénarios verts en CI.

**Sortie de phase F9.** Un tutoriel de démonstration est consultable sous chaque format disponible.

---

## 16. Phase F10 — Durcissement et mise en production

**Objectif.** Tout ce qui sépare un prototype d'un produit sûr, accessible et mesuré.

**Pré-requis.** F1 à F9.

- [ ] **F10.1 — Signature obligatoire** : `enforce` par défaut en production ; refus de démarrer si aucune clé n'est configurée. *Vérification :* test de démarrage.
- [ ] **F10.2 — Revue des menaces** : un test par menace T1 à T16 du document d'architecture (§21). *Vérification :* matrice des tests de sécurité entièrement verte.
- [ ] **F10.3 — Mobile natif** : ouverture par ticket, impulsion tactile, panneau en feuille plein écran, CSP des nouvelles adresses. *Vérification :* essais sur les cibles Capacitor.
- [ ] **F10.4 — Accessibilité complète** : audit automatique **et** essai manuel (clavier seul, lecteur d'écran) sur panneau, approbations, guide, bibliothèque. *Vérification :* rapport consigné au §13.
- [ ] **F10.5 — Performance** : relever les mesures du §24.2 du document d'architecture (perception, résolution de cible, affichage d'un `run.event`), puis **figer les objectifs** par décision écrite. *Vérification :* mesures consignées.
- [ ] **F10.6 — Tous les scénarios** : S1 à S14 en bout en bout contre le simulateur. *Vérification :* suite `e2e/` entièrement verte.
- [ ] **F10.7 — Observabilité** : points de mesure et journaux techniques sans donnée sensible. *Vérification :* revue des journaux.
- [ ] **F10.8 — Documentation et release** : README à jour, changesets, publication, mise à jour du document d'architecture. *Vérification :* `npm view` de chaque paquet.

---

## 17. Vérifications non faites (à ne pas oublier)

| # | Point | Pourquoi non fait | À lever en |
|---|---|---|---|
| V1 | Tests de bout en bout du Core (`e2e/`) | Non exécutables dans l'environnement de travail (Docker, navigateurs). | **Levé** : exécutés par la CI du Core, succès sur `98f0ac72` (F0.15). À rejouer à chaque phase qui touche l'écran. |
| V2 | Étude d'**Activepieces** comme Runtime Providers | Hors périmètre frontend. | Hors frontend |
| V3 | Dépôts backend d'agents | Non lus ; contrats seulement. | Avant l'intégration réelle |
| V4 | Compatibilité du moteur de trajectoire repris d'AgentCursor | Non essayé. | F4.2 |
| V5 | Disponibilité de la capture d'onglet selon navigateurs | Hors v1. | Évolution |
| V6 | Numéro de version de chaque app lisible à l'exécution | Non confirmé. | F8 (détection de dérive) |

## 18. Incohérences et ambiguïtés constatées

| # | Constat | Décision |
|---|---|---|
| I1 | Le texte commercial du pied de page (`esm-footer-app`, `translations/en.json`) contient le mot « AI » : c'est la **phrase d'accroche de l'entreprise**, pas du code. | **Conservé** ; à trancher par le propriétaire (§F0.12). |
| I2 | Les anciens paquets restent **publiés sur npm** sous leurs anciennes versions (npm interdit de retirer une version publiée). | Aucun dépôt ne les utilise plus ; une **dépréciation** par un propriétaire npm est recommandée (§F0.13). |
| I3 | **Types de `Envelope<T>`** : F1.1 donne les noms des champs (`v, id, type, ts, replyTo?, payload`) mais ni leurs types, et l'annexe A ne définit pas l'enveloppe. | **Décision** (corrigée à F1.2 après lecture de l'archive) : `v: number`, `id: string`, `type: string`, **`ts: number`** (millisecondes depuis l'epoch, **comme l'enveloppe du canal existant**), `replyTo?: string`. Un premier choix `ts: string` (ISO 8601), pris en F1.1 avant d'avoir lu l'archive, est abandonné. Le journal (`JournalEvent.ts`, `run.event.ts`) reste en ISO 8601, horloge serveur. **Reporté dans l'annexe A** du document d'architecture le 2026-11-30 (bloc « Enveloppe des messages du canal »). |
| I4 | Le **dossier de documentation** porte le jeton dans son nom (`docs/integration-ai/`). Il est exclu du contrôle F0.13, mais le **citer dans du code ou un README** réintroduit le jeton. | Dans le code, citer les documents **par leur titre**, jamais par ce chemin. Le test de nommage (F1.5) n'ajoute pas ce chemin aux exceptions. **Même piège avec le français** : « j'ai », « l'ai » sont reconnus par le motif (apostrophe + `ai`). Dans le code, les commentaires et les README, **reformuler** (constaté et corrigé en F1.2). |
| I5 | **Le contrôle F0.13 ne renvoie plus 0 / 1** (constaté le 2026-11-30, depuis le dernier arrêt) : **framework 2**, **Core 7**. Aucune occurrence ne vient de l'architecture « agent » : framework = 2 lignes de `esm-translations/translations/ro_RO.json` (mot roumain « ai » = « tu as ») ; Core = 1 pied de page (I1), 1 ligne de `esm-implementer-tools-app/translations/it.json` (mot italien « ai » = « aux »), 5 lignes de `packages/ui-kit/src/registry/` (exemples importés de shadcn : « Ask AI », « advanced AI usage », arrivés avec le commit `81c0ed59`). | **Appliqué en F1.5, à confirmer par le propriétaire** : le test de nommage (F1.5) exclut (a) les fichiers de traduction des langues autres que `en`/`fr` et (b) `packages/ui-kit/src/registry/` (code amont non modifié). Attendu du contrôle F0.13 : **framework 2, Core 7**, tous expliqués ci-dessus. Toute occurrence en plus est une régression. **Confirmé (décision du 2026-12-02).** |
| I6 | **Messages cités par la documentation mais absents de la liste de F1.2** (20 messages) : `conversation.audio` et `conversation.audio_chunk` (architecture §10 « Voix » et §11.2) ; la **réponse du serveur** à `session.hello` (F2.2 : « Le serveur répond avec les capacités retenues », message non nommé) ; `ERROR` (F2.5 : « renvoie `tool.result` (ou `ERROR`) »). | F1.2 est faite **sur la liste exacte des 20**, sans rien ajouter. **À trancher par le propriétaire**, avant F2.2 : ajouter ces messages à la liste de F1.2 (recommandé : la réponse à `session.hello` est indispensable à F2.2). **RÉSOLU (2026-12-02)** : ajout de `session.welcome` (`sessionId`, `protocol`, `capabilities` retenues, `heartbeatMs?`), `conversation.audio` et `conversation.audio_chunk` (formes de l'ancien canal) : **23 messages**. Pas de message `error` : « ERROR » (F2.5) désigne un `tool.result` dont `ActionResult.error` est renseigné, ce qui évite une seconde voie d'erreur à sécuriser. `session.lost` et `session.restored` sont des **événements de journal** (§16.4), pas des messages du canal. |
| I7 | **Formes de payload que la documentation ne précise pas** : `context.update`, `conversation.delta/end/error`, `speech.request/audio`, `ping`/`pong`, `tool.call` (`callId`, `tool`, `arguments`, `timeoutMs`, `jws`), `tool.cancel`. | Reprises **de l'archive** (`esm-ai-channel/src/protocol.ts`, tag `pre-retrait-assistance-2026-11-25`, annexe F), car le §7.1 dit que le nouveau canal en garde les « bonnes idées ». **Adaptées** là où la documentation est explicite : `tools.sync` = un seul catalogue de `CapabilityDescriptor` (§12.2, au lieu de deux listes) ; `tool.result` = `{ callId, result: ActionResult }` (§12.7, au lieu de `success/data/error`) ; `tool.call` gagne `runId` et `actionId` facultatifs (F2.4). **Provisoires** jusqu'à F2 ; à confirmer. |
| I8 | **`visualEquivalent` : l'annexe A et l'annexe B se contredisaient.** L'annexe A le typait `{ route; form? }` (sans `null`) ; l'annexe B écrit `"visualEquivalent": null` pour une capacité sans équivalent à l'écran ; le §8.4 dit « absent » dans ce cas. | **Corrigé dans l'annexe A** (2026-11-30) : `{ route; form? } \| null`, absent ou `null` = aucun équivalent. Types (`types.ts`) et validateur alignés ; test de types mis à jour. |
| I9 | **Points laissés ouverts par F1.3** : (a) « champs inconnus critiques » n'est pas défini ; (b) aucune valeur chiffrée pour les bornes ; (c) le §12.2 dit que la forme de `parameters` est « fixée en phase F1 ». | **Décisions** (2026-11-30). (a) Refusés : clés `__proto__`/`constructor`/`prototype` et valeurs inconnues d'une énumération fermée ; tolérés : champs supplémentaires inoffensifs (exigence F2.2). (b) Bornes **par défaut, provisoires** (`DEFAULT_VALIDATION_LIMITS`) : message 256 Ko, identifiant 200 caractères, libellé 256, texte 8 192, liste 500 éléments, JWS 16 Ko, `timeoutMs` 1 h, schéma 64 Ko ; profondeur 20, 100 000 nœuds. Surchargeables par appel ; à régler en F10. (c) `parameters` = schéma JSON de **racine `type: 'object'`** (cohérent avec les deux exemples de l'annexe B), inscrit dans l'annexe A. Un descripteur du plan `interface` porte `requiredPrivileges`, celui du plan `provider` `requiredPermissions` (commentaires de l'annexe A rendus stricts). **À confirmer.** **Confirmé (décision du 2026-12-02).** Les bornes restent réglables ; `maxJwsLength` passe à 64 Ko car le JWS porte désormais `tool` et `arguments`. |
| I10 | **L'annexe D (script) ne suit pas les types `Script` et `Step` de l'annexe A.** Les étapes y portent `actions` (avec `capability`, `target`, `params`, `onlyIf`), que `Step` ne connaît pas (`Step` exige en revanche `successCriteria` et `state`, absents de l'extrait) ; `owner`, `visibility` et `meta` manquent. L'annexe dit « extrait ». Il n'existe pas non plus de `validateScript` (hors de la liste de F1.3). | **Non corrigé : à trancher par le propriétaire**, car cela décide du format des scripts (phase F8). F1.4 **ne devine pas** : l'annexe D est copiée telle quelle et vérifiée sur ce qui est décidable (paramètres, modes, identifiants, `{{paramètres}}` déclarés, cibles ⊂ `Target`, chaque action = `tool.call` valide, repli `onlyIf` = capacité de l'annexe B). **Recommandé** avant F8 : ajouter à l'annexe A le type d'action de script (`capability`, `target?`, `params`, `onlyIf?`) et décider si `Step.actions` le porte. **RÉSOLU (2026-12-02)** : `ScriptAction`, `ScriptCondition` (`ui-field-absent`) et `ScriptStep` (**sans `state`** : un script décrit une procédure, pas une exécution) ; `Script.steps` devient `ScriptStep[]` ; annexe A et annexe D complétées (propriétaire, visibilité, métadonnées) ; `validateScript`, `validateTarget`, `validateObservation`. Sécurité : un paramètre `sensitive` ne porte ni `default` ni `sample` (un secret n'est jamais écrit dans un script) ; une cible sans critère d'identification, ou avec un critère inconnu, est refusée. |
| I11 | **Exemples incomplets de l'annexe B ; plan du run à compléter.** (a) Les deux descripteurs n'avaient pas de `description`, obligatoire dans l'annexe A. (b) F1.4 demande « un plan du run », que la documentation ne donne pas en entier : titres, ordre et modes viennent du scénario S4 et de l'annexe C, mais pas `intent` de s2, s3, s5, s6, ni `successCriteria` de s2, s3, s6. | (a) **Corrigé dans l'annexe B** (2026-11-30) : une `description` ajoutée à chaque exemple ; fixtures régénérées par le script. (b) Compléments **réduits au strict minimum**, **listés dans l'en-tête de `plan-run-s4.ts`** ; tout le reste est recoupé avec l'annexe C et l'annexe D par des tests. À confirmer. **Confirmé (décision du 2026-12-02).** |
| I12 | **Dette de lint préexistante dans le framework** (constatée le 2026-11-30 en rejouant toute la suite) : `yarn turbo run lint` échoue dans **7 paquets** au 2026-12-01 (`egen`, `esm-angular-utils`, `esm-app-shell`, `esm-embed-client`, `esm-embed-host`, `esm-styleguide`, `esm-vue-utils` ; il y en avait 8, `esm-embed-protocol` a été corrigé en amont), tous pour la règle `import/no-duplicates` (imports multiples d'un même module), dans des fichiers que ce chantier n'a pas modifiés (intersection avec les fichiers de nos 5 commits : **0**). La CI n'exécute pas le lint, donc rien n'est bloqué. | **Non corrigé** : hors du périmètre (« rien d'autre »). Signalé au propriétaire. Correctif probable : `eslint --fix` sur ces 8 paquets. Le paquet `esm-agent-protocol` passe le lint. **RÉSOLU en amont (constaté le 2026-12-02)** : `yarn turbo run lint` passe à **42/42**, code de sortie 0 ; les 7 paquets ont été corrigés par le propriétaire. Plus aucun échec de lint à tolérer : **tout échec de lint est désormais une régression**. |
| I13 | **Publication automatique sur npm : les paquets neufs seraient publiés dès le push.** Le workflow `Release` s'exécute à chaque push sur `main` ; s'il n'y a aucun changeset en attente, il lance `changeset publish`, qui publie **tout paquet non privé dont la version est absente de npm**. Constat : `@egen-civitas/esm-agent-protocol` est déjà sur npm en `0.0.0` (`0.0.0-stage` puis `0.0.0`, créés le 2026-11-30 à 09:36 et 09:40, **avant** ce chantier), donc il n'a pas été republié et le code de F1.1 à F1.4 **n'est pas publié**. Les six paquets de F1.6, en `0.0.0` et absents du registre, auraient été publiés **publiquement et de façon irréversible**, alors que F1.8 prévoit que la PR de release les « crée » en `0.1.0`. | **Décision** (2026-12-01) : les six squelettes sont **`"private": true`** jusqu'à F1.8. Ils sont construits, typés et testés, mais `changeset publish`, `publint`, `attw` et `pack-install` les ignorent. **À F1.8** : retirer `"private": true` de chacun, ajouter le changeset `minor`, vérifier `publint`/`attw`/`pack-install` sur eux, puis fusionner la PR de release. Réversible en une ligne. **À confirmer par le propriétaire** ; s'il préfère des `0.0.0` de réservation, retirer `private` maintenant. **Confirmé et appliqué** : `private` retiré à F1.8, les sept paquets sont publiés en `0.1.0`. **Règle** : tout changement de contrat d'un paquet **déjà publié** exige un changeset, sinon il ne part jamais sur npm. |
| I14 | **La liste des claims signés ne lie pas le contenu de l'ordre.** F2.4 liste `aud`, `sub`, `iat`, `exp`, `jti`, `runId`, `actionId` ; l'architecture ajoute « Ajout proposé : `runId` et `actionId` ». Ni `tool` ni `arguments` n'y figurent. Or le suivi et le type `ToolCallPayload` disent que « le contenu signé fait foi » : avec cette liste, **la signature ne couvre pas ce que l'ordre fait**, seulement son identité et son destinataire. Quiconque peut modifier la trame en transit pourrait changer `tool` ou `arguments` en gardant un `jws` valide. | **Non tranché : à décider avant F2.4**, car cela change ce que le canal vérifie. Le simulateur (F1.7) signe **exactement les claims documentés** et n'invente rien ; `claims` permet déjà d'en ajouter pour tester. **Recommandé** : ajouter à F2.4 une liaison au contenu (soit `tool` et `arguments` parmi les claims, soit une empreinte `argsHash` de `arguments`) et la vérifier. **RÉSOLU (2026-12-02), sur décision du propriétaire** : les claims signés incluent **`tool`, `arguments` et `timeoutMs`**, en plus de `runId` et `actionId` ; en-tête `typ` dédié `egen-agent-call+jwt` ; liste blanche `ES256` ; âge de 120 s, dérive d'horloge de 30 s ; le frontend **exécute les claims signés** et **refuse toute divergence** du message en clair. Contrat dans `esm-agent-protocol` (`signed-call`), émis par le simulateur, décrit au §21.1 et en annexe A. L'ancien canal faisait déjà exécuter le contenu signé (`tool`, `args`, `timeoutMs`) : la liste de F2.4 l'avait perdu. |
| I15 | **Décisions de conception de `AgentChannel` (F2.1)** : la documentation ne donne que le texte de F2.1. | **Décidé** (2026-12-02, sécurité et fiabilité d'abord). (1) Après une coupure inattendue l'état repasse à **`connecting`** (avec la tentative et le délai) ; `closed` seulement par `close()` ou à l'abandon. (2) **Anti-boucle** : le compteur de tentatives ne revient à zéro qu'après une connexion **stable** (10 s) ; sinon un serveur qui accepte puis coupe aussitôt relancerait le recul de zéro, sans fin. (3) **Aucune reconnexion après le code 1008** (violation de politique : un refus d'accès ne se règle pas en insistant), liste réglable. (4) **Aucune file d'attente cachée** : `send` échoue (`NOT_OPEN`) si le canal n'est pas ouvert, car rejouer des messages après une coupure pose des problèmes d'ordre et de doublons, traités plus haut (`run.sync`, F2.7). (5) Taille **en octets**, refusée en entrée (connexion coupée, code 1009, puis rétablie) **et** en sortie, avec la même borne que les validateurs. (6) Tout message reçu prouve que la connexion vit (satisfait le ping en attente). (7) Valeurs par défaut : délai initial 500 ms, plafond 30 s, facteur 2, jitter 0,5, **10 tentatives** (puis `closed`, `max-attempts` : l'application peut rappeler `open()` ; `Infinity` possible), battement 25 s avec réponse sous 10 s, taille 1 Mio. (8) Seules des **enveloppes valides** sont transmises ; le `pong` est traité en interne ; un abonné défaillant est signalé sans casser le canal. |
| I16 | **Décisions de conception de la poignée de main (F2.2)** : la documentation ne donne que le texte de F2.2. | **Décidé** (2026-12-02, sécurité et fiabilité d'abord), consigné dans l'architecture §12.5. (1) Le canal n'est **prêt** qu'après `session.welcome` ; avant, `send` lève `NOT_READY` et tout message applicatif reçu est écarté : aucun module ne parle sur une connexion non négociée. (2) **Intersection** des capacités demandées et retenues : un serveur ne peut pas en imposer. (3) Poignée de main **à chaque ouverture**, avec la dernière session à reprendre ; la session est **effacée à chaque coupure**. (4) **Délai de 5 s** : pas d'attente infinie. (5) **Protocole incompatible : fermeture sans reconnexion** (réessayer ne changera rien). (6) Un welcome invalide coupe et rétablit ; un second welcome est écarté sans toucher à la session. (7) Battement annoncé : jamais au-delà de l'annonce, **plancher d'une seconde** (un serveur ne peut pas faire marteler le client), aucun `ping` avant le welcome. (8) Sans option `session`, le canal se comporte comme en F2.1 : `session.welcome` est remis aux abonnés. (9) Le réglage `session` est validé à la construction par les mêmes validateurs que le serveur. |
| I17 | **Où passe le ticket (F2.3)** : la documentation interdit tout secret dans l'adresse ou les journaux, sans fixer le transport. | **Décidé** (2026-12-14) : **sous-protocole WebSocket** (`egen-agent.v1` puis `egen-agent.ticket.<ticket>`). Aucun message nouveau, et l'accès est refusé avant toute session. Le serveur retient `egen-agent.v1`, ne renvoie jamais le ticket, ferme en 1008. **Le backend doit le respecter** et ne pas journaliser l'en-tête `Sec-WebSocket-Protocol`. |
| I18 | **Sens de `warn` (F2.4)** face à « un ordre invalide n'atteint jamais un outil ». | **Décidé** : `warn` accepte seulement l'**absence** de signature (signalée) ; une signature invalide est refusée. `enforce` exige aussi `runId` et `actionId`. |
| I19 | **Points non précisés de F2.5 à F2.7.** | **Décidé** : `tool.cancel` ne produit pas de réponse (aucun code d'annulation à l'annexe E), sauf si l'outil a tout de même abouti ; exception d'un outil = `VERIFICATION_FAILED` sans détail ; le délai du descripteur est un maximum ; un outil exigeant des droits est refusé sans vérificateur ; un résultat n'est pas envoyé sur une autre session ; `seq` d'un run commence à 1 et se suit sans saut (**à confirmer côté backend**). |
| I20 | **`esm-styleguide` a été retiré du framework** (« l'UI appartient au Core ») : F4.7 et F5.4 le citent encore. | **Décidé** : les jetons `--egen-agent-*` vont dans le thème du framework (`esm-theme`) ; le kit d'interface de F5.4 va dans `packages/ui-kit` du Core, sous `agent/`. |
| I21 | **Le tenant a été retiré** (ADR-21) : le document d'architecture le cite encore (menace T11, journal, visibilité `tenant`). Le protocole n'en contient plus. | **Non réécrit** (hors frontend pour l'essentiel) : à lire comme le périmètre que la Gateway déduit de la session. |
| I22 | **Points non précisés de F3.1.** | **Décidé** (2026-12-14) : une zone `data-agent-forbidden` n'est **pas décrite** (l'agent n'y agit pas) mais `dialogOpen` s'en souvient ; les options d'une liste **native** ne sont pas listées (on choisit par la liste, `ui.select_option`), celles d'une liste construite le sont ; les messages d'état (`status`, `alert`, `log`) et les éléments focalisables sans rôle (`generic`) prennent leur texte pour nom ; dans une zone sensible, le texte devient `name: null` et seule l'étiquette d'un champ reste ; `route` = chemin, requête et ancre ; `riskHint` ne reprend que `data-agent-risk` (le classement par heuristique est en F6) ; le plafond de nœuds parcourus est fixe, pas une durée, pour des résultats reproductibles. |
| I23 | **Points non précisés de F3.2.** | **Décidé** (2026-12-14) : `nth` part de **0** ; un critère qui ne trouve rien laisse la place au suivant, mais une `ref` périmée sans autre résultat donne `STALE_REF` (relire l'écran) ; les éléments cachés ne comptent que s'il n'y a **aucun** homonyme visible (`NOT_INTERACTABLE`, `hidden`) ; une recherche coupée par le plafond de nœuds ne donne **jamais** un résultat unique ; `name` et `label` s'égalent, `text` s'inclut, et un nom voisin n'est que **suggéré** ; une zone `data-agent-forbidden` n'est pas explorée (la garde F3.5 reste indépendante) et le texte d'une zone sensible ne se devine pas ; `appId` = `#single-spa-application:<nom>` ou `data-agent-app` ; `frameId` autre que celui du moteur : `TARGET_NOT_FOUND` (le routage entre cadres est à l'hôte, F9) ; les références des candidats viennent d'un instantané enregistré à l'occasion de l'ambiguïté. |
| I24 | **Points non précisés de F3.3.** | **Décidé** (2026-12-14) : la **garde est un port obligatoire** (F3.5 la fournit ; sans elle rien ne part) ; `ui.type` **remplace** par défaut (`clear` vrai) et vérifie le contenu du champ ; le `change` d'un champ saisi part quand on le quitte ; un clic droit émet `contextmenu` puis `auxclick` ; `ui.press_key` agit sur l'élément qui a le focus (pas de cible) et rejoue Tab, Entrée et Espace sur un contrôle, l'envoi du formulaire, l'insertion d'un caractère et le retour arrière, que le navigateur n'exécute pas pour un événement synthétique ; `ui.scroll` défile la zone survolée ou ayant le focus, sinon la page ; `ui.drag` joue le glisser natif si l'élément est `draggable`, sinon un glisser au pointeur ; `ui.upload` ne trouve son champ que par lui-même, son étiquette, `aria-controls` ou son contenu (jamais par voisinage) ; un `ui.wait_for` dure 5 s par défaut, 120 s au plus, et n'accepte que les observations du plan interface ; une cible pas encore actionnable est attendue 3 s ; l'exception d'une page ne remonte jamais dans un résultat ; une interruption lève `AbortError`, qui laisse la page en l'état. **À prévoir pour F3.4** : le navigateur produit des événements `focus` et `scroll` **de confiance** en réaction aux gestes du moteur. |
| I25 | **Points non précisés de F3.4.** | **Décidé** (2026-12-14) : le **défilement** n'est pas observé par ses événements `scroll` (le navigateur en produit pour ses propres raisons : mise en page, ancrage, gestes du moteur) mais par ses causes (molette, toucher, touches) : ce qui rend sans objet la crainte notée en I24 ; trois attributs complètent le contrat de §13.8 : `data-agent-overlay` (affichage du moteur, invisible de la perception, des cibles et du recouvrement), `data-agent-controls` (commandes de l'utilisateur sur l'agent, jamais une reprise en main), `data-agent-volatile` (zone qui change toujours) ; l'échéance de stabilité est de 2 s et le calme de 100 ms par défaut ; à l'échéance l'observateur rend la main **en le disant** ; les sondes d'activité (requêtes en cours) sont **fournies par l'application**, le framework ne s'accroche pas au réseau ; le voile de verrouillage avale les pointeurs sans les compter comme reprise en main, le clavier la déclenche ; une action allée au bout malgré une reprise en main garde son résultat. |
| I26 | **Points non précisés de F3.5.** | **Décidé** (2026-12-30) : la garde refuse aussi d'agir dans `data-agent-controls` (l'agent ne s'approuve pas lui-même) et `data-agent-overlay` ; un mot de passe se reconnaît au type **ou** à `autocomplete` (mot de passe, code à usage unique) ; se déplacer et valider dans ce champ reste permis ; la navigation n'est permise que vers l'origine de la page et les origines **déclarées** par l'application ; 40 gestes par 10 s par défaut, un refus ne compte pas ; un identifiant de fichier n'est ni un chemin ni une adresse (motif réglable) ; les règles d'application ne peuvent qu'**ajouter** des refus. |

---

## 19. Journal de bord

| Date | Événement |
|---|---|
| 2026-11-25 | Ancien document d'étude supprimé ; document d'architecture publié. Tags de sauvegarde posés. |
| 2026-11-25 | Framework : retrait des 7 paquets, du dossier `assistant/` du styleguide, de la capacité embed, des ponts du shell. Release #158 (framework 6.0.0, styleguide 7.0.0, shell 4.0.0, rspack-config 3.0.0, embed 0.4.0). |
| 2026-11-26 | Régression détectée dans le Core (sons d'interface des apps Annuaire, Informations, Sites) : module restitué dans `ui-sound/`. Release #159 (framework 6.1.0, styleguide 7.1.0). |
| 2026-11-26 | Core : retrait de l'ancienne app, des usages, des outils, de la documentation ; `yarn deps:egen` ; lockfile sans aucune trace. |
| 2026-11-29 | Contrôle final : framework 0 occurrence ; Core 1 (texte commercial). Typage 28/28, tests 28/28, build des apps touchées 6/6. Documents d'architecture et de phases mis à jour (noms « agent », ancienne implémentation en `[ARCHIVE]`). |
| 2026-11-29 | Tout est poussé sur `main` des deux dépôts. CI du Core verte (E2E, Build & verify, CodeQL, documentation). F0 validée. Voir §20 pour la reprise. |
| 2026-11-30 | Reprise : dépôts resynchronisés (Core `7a5451a6`, framework `170036e`). Écart du contrôle F0.13 constaté et expliqué (I5). **F1.1 faite** : paquet `esm-agent-protocol` (framework `5d59c1d`). |
| 2026-11-30 | **F1.2 faite** : 20 messages typés, `ERROR_CODES` (34 codes) comparé à l'annexe E (framework `c5a7c4e`). Enveloppe corrigée (`ts` en millisecondes). Points I6 et I7 consignés. |
| 2026-11-30 | **F1.3 faite** : 5 validateurs, couverture 100 %, contrôles négatifs (framework `fcd71a9`). Annexe A corrigée (`visualEquivalent` accepte `null` ; bloc `Envelope`). Points I8 et I9 consignés ; I3 clos. |
| 2026-11-30 | **F1.4 faite** : fixtures des annexes B, C, D, E extraites par script, plan du run S4, 288 tests, 7 contrôles négatifs (framework `eafae8c`). Annexe B corrigée (`description`). Points I10 et I11 consignés. |
| 2026-11-30 | **F1.5 faite** : contrôle de nommage à la racine des deux dépôts, branché sur les deux CI (framework `4e0db91`, Core `8bec8ae8`). |
| 2026-12-01 | **Incident CI** : la CI du framework échoue sur `4e0db91` (« Run tests »). Cause : un test de **`esm-framework`** (`extension-config.test.tsx`) dépasse son délai de 5 s ; ce n'est pas un test de ce chantier, mais **seul le paquet `esm-agent-protocol` avait été validé avant le push, pas tout le dépôt**. Corrigé par le propriétaire (`460de15`). **Règle ajoutée** : avant tout push, rejouer toute la suite (§20.6). Suite complète rejouée sur `bcb4181` : build 36/36, tests 34/34, typage 29/29, scripts racine verts ; lint : I12. |
| 2026-12-01 | **F1.6 faite** : six squelettes, privés jusqu'à F1.8 (I13), suite complète verte, hors la dette de lint I12 (framework `107393a`). |
| 2026-12-01 | **F1.7 faite** : simulateur de canal, faux navigateur, faux connecteurs, 85 tests, suite complète verte hors I12 (framework `87b7a3f`). Réserve de sécurité I14 consignée. |
| 2026-12-02 | **F1.8 côté dépôt** : paquets non privés, changeset `minor` ; PR de release #196 ouverte avec les sept paquets en `0.1.0` ; **publication en attente de la décision du propriétaire** (framework `7b19390`). |
| 2026-12-02 | **F1.8 vérifiée, phase F1 terminée** : les sept paquets `esm-agent-*` sont sur npm en `0.1.0` (PR de release fusionnée par le propriétaire). |
| 2026-12-02 | **Décisions** : I14 (ordres signés liés au contenu, sur décision du propriétaire), I6 (23 messages), I10 (format des scripts), confirmation de I5, I9, I11, I13. Protocole : module `signed-call`, `validateScript`/`validateTarget`/`validateObservation` ; simulateur : ordres signés selon le contrat, `session.welcome` ; 491 et 104 tests ; suite complète verte hors I12 (framework `f279ea5`). Changeset `minor` en attente de la prochaine PR de release. |
| 2026-12-02 | **F2.1 faite** : `AgentChannel` (framework `d44916f`), 99 tests dont 15 avec de vrais sockets, 10 contrôles négatifs, suite complète verte hors I12. `esm-agent-protocol` et `esm-agent-testing` publiés en `0.2.0` (changeset de la décision I14). Décisions de conception : I15. Piège des plages `^0.x` consigné (§20.5). |
| 2026-12-02 | **F2.2 faite** : poignée de main et négociation (framework `2d5ebb4`) ; canal 160 tests, protocole 529, simulateur 105 ; 12 contrôles négatifs vérifiés ; suite complète verte, **lint 42/42 (I12 résolue en amont)**. Règles ajoutées à l'architecture (§12.5). Décisions : I16. `esm-agent-channel` publié en `0.2.0` (F2.1) ; le changeset de F2.2 est en attente. |
| 2026-12-14 | **F2.3 à F2.7 faites** (framework `ea7f0a7`, `9d34077`, `989b2eb`) ; canal 212 tests ; build 42/42, tests 42/42, typage 39/39, lint 42/42, contrôles racine, `publint`, `attw`, `pack-install` verts. Décisions I17 à I21. |
| 2026-12-14 | **F2.8 faite, phase F2 terminée** : release #242, canal 0.4.0 ; test sensible à la durée corrigé (framework `d60e1e0`). |
| 2026-12-14 | **F3.1 faite** (framework `dd724bf`) : perception `ui.describe`, 40 tests, 16 mutations détectées, build 42/42, tests 42/42, typage, lint, `publint`, `attw`, `pack-install` verts. Décisions I22. |
| 2026-12-14 | **F3.2 faite** (framework `4ca0b68`) : cibles, 49 tests, 28 mutations détectées ; validation complète rejouée sur l'état fusionné (build, tests sans cache, typage, lint, `publint`, `attw`, `pack-install`), CI verte. Décisions I23. |
| 2026-12-14 | **F3.3 faite** (framework `3232a1e`) : onze actionneurs, 200 tests dans le paquet, une soixantaine de mutations détectées ; validation complète rejouée sur l'état fusionné (build, tests sans cache, typage, lint, `publint`, `attw`, `pack-install`). Décisions I24. |
| 2026-12-14 | **F3.4 faite** (framework `a816a8a`) : observateur, 259 tests dans le paquet, mutations détectées ; validation complète rejouée sur l'état fusionné (build, tests sans cache, typage, lint, `publint`, `attw`, `pack-install`). Décisions I25. |
| 2026-12-30 | **F3.5 faite** (framework `e74a25a`) : garde locale, 338 tests dans le paquet ; validation rejouée (build, lint, typage, contrôles, `publint`, `attw`, `pack-install` verts ; tests 41/42 en parallèle, le 42e, `esm-feature-flags`, non touché, a dépassé son délai sous la charge et passe 3 fois sur 3 seul). Décisions I26. |
| 2026-12-14 | **Étapes interactives** : capacité fondamentale de l'Interaction Runtime (architecture §13.13, étape F3.11). Spécification seulement, aucun code. |

---

## 20. Point d'arrêt et reprise

> **À lire en premier quand on reprend.** Cette section dit **exactement** où l'on s'est arrêté et **comment redémarrer** sans rien redécouvrir.

### 20.1 État au 14 décembre 2026

| Élément | État |
|---|---|
| Phases **F0**, **F1**, **F2** | **Terminées.** Canal complet (connexion, session, authentification, ordres signés, modules, répartiteur, liste des outils, reprise des runs). |
| Phase **F3** (moteur d'interaction) | **En cours.** F3.1 à F3.5 faites ; F3.6 à F3.11 à faire. `esm-agent-overlay`, `-runs` et `-guide` sont encore des squelettes vides. |
| `Frontend-esm-framework` `main` | `e74a25a`, poussé. |
| Versions npm | F3.1 à F3.4 publiées (`esm-agent-interaction` **0.5.0**, `-protocol` **1.2.0**, `-channel` et `-testing` **0.4.0**) ; le changeset de F3.5 attend la prochaine release. |
| Étapes interactives (F3.11) | Spécifiées (architecture §13.13), **aucun code**. |

### 20.2 Points ouverts (aucun ne bloque F1)

| # | Point | Qui | Détail |
|---|---|---|---|
| O1 | **F0.16** — dépréciation npm des anciens paquets | Propriétaire npm | `npm deprecate '@egen-civitas/esm-ai-*' "Remplacé par la nouvelle architecture esm-agent-*"`. Impossible depuis l'environnement de travail (pas d'accès npm en écriture). |
| O2 | **F0.17** — phrase d'accroche du pied de page | Propriétaire | `esm-footer-app/translations/en.json` ligne 6, mot « AI ». Seule occurrence restante du Core. À reformuler ou à garder. |
| O5 | **Côté backend** (I17, I19) | Backend d'agents | Ticket en sous-protocole, en-tête non journalisé ; `seq` de run à partir de 1, sans saut. |
| O3 | **Token GitHub** partagé dans la conversation (de nouveau le 2026-12-14) | Propriétaire | À **révoquer** et à remplacer. Il n'est écrit nulle part dans les dépôts. |
| O4 | Branches distantes **non fusionnées**, héritées des sessions précédentes ou d'autres chantiers | Propriétaire | Core : `feat/annuaire-welcome-banner`, `feat/theme-studio`, `backup/primary-nav-pre-rebuild-2026-07-09`. Framework : `feature/ajustement-reforme`, `feature/bascule-tokiforge`, `base/tailwind-sans-carbon`. **Non touchées, ni fusionnées ni supprimées** (aucune n'a été créée pendant ce chantier : tout est fait directement sur `main`). |

### 20.3 Prochaine tâche exacte : F3.6

**Rapporteur et vérification**, dans `esm-agent-interaction`.

1. `git pull --rebase` dans les deux dépôts, `yarn install`, relire les derniers commits amont.
2. Relire F3.6, l'architecture (§13 et §12.6, principe P7) et `ActionResult` dans le protocole.
3. Réutiliser `evaluateObservation` (`src/observation/evaluate.ts`) et `createObserver().waitUntilStable` : ne pas écrire un second évaluateur.
4. Une observation après action rend `{ expected, observed, ok }` ; une valeur sensible n'est jamais rapportée (`masked`).
5. Toute la validation (§20.6, plus `check-no-business-code`, **après le commit** : il ne voit que les fichiers suivis par git) sur l'état fusionné, suivi mis à jour après chaque étape, et **pousser dès que c'est vert** (un environnement de travail réinitialisé perd les commits locaux).

### 20.4 Décisions (toutes tranchées)

| # | Décision | Recommandation |
|---|---|---|
| D-F1 | Validateurs d'exécution : écrits à la main ou bibliothèque de schémas | **À la main**, comme `esm-embed-protocol` : aucune dépendance, messages d'erreur précis. |
| D-F2 | Numéro de version des nouveaux paquets | `0.x` tant que les contrats ne sont pas stabilisés (un changement cassant = version mineure). |
| D-F4 | Décisions ouvertes du chantier (I5, I6, I9, I10, I11, I13, I14) | **Tranchées le 2026-12-02** par le propriétaire (« prends ta recommandation, sécurité et fiabilité d'abord »), voir le tableau du §18. Règle pour la suite : toute décision ouverte se tranche **en faveur de la sécurité et de la fiabilité**, se consigne ici et au §18, et se couvre par un test. |
| D-F3 | Où vit le test de nommage (F1.5) | Recommandé : dans `esm-agent-testing`. **Tranché en F1.5 : à la racine de chaque dépôt** (motif déjà en place, `scripts/` et `tools/`), car ce paquet n'existait pas encore ; déplaçable plus tard. |

### 20.5 Environnement de travail : pièges déjà rencontrés

| Piège | Contournement |
|---|---|
| `yarn` 4.10.3 (celui du dépôt) plante sur WebAssembly avec Node 22 | Utiliser `yarn` **≥ 4.12** : `npm i @yarnpkg/cli-dist@4.12.0` dans un dossier temporaire, puis `node <dossier>/node_modules/@yarnpkg/cli-dist/bin/yarn.js …`. |
| Les tâches de fond sont tuées à la fin d'une commande | Les lancer avec `setsid nohup sh -c '…' &` et suivre un fichier de log. |
| Mémoire limitée (4 Go, 1 cœur) : un build ou typage de tout le Core peut être tué | Limiter : `NODE_OPTIONS=--max-old-space-size=1536` et `--concurrency=2`. |
| Tests d'un paquet qui lit le `dist` d'un paquet voisin : échecs étranges après un `git pull` | **Reconstruire** d'abord : `yarn turbo run build --filter='<paquet>...'`. |
| Hooks `pre-commit` lourds (extraction des traductions) | Normal ; ne pas les contourner pour un commit. **Ne jamais utiliser `--no-verify`** : lancer toute la validation puis pousser normalement. |
| Plusieurs sessions modifient les mêmes fichiers (`package.json`, `yarn.lock`, docs) : conflits au `rebase` | Prendre la version **amont** (`git checkout --ours`, qui désigne l'amont pendant un rebase), puis **réappliquer** ses retraits ; pour les `package.json` des apps, relancer `yarn deps:egen` puis `yarn install`. |
| Publication d'une release | Un push sur `main` avec un changeset fait créer une PR « chore: release packages » ; **la fusionner publie** sur npm. Attendre la CI verte avant de la fusionner. |
| Un paquet interne publié en `0.x` d'un nouveau **minor** (ex. `0.1.0` → `0.2.0`) : les dépendants qui déclarent `^0.1.0` ne sont **plus couverts** (en `0.x`, le `^` ne franchit pas le minor) | Yarn résout alors vers **npm** (l'ancienne version) au lieu du dépôt : tests et contrats faux, sans erreur claire. Après chaque publication, **mettre à jour les plages des dépendants** (`^0.2.0`), relancer `yarn install`, et vérifier que `node_modules/@egen-civitas/<paquet>` est un lien vers `packages/framework/…`. |
| Lire seulement la ligne « Tests passed » d'un résultat de tests | Un **rejet de promesse non géré** (typiquement `void promesse.then(...)` sans gestion d'erreur dans un test) laisse tous les tests verts **mais fait sortir la commande en code 1** : la CI échoue. **Toujours vérifier le code de sortie** (`echo $?`), pas seulement le décompte. Pour observer une promesse qui sera rejetée, passer **les deux** fonctions : `.then(ok, () => undefined)`. |
| Un `git pull --rebase` qui s'arrête sur `DU .changeset/<fichier>` (supprimé en amont, modifié chez soi) | La PR de release a **consommé** (supprimé) le changeset : le distant fait foi. `git rm` le fichier, **recréer le contenu dans un nouveau changeset**, `GIT_EDITOR=true git rebase --continue`, puis **rejouer la validation** : une suite lancée pendant un rebase interrompu porte sur un arbre bancal. |
| `pkill -f 'motif'` dont le motif figure dans sa propre commande | Tue le shell. Écrire le motif avec un crochet : `pkill -f '[f]ull-fw2.sh'` (le motif ne se reconnaît plus lui-même). |
| Un test de reconnexion qui attend le délai initial alors que la connexion précédente n'a pas été **stable** | C'est la protection anti-boucle (I15) : le recul a doublé. Attendre le bon délai (500, puis 1 000, 2 000…) et non un délai fixe. |
| Un contrôle négatif écrit en script qui **ne s'applique pas** (Prettier a reformaté la ligne cherchée) | Le test reste vert et **ne prouve rien**. Toujours `assert old in s` avant de remplacer, afficher « mutation appliquée », et lire le texte réel du fichier formaté. |
| Le shell des commandes est `/bin/sh` : pas de `<( … )`, pas de `{a,b}`, pas de `${PIPESTATUS[0]}` ; un `pkill -f` dont le motif figure dans sa propre commande tue le shell ; une commande dépasse la limite de 300 s si elle boucle sur des `sleep` | Écrire des commandes portables ; vérifier l'état en **une** requête et relancer plutôt que d'attendre en boucle. |
| Lancer `build`, `lint`, `typescript` et `test` dans **une seule** commande turbo | Faux échecs « Failed to resolve import » : `test` ne dépend pas de `build`. Enchaîner les phases dans l'ordre de la CI (§20.6). |
| Un test d'intégration de `esm-framework` expire à 5 s sur un runner lent (vu en CI le 2026-11-30) | Corrigé par le propriétaire (`460de15`, délai Vitest relevé). Si cela revient : ne pas relancer en boucle, **lire le test** et le délai. |
| Le contrôle `no-business-code` du framework refuse des mots métier en français (ex. « catalogue »), même en commentaire | Reformuler. Le lancer avant chaque push (`node scripts/check-no-business-code.mjs`). |
| Le dossier `esm-embed-app` a un test sensible aux versions installées | Si `embed-frame.test.tsx` échoue en local alors que la CI est verte, réaligner `node_modules` (`yarn install`) sur le lockfile amont. |

### 20.6 Contrôles à rejouer à chaque reprise, et **avant chaque push**

**Règle du propriétaire : avant tout push, toute la suite de validation tourne sur l'ensemble du dépôt, pas seulement sur le paquet modifié.** Un test laissé en erreur a déjà fait échouer la CI (journal du 2026-12-01).

```bash
# 1. Base saine. Attendu : framework 2, Core 7, tous expliqués en I5. Toute ligne en plus = régression.
#    (équivalent : node scripts/check-naming.mjs dans le framework, node tools/check-naming.mjs dans le Core)
git grep -nIE '(^|[^A-Za-z0-9])(ai|AI|Ai)([^a-z]|$)|[a-z0-9]AI([A-Z]|[^A-Za-z]|$)|[a-z0-9]Ai[A-Z]' -- . \
  ':!yarn.lock' ':!.yarn' ':!**/CHANGELOG.md' ':!docs/integration-ai' ':!*.png' ':!*.jpg' ':!*.ico'

# 2. Dépendances du Core à jour
yarn deps:egen:check
```

**Suite complète du framework, dans l'ordre de la CI** (une phase après l'autre : la tâche `test` n'a **pas** de dépendance vers `build`, donc tout lancer en une seule commande donne de faux échecs « Failed to resolve import ») :

| Phase | Commande | Attendu au 2026-12-01 |
|---|---|---|
| 1 | `yarn turbo run build --concurrency=2` | 43 tâches vertes (le nombre monte avec les paquets ajoutés, y compris en amont) |
| 2 | `yarn turbo run test --continue --concurrency=2` | 41 tâches vertes |
| 3 | `yarn turbo run typescript --continue --concurrency=2` | 36 tâches vertes |
| 4 | `yarn turbo run lint --continue --concurrency=2` | **42 tâches vertes, code 0** (I12 résolue en amont) : **tout échec de lint est une régression** |
| 5 | `node scripts/check-naming.mjs` puis `node --test scripts/*.test.mjs` | vert |
| 6 | `npm run verify:publint`, `npm run verify:attw`, `node scripts/verify-pack-install.mjs` (ce que `Release` exécute avant de publier) | zéro erreur |

Les compter à chaque fois : un nombre de tâches qui baisse, ou un paquet de plus en échec, est une régression. **Core** : `yarn verify` (contrôles de navigation, carbone, pairs du framework, nommage, puis lint, tests et typage) ; la CI « Egen CI » l'exécute. Lancer ces suites en **tâche de fond** (`setsid nohup`, voir §20.5) et suivre un journal ; ne jamais utiliser `pkill -f` avec un motif présent dans sa propre commande (cela tue le shell).

### 20.7 Où lire quoi

| Besoin | Document et section |
|---|---|
| Pourquoi, comportement du système, règles | `integration-ai-interaction-agent.md` |
| Types de référence (annexe A), exemples de journal et de script (annexes C et D), codes d'erreur (annexe E) | `integration-ai-interaction-agent.md`, §30 |
| Scénarios et critères de validation | `integration-ai-interaction-agent.md`, §25 et §27 |
| Quoi construire, dans quel ordre, comment vérifier | **Ce fichier**, §7 à §16 |
| Noms normatifs | **Ce fichier**, §6 |
| Dernier point atteint | **Ce fichier**, §2 (tableau d'avancement) et §20 |
