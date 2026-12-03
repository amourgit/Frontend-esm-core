# Phase 3 — Moteur de filtrage par Espace et par Site

> **Objectif** : le **Site devient un contexte effectif** (E4) : une contribution peut cibler des Espaces et/ou des
> Sites, et le système filtre — via une **fonction pure du framework** consommée par la navigation et par tout composant.
> **Dépôts** : framework (A) **puis** Core (B). **Prérequis** : phase 2 (store neutre) ; phase 1.8 (cycle de publication connu).
> **Ordre impératif** : 3.1 → 3.6 (framework) → **3.6 publication** → 3.7 → 3.13 (Core).

---

## Partie A — Framework (mécanismes génériques uniquement)

### Étape 3.1 — Types de contribution

- **Où** : `framework/packages/framework/esm-extensions/src/nav-entry.ts` (type `NavEntryMeta`, ~ligne 17) ; créer
  `esm-extensions/src/contribution-context.ts` pour les types **génériques**.
- **Faire** :
  1. `ContributionContextMeta` : `{ spaces?: string[]; workspaces?: string[] /* @deprecated */; sites?: string[];
     sitesScope?: 'self'|'subtree'; requires?: Array<'spaces'|'sites'> }`.
  2. `ContributionContext` (`04` §3.4, **y compris `overrides`**) et `CONTRIBUTION_CONTEXT_STORE = 'egen-contribution-context'`.
  3. `NavEntryMeta` **étend** `ContributionContextMeta` (ses champs actuels restent ; `workspaces` marqué
     `@deprecated` avec renvoi vers `spaces`).
  4. Étendre `isNavEntryMeta` (validation) **de façon additive** : `spaces`/`sites` doivent être des tableaux de
     chaînes s'ils sont présents ; `sitesScope` ∈ {`self`,`subtree`} ; `requires` ⊂ {`spaces`,`sites`}.
- **Vérifier** : tests existants de `nav-entry` verts + nouveaux cas de validation (valides, invalides).
- **Piège** : **n'écrire aucun exemple métier** dans la JSDoc (utiliser `"id-espace"`).

### Étape 3.2 — `isContributionVisible` (la fonction pure)

- **Où** : `esm-extensions/src/contribution-context.ts` + `contribution-context.test.ts`.
- **Faire** : implémenter **exactement** l'algorithme de `04` §4 (appartenance **par défaut** : une contribution non déclarée est dans l'élément
  par défaut de l'axe, `14` §4) :
  `isContributionVisible(meta: ContributionContextMeta, ctx?: ContributionContext, key?: string): boolean`
  (le 3ᵉ paramètre active la surcouche des affectations, étape 0 de l'algorithme ; sans `key`, pas d'affectation).
  Réécrire `isNavEntryInWorkspace(meta, id)` comme **cas particulier** (même résultat qu'avant sur tous les cas
  existants) pour ne casser personne ; lire `spaces` puis `workspaces`.
- **Tests (table, `09` §2.2)** — le store de test porte `defaults` ; **cas clés** : non déclaré visible dans l'Espace/Site par défaut et
  **invisible** ailleurs ; `'*'` visible partout ; changer `defaults` déplace les contributions non déclarées ; mode `spaces` ignore l'axe Sites.
  Écrire le tableau **à la main** avec la valeur attendue pour chaque combinaison
  (≥ 60 lignes) : ctx absent/éteint/actif × spaces × sites (hit site actif, hit ancêtre, miss, `self`/`subtree`) ×
  requires × site actif nul. Ajouter : « aucune mutation de `meta` », « `meta` vide → visible », « tableaux vides ».
- **Vérifier** : couverture de branches de la fonction à 100 % (`yarn coverage` du paquet).

### Étape 3.3 — Lecture du contexte (getter + hook)

- **Où** : getter dans `esm-extensions` (pas de React) ; hook dans le paquet des hooks React du framework
  (`esm-react-utils` — **vérifier** qu'il dépend déjà de `esm-extensions`/`esm-state`, sinon placer le hook dans le
  paquet qui expose déjà `useStore`).
- **Faire** : `getContributionContext(): ContributionContext` (valeur par défaut **éteinte** si le store n'existe
  pas encore) ; `useContributionContext(): ContributionContext` (via `useStore`). Fournir aussi
  `useIsContributionVisible(meta)` (combinaison pratique, mémoïsée).
- **Tests** : sans store → éteint ; store modifié → le hook se met à jour (Testing Library).

### Étape 3.4 — Exports publics et mocks

- **Où** : `esm-extensions/src/public.ts`, `esm-framework/src/index.ts` (ou le point d'agrégation — chercher où
  `isNavEntryInWorkspace` est exporté et **faire pareil**), `esm-framework/mock.tsx` et `mock-jest.tsx` (qui
  contiennent déjà `NavEntryMeta`).
- **Faire** : exporter types, constante, `isContributionVisible`, getter, hooks ; **ajouter aux deux mocks** des
  versions factices (`isContributionVisible: vi.fn(() => true)`, `useContributionContext` renvoyant l'état éteint),
  sinon **tous** les tests des apps du Core qui importent le mock casseront.
- **Vérifier** : `yarn workspace @egen-civitas/esm-framework test` et typecheck verts.
- **Piège** : oublier un des **deux** mocks (`mock.tsx`, `mock-jest.tsx`).

### Étape 3.5 — Test de généricité du framework

- **Où** : `esm-extensions/src/genericity.architecture.test.ts`.
- **Faire** : lire les fichiers `contribution-context*.ts` et `nav-entry.ts` et échouer s'ils contiennent un terme de
  la liste interdite (`02` §4) ou le nom d'une organisation/d'un produit (hors préfixes techniques `egen`).
- **Vérifier** : en ajoutant volontairement un mot interdit, le test échoue.

### Étape 3.6 — Publier le framework

- **Faire** : changeset `minor` (`esm-extensions`, `esm-react-utils`, `esm-framework`) ; PR ; fusion ; PR de
  release ; publication ; dans le Core `yarn deps:egen` + `yarn deps:egen:check` + commit du `yarn.lock`.
- **Vérifier** : dans le Core, `import { isContributionVisible } from '@egen-civitas/esm-framework'` compile.

---

## Partie B — Core (consommation)

### Étape 3.7 — Le noyau utilise le contrat du framework

- **Où** : `src/kernel/contribution-context.ts`.
- **Faire** : remplacer la copie locale (1.13) du type et de la constante par les **imports du framework**.
  Pour tolérer un shell/framework plus ancien : si l'import vaut `undefined` à l'exécution, **retomber** sur la
  constante locale `'egen-contribution-context'` (même valeur) ; le **type** n'a pas besoin de repli (compilation).
- **Tests** : les tests de 1.13/2.10 passent inchangés.

### Étape 3.8 — La navigation filtre par Espace **et** Site

- **Où** : `packages/apps/esm-navigation-app/src/utils/buildNavItemsFromSlot.ts` (+ `.test.ts`),
  `src/hooks/useSlotNavEntries.ts` et les composants qui appellent `buildNavItemsFromSlot` (chercher les appelants).
- **Faire** :
  1. Changer la signature en `buildNavItemsFromSlot(entries, context, t)` où `context` est un `ContributionContext`
     (ou `{ spaceId, siteId }` converti). **Conserver** une surcharge/adaptateur pour l'ancien appel
     `(entries, workspaceId, t)` tant que des tests/appelants l'utilisent, puis les migrer.
  2. Remplacer `visibleInWorkspace(...)` par `isContributionVisible(entry.meta, ctx)` **avec repli local** identique
     au pattern existant : si `typeof isContributionVisible !== 'function'` (shell pré-compilé ancien), appliquer
     une copie locale **minimale** de la règle (espaces seuls + `workspaces`) plutôt que planter.
  3. Section sans entrée visible : masquée (comportement actuel conservé).
  4. Les appelants lisent `useContributionContext()` (réactif).
- **Tests** : adapter les tests existants ; ajouter : entrée ciblant un site visible/invisible, sous-arbre, `self`,
  `requires:['sites']` en mode `spaces`, mode éteint (tout visible), repli local (simuler l'absence du helper).
- **Piège** : ne **pas** modifier l'ordre, le regroupement ni le rendu des sections — seulement la décision de
  visibilité.

### Étape 3.9 — Réactivité

- **Faire** : vérifier par un test composant que la navigation **se reconstruit** quand l'Espace actif change et quand
  le Site actif change (mettre à jour le store neutre dans le test, observer le DOM).
- **Piège** : mémoïser sur `ctx` entier provoque des rendus inutiles ; sélectionner seulement
  `active`, `ancestors`, `levels`.

### Étape 3.10 — Fil d'Ariane

- **Où** : `esm-navigation-app` (le fil d'Ariane affiche la chaîne de sites).
- **Faire** : vérifier que le fil n'affiche pas d'entrées **hors contexte** ; si c'est le cas, appliquer la même
  règle. Consigner le constat dans le suivi même si rien n'est à changer.

### Étape 3.11 — Inventaire des autres consommateurs de contributions

- **Faire** : `grep -rn "useExtensionSlotMeta\|useExtensionSlot\|ExtensionSlot" packages/apps --include=*.tsx -l` ;
  pour chaque app qui **liste** des contributions (accueil, lanceur d'apps, accès rapide, panneau latéral), décider :
  *filtrer* (appliquer `useIsContributionVisible`) ou *ne pas filtrer* (justifier). Consigner un tableau
  « app / liste / décision / raison » dans le suivi. **Ne pas** toucher la logique métier de ces apps : ajouter
  seulement l'appel de filtre là où la décision est « filtrer ».
- **Vérifier** : chaque ligne du tableau a une décision écrite.

### Étape 3.12 — Test d'intégration bout en bout

- **Où** : `esm-navigation-app/src/navigation.context.integration.test.tsx`.
- **Faire** : store neutre alimenté (espaces/sites de fixtures) → entrées déclarées avec diverses `meta` → nav
  attendue pour 6 contextes (aucun, espace A, espace B, site racine, site enfant, mode éteint).

### Étape 3.13 — Documentation et suivi

- Mettre à jour le README de `esm-navigation-app` (règle de visibilité), `docs/guide-montage-apps-rails-zones.md`
  (une section « contexte »), et le suivi.

## Critères de sortie de la phase 3

- [ ] `isContributionVisible` publié, testé par table, 100 % de branches, **générique** (test 3.5).
- [ ] Navigation filtrée par Espace **et** Site, avec repli sur shell ancien (testé).
- [ ] Mocks du framework à jour : tous les tests des apps passent.
- [ ] Tableau des consommateurs (3.11) renseigné.
