# Phase 3 — Moteur de filtrage par Espace et par Site (reconstruit sur FW-05 / CO-02)

> **Objectif** : le **Site devient un contexte effectif** (E4) : une contribution peut cibler des Espaces et/ou des Sites, et le
> système filtre — par **une politique du Core** branchée sur un **pipeline neutre du framework** (FW-05). Navigation, pages,
> extensions et modals partagent ainsi la même règle (CO-02).
> **Dépôts** : framework (A) **puis** Core (B). **Prérequis** : phase 2 (store neutre) ; `16-reforme-de-decembre-…` (D35 à D38).
> **Ordre impératif** : 3.1 → 3.5 (framework) → **3.6 publication par le propriétaire** → `yarn deps:egen` → 3.7 → 3.13 (Core).
>
> **Amendement D35 (8 décembre 2026)** : cette phase remplace la version initiale, où le framework recevait les types
> `spaces`/`sites` et `isContributionVisible`. C'est **interdit** : le test `no-business-code` du framework bannit les mots
> *espace* et *site* (cliquet : la baseline ne monte jamais) et ADR-01 dit que le framework ne connaît pas les axes du Core.

---

## Partie A — Framework (FW-05 : un mécanisme neutre, rien d'autre)

**Règle d'or** : **aucun** des mots *plugin, espace, site, catalogue, éditeur, élève, étudiant, patient, concept, lieu, location,
tenant* ne doit apparaître dans le code du framework (identifiants, chaînes, commentaires, JSDoc ; les tests et mocks sont exclus du
contrôle mais restent neutres par principe). Exemples de documentation : `"id-a"`, `"politique-exemple"`.
Tous les changements sont **additifs** : sans politique enregistrée, le comportement actuel est identique.

### Étape 3.1 — Types et registre des politiques

- **Où** : `packages/framework/esm-extensions/src/visibility-policies.ts` (+ `.test.ts`).
- **Faire** :
  1. Types : `VisibilityContext = { key: string; moduleName: string; slotName?: string; meta: unknown; session: Session | null }`,
     `VisibilityDecision = boolean | { visible: boolean; reason?: string }`,
     `VisibilityPolicy = { id: string; order?: number; evaluate(ctx: VisibilityContext): VisibilityDecision }`.
  2. `registerVisibilityPolicy(policy): () => void` — l'identifiant est **unique** (une seconde inscription du même `id` remplace la
     première) ; la fonction retournée désenregistre ; tri par `order` croissant puis par `id` (défaut `order` = 0).
  3. `explainVisibility(key): Array<{ policyId; visible; reason? }>` — résultat de la **dernière évaluation** de la clé (pour les outils
     d'implémentation : « pourquoi cette extension est masquée »).
  4. `invalidateVisibility(): void` — demande une réévaluation : les consommateurs réactifs (`useAssignedExtensions`…) recalculent.
  5. La clé d'une extension est `<moduleName>/<nom>` (même clé que les affectations du Core) ; la calculer par une petite fonction
     interne tant que FW-04 (`getExtensionKey`) n'est pas livré.
- **Règles d'évaluation** : **synchrone**, **ET logique** (une seule politique qui refuse masque), **échec fermé** (une politique qui lève
  une exception masque et journalise une fois), arrêt à la première politique qui refuse (la raison de celle-ci est retenue).
- **Tests (table)** : aucune politique → visible ; une ou plusieurs ; ordre ; remplacement par `id` ; désenregistrement ; exception ;
  `reason` conservée ; `invalidateVisibility` notifie.

### Étape 3.2 — Application aux extensions

- **Où** : `esm-extensions/src/extensions.ts`, dans `getAssignedExtensionsFromSlotData` (après les règles existantes : privilèges,
  expression d'affichage, drapeau, hors ligne), juste avant `extensions.push(...)`.
- **Faire** : appeler le pipeline avec `{ key, moduleName: extension.moduleName, slotName, meta: extension.meta, session }` ; une
  extension refusée n'est pas ajoutée. Brancher `invalidateVisibility` sur le recalcul des slots (le store interne notifie).
- **Vérifier** : `useAssignedExtensions` et `useExtensionSlotMeta` (qui en dépend) **filtrent** sans autre modification ; tests
  existants du paquet verts.

### Étape 3.3 — Pages et modals

- **Où** : `esm-routes` (`wrapPageActivityFn` et l'enregistrement des modals ; **chercher** les définitions exactes avant de coder).
- **Faire** : faire passer pages et modals par le même pipeline (clé = `<moduleName>/<nom>`, `meta` = métadonnées de la définition).
- **Piège** : ne pas changer le cycle de vie single-spa ; seulement la décision d'activité.

### Étape 3.4 — Exports publics, mocks, détection

- **Où** : `esm-extensions/src/public.ts`, point d'agrégation de `esm-framework`, **`esm-framework/mock.tsx` et `mock-jest.tsx`**.
- **Faire** : exporter types et fonctions ; **ajouter aux deux mocks** des versions factices (`registerVisibilityPolicy: vi.fn(() => () => {})`,
  `explainVisibility: vi.fn(() => [])`, `invalidateVisibility: vi.fn()`) — sinon **tous** les tests des apps du Core qui importent le mock
  cassent. Annoncer la capacité (`hasCapability('visibility-policies')` si le mécanisme existe, sinon test d'existence de la fonction).

### Étape 3.5 — Généricité, performance

- **Tests** : (1) `node scripts/check-no-business-code.mjs` **sans** hausse de baseline ; (2) test d'architecture qui lit
  `visibility-policies.ts` et échoue si un mot interdit y figure (vérifier en en ajoutant un volontairement) ; (3) charge : 200
  extensions × 5 politiques < 16 ms par slot.

### Étape 3.6 — Publier le framework

- **Faire** : changeset `minor` (`esm-extensions`, `esm-routes`, `esm-framework`) ; PR ; fusion ; PR de release **fusionnée par le
  propriétaire** ; publication. Dans le Core : `yarn deps:egen` + `yarn deps:egen:check` + commit du `yarn.lock`.
- **Vérifier** : dans le Core, `import { registerVisibilityPolicy } from '@egen-civitas/esm-framework'` compile.

---

## Partie B — Core (la politique et ses consommateurs)

### Étape 3.7 — Le contrat de contexte dans le noyau

- **Où** : `esm-spaces-sites-app/src/kernel/contribution-context.ts` (+ test).
- **Faire** : y garder **types, constante `egen-contribution-context` et fonction pure** `isContributionVisible(meta, ctx, key?)`
  (algorithme de `04` §4, appartenance **par défaut**, surcouche des affectations si `key`). Exposer les **types seuls** pour les apps
  (export de types ; aucun couplage d'exécution).
- **Tests (table, `09` §2.2)** : au moins 60 lignes écrites à la main — ctx absent/éteint/actif × espaces × sites (site actif, ancêtre,
  hors périmètre, `self`/`subtree`) × `requires` ; non déclaré visible **seulement** dans l'Espace/Site par défaut ; `'*'` partout ;
  changer `defaults` déplace les non-déclarés ; mode `spaces` ignore l'axe Sites ; aucune mutation de `meta` ; ne lève jamais.
  Couverture de branches de la fonction : 100 %.

### Étape 3.8 — La politique du Core (CO-02)

- **Où** : `esm-spaces-sites-app/src/kernel/visibility-policy.ts` (+ test), appelée depuis le démarrage du noyau (`boot.ts`).
- **Faire** : si le système est actif (mode ≠ `off`), enregistrer **une** politique `egen-context` (ordre fixe documenté) qui évalue
  `isContributionVisible(meta, ctx, key)` et renvoie `{ visible, reason }` (raison lisible : « hors de l'Espace actif », « site hors
  sous-arbre »…) ; **s'abonner** au store neutre et appeler `invalidateVisibility()` à chaque changement (Espace, Site, affectations) ;
  **désenregistrer** au passage en `off` et à l'arrêt. Si `registerVisibilityPolicy` est absent (framework ancien) : ne rien faire et
  journaliser une fois — la navigation garde alors son filtre local (3.9).
- **Tests** : éteint = aucun enregistrement ; actif = un enregistrement ; changement d'Espace → une invalidation ; bascule `off` →
  désenregistrement ; raison fournie ; politique qui lit un ctx absurde ne lève pas.

### Étape 3.9 — La navigation cesse de filtrer

- **Où** : `esm-navigation-app/src/utils/buildNavItemsFromSlot.ts` (+ test), `src/hooks/useSlotNavEntries.ts`.
- **Faire** : le pipeline filtrant déjà les entrées assignées, **supprimer** `visibleInWorkspace` quand la capacité FW-05 est présente ;
  conserver le **repli local** (espaces seuls + `workspaces`) uniquement si FW-05 est absent. Section sans entrée visible : masquée
  (comportement actuel). Ne **pas** modifier l'ordre, le regroupement ni le rendu.
- **Tests** : entrée ciblant un site visible/invisible, sous-arbre, `self`, `requires:['sites']` en mode `spaces`, mode éteint (tout
  visible), repli local (simuler l'absence de FW-05).

### Étape 3.10 — Réactivité

- **Faire** : test composant : la navigation **se reconstruit** quand l'Espace actif change et quand le Site actif change (mettre à jour
  le store neutre, observer le DOM). Sélectionner seulement `active`, `ancestors`, `levels` pour éviter les rendus inutiles.

### Étape 3.11 — Fil d'Ariane, consommateurs, administration non filtrée (D38)

- **Faire** : (1) fil d'Ariane : aucune entrée **hors contexte** ; consigner le constat. (2) Inventaire :
  `grep -rn "useExtensionSlotMeta\|useAssignedExtensions\|ExtensionSlot" packages/apps --include=*.tsx -l` ; pour chaque app qui **liste**
  des contributions (accueil, lanceur, accès rapide, panneau latéral…) : « filtrée automatiquement » **ou** « doit voir tout » (justifier) ;
  tableau « app / liste / décision / raison » dans le suivi. (3) **Accès non filtré pour l'administration** : spécifier et fournir (côté
  framework, **sans mot métier**) la lecture des contributions enregistrées sans pipeline, ou l'exemption explicite d'un slot ; test.
- **Vérifier** : chaque ligne du tableau a une décision écrite ; l'administration (phases 5 et 6) voit toutes les contributions.

### Étape 3.12 — Test d'intégration bout en bout

- **Où** : `esm-navigation-app/src/navigation.context.integration.test.tsx`.
- **Faire** : store neutre alimenté (fixtures) → entrées déclarées avec diverses `meta` → navigation attendue pour 6 contextes (aucun,
  Espace A, Espace B, site racine, site enfant, mode éteint), **avec la vraie politique** enregistrée.

### Étape 3.13 — Documentation et suivi

- README de `esm-navigation-app` (règle de visibilité : portée par le pipeline), `docs/guide-montage-apps-rails-zones.md` (section
  « contexte »), README de `esm-spaces-sites-app` (politique), suivi.

## Critères de sortie de la phase 3

- [ ] FW-05 livré, **neutre** (test 3.5), publié ; mocks à jour (tous les tests d'apps passent).
- [ ] Une seule politique du Core, éteinte = rien, réactive, désenregistrable.
- [ ] `isContributionVisible` testé par table, 100 % de branches, dans le noyau du Core.
- [ ] Navigation filtrée par Espace **et** Site via le pipeline, avec repli si FW-05 absent (testé).
- [ ] Tableau des consommateurs (3.11) renseigné ; administration non filtrée.
