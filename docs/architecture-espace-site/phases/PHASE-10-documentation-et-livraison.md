# Phase 10 — Documentation, tests d'architecture, release, migration

> **Objectif** : livrer proprement et **verrouiller** les règles par des tests. **Dépôt** : Core (+ note framework).
> **Prérequis** : phases 1 à 9.

---

### Étape 10.1 — Refonte du README de `esm-spaces-sites-app`

- **Faire** : sections : Pourquoi / **Activation** (modes, variables) / Modèle / Sources de configuration (priorités) /
  Contexte actif / URL / Contrat des stores / Administration / Persistance / Dépannage / Tests. Chaque section renvoie au
  document correspondant de `docs/architecture-espace-site/` (pas de duplication longue).
- **Vérifier** : un lecteur extérieur déploie en mode `full` avec un espace et un site **en suivant le README seul**
  (essai à blanc consigné).

### Étape 10.2 — Guides

- **Faire** : finaliser `docs/guide-contexte-org.md` (équipes d'apps) ; ajouter à
  `docs/guide-montage-apps-rails-zones.md` une section « Contexte » ; ajouter `13-contrat-persistance-http.md` à
  l'index du `00-LISEZ-MOI.md`.

### Étape 10.3 — Schéma des routes

- **Faire** : si le dépôt contient le schéma `routes.schema.json` (chercher `routes.schema`), y ajouter les clés
  `meta.spaces`, `meta.sites`, `meta.sitesScope`, `meta.requires` (types et énumérations) ; sinon consigner « schéma
  externe : à faire côté framework » et ouvrir une tâche framework.
- **Vérifier** : un `routes.json` invalide (`sitesScope:"x"`) est signalé par le schéma/outil.

### Étape 10.4 — Test d'architecture « aucune valeur en dur »

- **Où** : `packages/apps/esm-spaces-sites-app/src/architecture/no-hardcoded-context.architecture.test.ts`
  (et équivalent léger dans `esm-sites-app` et `esm-navigation-app`).
- **Faire** : lire récursivement `src/**/*.{ts,tsx,json}`, `translations/*.json` **et `egen-config.json` du Core** (aucun Espace ni Site d'organisation) (hors `*.test.*` et fixtures
  nommées explicitement) ; échouer sur tout terme de `02` §4 : `intranet`, `extranet`, `personnel`, `direction`,
  `dsi`, `drh`, `srv-`, noms de personnes connus de la liste noire du test. Chaque exception est une **entrée
  nommée** dans une liste d'autorisation du test, **avec justification**.
- **Vérifier** : en ajoutant « intranet » dans un fichier, le test échoue.

### Étape 10.5 — Test d'architecture « dépendances »

- **Faire** : `layering.architecture.test.ts` : (a) `kernel/**` n'importe ni `react` ni `../admin` ni le framework
  (sauf types) ; (b) rien hors `admin/` n'importe `admin/` autrement que par `import()` dynamique ; (c) un seul lecteur
  de `window.egenCtx*` (1.14) ; (d) aucun import d'une autre app du Core.

### Étape 10.6 — Test E2E léger

- **Où** : `e2e/specs/context.spec.ts` (Playwright ; lire un spec existant pour la structure).
- **Faire** : parcours en `full` avec une config de test : choisir un espace → la navigation change ; choisir un site →
  l'URL contient le site ; administration : créer un site → il apparaît dans la cascade. Parcours en `off` : aucun
  sélecteur. (Si l'E2E exige un backend indisponible — cf. état connu du dépôt — consigner et **ne pas** bloquer la
  livraison : les tests d'intégration composants couvrent déjà le fond.)

### Étape 10.7 — Migration et compatibilité

- **Faire** : (a) mettre à jour `example.env` (déjà amorcé en 1.10) avec la note **« défaut OFF : poser
  `EGEN_CTX_MODE=full` pour retrouver les sélecteurs »** ; (b) poser `EGEN_CTX_MODE=full` dans l'`.env` local et la
  configuration de déploiement du Core de référence ; (c) rédiger `docs/architecture-espace-site/MIGRATION.md`
  (avant/après, variables, valeurs par défaut retirées, comment retrouver l'ancien comportement) ; (d) changeset/entrée de
  CHANGELOG pour **chaque** paquet touché ; (e) vérifier que `yarn deps:egen:check` est vert.
- **Vérifier** : un déploiement de test mis à jour **sans** lire le code retrouve l'état antérieur en suivant
  `MIGRATION.md` uniquement.

### Étape 10.8 — Check-list de livraison

- [ ] `yarn turbo run test build typescript lint` verts sur les paquets touchés (et `yarn turbo run build` global vert).
- [ ] Framework publié et Core aligné (`yarn deps:egen:check`).
- [ ] Tests d'architecture (10.4, 10.5, dérive 1.7, généricité 3.5, routes 4.2) verts.
- [ ] Mode `off` vérifié à la main **et** par test.
- [ ] Documentation à jour ; suivi à jour ; `MIGRATION.md` publié.
- [ ] Push sur `main` (Core) ; release framework terminée.

### Étape 10.9 — Clôture et retour d'expérience

- **Faire** : `docs/architecture-espace-site/20-cloture-et-retour-d-experience.md` (modèle : `docs/integration-apps/20-…`) :
  ce qui a été livré, ce qui a changé par rapport au plan (avec raison), dettes restantes, pistes (phase 11).

## Critères de sortie de la phase 10

- [ ] Règles du dossier verrouillées par tests ; documentation complète ; migration documentée ; livraison vérifiée.
