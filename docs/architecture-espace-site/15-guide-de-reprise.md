# 15 — Guide de reprise (à lire en PREMIER pour reprendre le travail)

> **MISE À JOUR DU 8 DÉCEMBRE 2026 — lire `16-reforme-de-decembre-divergences-et-decisions.md` d'abord.** Ce guide a été écrit le 2 décembre ; la réforme a changé le point de départ de la phase 3, le cycle de publication et l'emplacement du shell. Les §1, §2 (« Ensuite »), §3 et §4 ci-dessous sont **amendés** ; le reste (principes de tests, pièges) reste valable.
>
> Écrit le **2 décembre 2026**, session saturée. Ce document dit **où l'on s'est arrêté**, **comment reprendre à la tâche près**,
> **comment travailler** (boucle, environnement, push) et **comment écrire chaque test**. Il complète `10-guide-developpeur.md`
> (novice) et `09-strategie-de-tests.md` (matrice). En cas de doute : `14-espaces-et-sites-par-defaut.md` fait foi sur le fond.

## 1. État exact

| Élément | Valeur |
| --- | --- |
| Dépôt Core | `main` à jour (8 décembre : étapes 2.1 à 2.12 et 2.16 faites ; retrait du tenant D34 ; shell et `egen` dans le Core ; `@egen-civitas/ui-kit` a absorbé `esm-styleguide`). Aucune branche non fusionnée. |
| Dépôt framework | `main` à jour ; **framework 8.0.0** (`esm-extensions` 2.7.1, `esm-react-utils` 3.2.0) ; le framework n'a plus ni shell, ni `egen`, ni `esm-styleguide`, ni tenant ; FW-05 **pas encore livré**. |
| Chaîne de vérification | `yarn verify` vert (91/91) ; tests de l'app `esm-spaces-sites-app` : **532** ; tests d'outils (`yarn test:tools`) : **102** |
| Étapes faites | Phase 0 (8/8) · Phase 1 (15/16, **1.15 reste manuelle**) · Phase 2 : **2.1 à 2.11 et 2.16** |
| Point de reprise | **Étape 2.13** puis 2.14, 2.15 (voir §2), ensuite **Phase 3 reconstruite** (`phases/PHASE-03-…`, D35) |

Règles de fond acquises (toutes dans `14`, `11` D24 à D33) : Espace par défaut et Site par défaut **fournis par le système**, noms
dans le `.env` (`EGEN_CTX_DEFAULT_SPACE_NAME`, `EGEN_CTX_DEFAULT_SITE_NAME`, obligatoires dès que le système est actif, **démarrage
refusé sinon**) ; contribution non déclarée = **élément par défaut** (pas « partout ») ; Espace/Site actifs **toujours définis** ;
**aucune structure d'organisation dans le dépôt** (ni code, ni `routes.json`, ni `egen-config.json`).

## 2. Reprise exacte : étapes 2.12 → 2.15

La plupart du code de ces étapes existe déjà (fait avec 2.6 et 2.16). **Il reste surtout des tests et la documentation.**

### 2.12 — Sélecteurs — **FAIT le 7 décembre** (tests 1, 2 et 5 ajoutés ; 3 et 4 déjà couverts)
Déjà en place : sélecteur d'Espace **toujours rendu** si ≥ 1 Espace (D31) ; cascade de sites filtrée par l'Espace actif
(`useSiteRegistry` + `sitesVisibleInSpace`) ; libellés via `useEntityLabel` ; flags `selectors.showSpaces/showSites` lus dans
`ContextSelectorsContent`. **À faire** (fichier : `src/context-selectors/context-selectors.test.tsx`) :
1. Cascade **filtrée par l'Espace** : config avec un site réservé à `espace-a` ; en changeant d'Espace (`setActiveSpace`), l'option disparaît / apparaît.
2. Flag `selectors.showSpaces=false` : pas de `combobox` d'Espace, **mais** les Espaces restent publiés dans le store.
3. Flag `selectors.showSites=false` : pas de cascade, **mais** le registre reste publié (autres apps).
4. Un seul Espace (le défaut) : sélecteur **visible** (déjà couvert : à garder).
5. Retour au « tout ce niveau » dans la cascade : `siteId` = **Site par défaut** (jamais `null`).

### 2.13 — Mode `spaces` : ignorer les sites (reste : test explicite)
Déjà garanti par `ContextGate level="sites"` (le registre n'est jamais lu). **À faire** (`src/kernel/off-mode.acceptance.test.tsx`) :
mode `spaces` avec des sites dans la config ⇒ `getSpacesSitesStore().getState().sites` vide, `siteId` `null`, `levels.sites:false`,
`useExtensionSlotMeta` jamais appelé (partiellement couvert : compléter avec une config contenant des sites).

### 2.14 — Test d'intégration du noyau, sans React (à écrire)
Fichier : `src/kernel/kernel.integration.test.ts`. Scénario (framework mocké comme dans `off-mode.acceptance.test.tsx`) :
déploiement `full` + config de fixtures (`makeConfig()`) + URL `?space=espace-b` → Espace actif `espace-b` ; `setActiveSpace('espace-a')`
→ URL et mémoire à jour **en une seule écriture** ; config mise à jour (renommage) → store mis à jour ; mode `off` → store neutre éteint, URL
intouchée. S'appuyer sur `startContextSystem`, `getContributionContextStore`, `getSpacesSitesStore`.

### 2.15 — Documentation
README de `esm-spaces-sites-app` : sections « Modèle », « Sources de configuration », « Contexte actif », « URL et mémoire », « Contrat des
stores » (voir `04` §3.4). Puis mettre à jour `SUIVI-ESPACE-SITE.md` et clore la phase 2 (critères de sortie de `phases/PHASE-02-…md`).

### Ensuite : phase 3 reconstruite (framework puis Core) — D35
Lire `phases/PHASE-03-moteur-de-filtrage.md` **en entier** (réécrite le 8 décembre). Ordre impératif : 3.1 → 3.5 dans le **framework**
(**pipeline neutre FW-05** : `registerVisibilityPolicy`, `explainVisibility`, `invalidateVisibility`, appliqué aux extensions, pages et modals ;
**aucun mot interdit** — `no-business-code` — ; mocks `mock.tsx` et `mock-jest.tsx` ; changeset ; PR) → **publication par le propriétaire** (PR de release
à fusionner par lui) → `yarn deps:egen` → 3.7 → 3.13 dans le Core (fonction pure et politique `egen-context` dans le **noyau du Core**, navigation qui cesse
de filtrer, administration non filtrée, test d'intégration). Le filtre local `visibleInWorkspace` (`esm-navigation-app`) est **supprimé** quand FW-05 est présent.

## 3. Mise en place de l'environnement (bac à sable de l'assistant)

- **Yarn** : le yarn embarqué plante (WASM). Installer `@yarnpkg/cli-dist@4.10.3` dans `/tmp/yarncli` et créer un wrapper `/usr/local/bin/yarn`
  (`exec node /tmp/yarncli/node_modules/@yarnpkg/cli-dist/bin/yarn.js "$@"`). Puis `yarn install` à la racine de **chaque** dépôt.
- **Dépôts** : `git clone https://x-access-token:<JETON>@github.com/amourgit/{Frontend-esm-core,Frontend-esm-framework}.git` (le jeton est fourni par le
  propriétaire dans la conversation : **ne jamais l'écrire dans un fichier du dépôt**, ni dans le suivi). `git config user.name/email` dans chaque dépôt.
- **Framework** : avant tout test, `yarn turbo run build` complet (sinon faux rouges d'import : `dist` manquants). **Core** : le shell (`packages/shell/esm-app-shell`) et le CLI `egen` sont des paquets du workspace ; construire le shell (`yarn turbo run build --filter=@egen-civitas/esm-app-shell`) avant les tests du CLI `egen` (`develop.integration`). `yarn deps:egen` ignore les paquets du workspace.
- **Ressources** : 4 Go de RAM, **aucun navigateur** : pas de `yarn start` complet (processus tué). Ne jamais `pkill -f "<motif>"` avec un motif présent dans
  sa propre ligne de commande (tue le shell).
- **Processus longs** : toujours détachés (`setsid nohup … > /tmp/x.log 2>&1 < /dev/null &`) puis relire le journal ; ou en **tranches** `timeout 295 …`.

## 4. La boucle de travail, étape par étape (obligatoire)

1. Lire l'étape dans `phases/PHASE-NN-*.md` + les documents qu'elle cite (`14` d'abord).
2. **Écrire les tests d'abord** (ou avec le code) selon §5.
3. Coder le **plus petit** changement qui satisfait l'étape. Pas de refactoring opportuniste ; ne jamais toucher à l'authentification ni à la logique métier d'une autre app.
4. Chaîne **de l'app touchée** : `yarn turbo run lint typescript test build --filter="@egen-civitas/<app>"` (depuis la **racine** ; `yarn lint` dans un dossier d'app échoue).
5. Mettre à jour `SUIVI-ESPACE-SITE.md` (case, commit, notes, pièges, décisions).
6. `git add -A && git commit` (hooks : lint-staged + extraction des traductions ; un hook qui échoue = **pas de commit**, corriger puis recommencer).
7. `git pull --rebase origin main` → `yarn install` (le `yarn.lock` bouge souvent) → **`yarn verify --concurrency=3` en tranches** (`timeout 295`, relancer jusqu'à 91/91 : le cache turbo avance) → `git pull --rebase origin main` → **`git push origin main` immédiatement** (si le hook est tué faute de mémoire, relancer avec `TURBO_CONCURRENCY=1`)
   (le hook pre-push rejoue `yarn verify` : cache chaud = quelques secondes). **Jamais `--no-verify`.**
8. Si le push échoue sur `@egen-civitas/ui-kit#test` (erreur asynchrone « animation canceled ») ou un code 129 : instabilité connue, pas un défaut du chantier ; relancer l'étape 7.
9. Si un commit distant (du propriétaire) casse une autre app : ne corriger que le **minimum**, dans un **commit séparé**, et le consigner dans le suivi.
10. Décisions de conception : les prendre soi-même (préférence du propriétaire), les consigner dans le suivi §6 ; ne demander que sur un vrai blocage.

## 5. Principes de tests — comment les formuler

**Esprit** : un test décrit une **règle du dossier** (pas une implémentation) ; il est écrit en **français lisible** (`describe` = le sujet,
`it` = la règle : « …refuse… », « …conserve… », « …ne lève JAMAIS… »). Chaque règle de `14`, `04` §4, `06` §6 a **au moins un test**.

| Principe | À faire concrètement |
| --- | --- |
| **Fixtures neutres** | `src/test-utils/context-fixtures.ts` (`makeConfig`, `SPACE_A`, `SITE_1`…). Ids `espace-a`, `site-1`. **Jamais** de vocabulaire d'organisation (`intranet`, `direction`, `dsi`…). |
| **Pureté d'abord** | La logique vit dans des fonctions pures de `src/kernel/` ; on les teste **sans React** ni framework. |
| **Tables** | Cas multiples ⇒ `it.each([...])` ; la valeur attendue est **écrite à la main**, jamais calculée par le code testé. |
| **Ne lève jamais** | Toute fonction du noyau est testée avec des entrées absurdes (`null`, nombres, tableaux imbriqués, `__proto__`) : `expect(() => f(x)).not.toThrow()`. |
| **Immutabilité** | `const snapshot = JSON.parse(JSON.stringify(entree)); f(entree); expect(entree).toEqual(snapshot)`. |
| **Idempotence** | Republier la même valeur ne notifie personne : espion sur l'abonné, `expect(listener).not.toHaveBeenCalled()`. |
| **Anti-boucle** | Compter les écritures (`vi.spyOn(history,'replaceState')`) : **une** écriture par changement. |
| **Éteint = rien** | Mode `off` : aucun nœud monté, aucun hook enfant exécuté, aucun `fetch`, store neutre `enabled:false` (modèle : `off-mode.acceptance.test.tsx`). |
| **Mutation vérifiée** | Après avoir écrit un test de garde, **casser volontairement** le code (retirer la garde) : le test doit échouer ; puis restaurer. |
| **Parité** | Deux implémentations d'une même règle (serveur/navigateur) ⇒ un test qui les compare sur une grille (`deployment-parity.test.ts`). |
| **Architecture** | Une règle de structure ⇒ un test qui lit les fichiers (`no-org-structure.architecture.test.ts`, `deployment-single-reader…`). |
| **Pas de réseau, pas d'horloge** | Dates figées ; `fetch` espionné ; `localStorage`/`history` nettoyés dans `beforeEach`/`afterEach`. |

**Outils** : applications → **Vitest** + Testing Library (`*.test.ts(x)` à côté du code) ; outils Node (`tools/*.mjs`) → **`node --test`** (`tools/*.test.mjs`).
**Aides** : `createFrameworkMock()` (+ `vi.mock('@egen-civitas/esm-framework', …)`), `resetTestStores()`, `setContextMode(mode, extra)` /
`clearContextMode()` (posent aussi les noms par défaut obligatoires), `makeConfig()`.
**Règles ESLint qui piègent** : `testing-library/render-result-naming-convention` (déstructurer `render()`/`renderHook()`, ne pas nommer `hook`/`menu` : utiliser `view`),
`no-control-regex` (tester les caractères de contrôle par code de caractère), préférer `.not.toBeInTheDocument()` à `toBeNull()`.

### Gabarits

```ts
// 1. Fonction pure, par table
describe.each([[entreeA, attenduA], [entreeB, attenduB]])('f(%j)', (entree, attendu) => {
  it('…', () => expect(f(entree)).toEqual(attendu));
});

// 2. Ne lève jamais + immutabilité
it.each(absurdes)('entrée absurde %#', (x) => {
  const copie = JSON.parse(JSON.stringify(x ?? null));
  expect(() => f(x)).not.toThrow();
  if (x !== undefined) expect(x).toEqual(copie);
});

// 3. Store + écouteur (relire l'état dans l'écouteur, jamais ses arguments)
const listener = vi.fn();
getSpacesSitesStore().subscribe(listener);
setActiveSpace('espace-a'); setActiveSpace('espace-a');
expect(listener).toHaveBeenCalledTimes(1);

// 4. Éteint = rien (voir off-mode.acceptance.test.tsx)
const { container } = render(<ContextSelectors />);
expect(container).toBeEmptyDOMElement();
expect(useConfig).not.toHaveBeenCalled();

// 5. Outil Node
import { test } from 'node:test'; import assert from 'node:assert/strict';
test('… refuse …', () => assert.deepEqual(validateCtxEnv({ EGEN_CTX_MODE: 'full' }).errors.map(e => e.variable), [...]));
```

## 6. Tests restants, par phase — comment les formuler

| Étape | Tests à écrire (formulation) | Fichier |
| --- | --- | --- |
| 2.12 | « la cascade ne propose que les sites de l'Espace actif » ; « showSpaces=false masque le sélecteur mais publie les Espaces » ; « showSites=false masque la cascade mais publie le registre » ; « tout ce niveau retourne au Site par défaut » | `context-selectors.test.tsx` |
| 2.13 | « mode spaces : aucun site publié, siteId null, registre non lu » | `off-mode.acceptance.test.tsx` |
| 2.14 | scénario de bout en bout sans React (§2) | `kernel/kernel.integration.test.ts` |
| 3.7 | **table de vérité** de `isContributionVisible` (noyau du Core) (≥ 60 lignes, écrite à la main) : ctx absent/éteint/actif × `spaces` (absent, `[]`, `['*']`, hit, miss, legacy `workspaces`, les deux) × `sites` (hit actif, hit ancêtre, miss, `self`/`subtree`) × `requires` × affectation (`key` absente/override partiel/complet/`enabled:false`) ; **non déclaré visible dans le défaut et invisible ailleurs** ; changer `defaults` déplace | framework `esm-extensions/src/contribution-context.test.ts` |
| 3.5 | « le framework n'exporte aucun terme d'organisation » (liste interdite de `02` §4) | framework `visibility-policies.architecture.test.ts` (+ `check-no-business-code` sans hausse de baseline) |
| 3.8–3.12 | navigation : 6 contextes (aucun, Espace A, B, site racine, site enfant, éteint) ; repli local quand FW-05 est absent (`typeof registerVisibilityPolicy !== 'function'`) ; **vraie politique** enregistrée ; réactivité au changement d'Espace/Site | `esm-navigation-app/…integration.test.tsx` |
| 4.2 | `check-nav-routes.mjs` : « refuse une valeur d'Espace/Site autre que `*` dans un `routes.json` » ; forme de `meta` | `tools/check-nav-routes.test.mjs` |
| 4.4–4.7 | affectations : fusion par `contribution`, remplacement partiel, désactivation, publication dans `overrides`, application dans la navigation | `kernel/*.test.ts`, nav |
| 4.9 | « `meta.spaces/sites/sitesScope/requires` d'une app externe traversent la chaîne à l'identique » | `tools/external-apps.test.mjs` |
| 5.x | pages Sites : états vides, site introuvable, deep-link, sections filtrées, **plus aucune donnée en dur** (test qui lit `src/`) | `esm-sites-app` |
| 6.x | **chaque commande** : cas passant + **chaque code d'erreur** (`LOCKED`, `INVALID_ID`, `DUPLICATE_ID`, `NOT_FOUND`, `WOULD_CREATE_CYCLE`, `NOT_EDITABLE_ORIGIN`, `FORBIDDEN`…) ; couches basses **non mutées** ; verrou refusé **dans le noyau** ; écran : clavier de l'arbre, bandeaux | `kernel/commands.test.ts`, `admin/*.test.tsx` |
| 7.x | adaptateurs `memory`/`local`/`http` (succès, 404, 403, 409, réseau coupé, quota) ; export/import aller-retour ; clés dangereuses refusées ; journal borné | `kernel/persistence/*.test.ts` |
| 9–10 | a11y clavier, i18n (mêmes clés fr/en), perf (budget), tests d'architecture `layering` et `no-hardcoded-context` | voir `09` §4 |

## 7. Pièges (résumé ; le détail est dans `SUIVI-ESPACE-SITE.md` §7)

1. `yarn install` après **chaque** pull qui touche `yarn.lock`. 2. Les tables du pont `.env` sont recopiées (shell, develop, serve-prod, types) : le test de dérive les compare ; ajouter une variable = **release du framework avant** toute mise en ligne du Core.
3. Le gabarit du shell est un template **lodash** (pas EJS). 4. i18next sépare les clés par « . » : JSON **imbriqué** pour les clés à points (ou pas de clé). 5. Écouteurs de store : relire l'état.
6. Ne démarrer la synchronisation URL qu'**après** la résolution initiale. 7. Valider les sites de la config en connaissant les sites **déclarés par les apps** (`externalSiteIds`). 8. Prettier : formater **fichier par fichier** (un glob reformate des fichiers voisins).
9. Les noms par défaut sont **obligatoires** dès que `EGEN_CTX_MODE` ≠ `off` (`tools/ctx-env.mjs`, `DeploymentError`) : les tests posent `egenCtxDefaultSpaceName/SiteName` via `setContextMode`.
10. Un commit distant peut casser une autre app : correctif minimal séparé, consigné.

## 8. Commandes utiles

```sh
yarn turbo run lint typescript test build --filter="@egen-civitas/esm-spaces-sites-app"   # chaîne de l'app (depuis la racine)
yarn turbo run test --filter="@egen-civitas/esm-spaces-sites-app" -- src/kernel             # un sous-ensemble
yarn test:tools                                                                     # tests des outils Node
node tools/ctx-env.mjs --dev                                                        # contrôle des EGEN_CTX_* comme `yarn start`
node tools/check-naming.mjs && node tools/check-nav-routes.mjs                      # contrôles du dépôt
yarn deps:egen && yarn deps:egen:check                                              # aligner les versions du framework publié
```
