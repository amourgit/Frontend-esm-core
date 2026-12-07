# 09 — Stratégie de tests

> **Comment formuler concrètement chaque test (principes, gabarits, aides, tests restants par étape) : voir [`15-guide-de-reprise.md`](./15-guide-de-reprise.md) §5 et §6.**

## 1. Pyramide

| Niveau | Outil | Cible | Où |
| --- | --- | --- | --- |
| **Unitaire pur** (le plus nombreux) | Vitest | Fonctions pures : `isContributionVisible`, lecture de l'env, fusion de couches, validation, migrations, commandes d'administration | `kernel/*.test.ts`, framework `esm-extensions` |
| **Composant** | Vitest + Testing Library | Sélecteurs, pages, écrans d'administration, rendu `null` quand éteint | `*.test.tsx` à côté du composant |
| **Intégration d'app** | Vitest | Navigation filtrée de bout en bout (store → helper → items), `routes.json` | `esm-navigation-app`, `routes.test.ts` |
| **Architecture** | Vitest / scripts `tools/*.mjs` | Règles du dossier (aucun nom métier, dépendances, tables de pont synchronisées) | voir §4 |
| **E2E** (léger) | Playwright (`e2e/`) | Parcours : mode off, mode full, création d'un site, filtrage visible | `e2e/specs/` |

Convention du dépôt : `*.test.ts(x)` à côté du code, `describe`/`it` en français lisible, **aucune** dépendance au
réseau ni à l'heure réelle (fixer les dates, `TZ=UTC` déjà posé par les scripts `test`).

## 2. Matrice de tests obligatoires par sujet

### 2.1 Interrupteur (phase 1)
- `readDeployment` : défauts ; chaque variable ; valeur inconnue → défaut + avertissement **unique** ; booléens
  (`false`, `0`, `FALSE`, vide) ; priorité argument > `window`.
- Mode `off` : aucun composant monté, aucun abonnement, store neutre `enabled:false`, **aucun** appel réseau (spy).
- Modes `spaces` et `full` : niveaux corrects dans le store neutre.
- Test de **dérive** des tables de pont (framework + `serve-prod.mjs`).

### 2.2 Visibilité (phase 3) — table de vérité
`isContributionVisible` est testée **par table** : produit cartésien (ctx absent / éteint / actif) × (`spaces` : absent,
`[]`, `['*']`, hit, miss, legacy `workspaces`, les deux) × (`sites` : absent, `['*']`, hit sur site actif, hit sur
ancêtre, miss, `self` vs `subtree`) × (`requires` : absent, `sites`, `spaces`, les deux) × (site actif nul / non nul).
Ajouter la dimension **affectation** (`key` absente / présente sans override / override partiel / override complet / override `enabled:false`).
Chaque ligne a une valeur attendue écrite à la main (pas calculée par le code testé).

### 2.2bis Entités par défaut (phase 2.16)
- Déploiement vide par mode : `off` rien ; `spaces` un Espace actif ; `full` un Espace et un Site actifs ; sélecteurs visibles.
- Invariants : défaut désactivé/inconnu ⇒ repli + issue ; aucun Espace activé ⇒ entité système réactivée.
- Changer le défaut déplace les contributions non déclarées ; renommer l'entité système.
- Aucune structure d'organisation dans le dépôt (`egen-config.json`, `routes.json`, `src/`, traductions).

### 2.3 Noyau (phase 2)
- Fusion de couches : ordre, fusion par `id`, désactivation, sites d'apps vs config, `schemaVersion`.
- Validation : chaque ligne du tableau `06` §6.
- Contexte actif : priorité URL > mémoire > défaut > premier ; espace/site disparu → repli.
- URL : lecture, écriture sans boucle, `popstate`, paramètre renommé.

### 2.4 Administration (phase 6–7)
- Chaque **commande** : cas passant, chaque code d'erreur, effet sur `provide`, entrée de journal, annulation.
- Écran : rendu, parcours clavier de l'arbre, refus en mode verrouillé, bandeau « non persisté ».
- Import/export : aller-retour sans perte, diff, version trop récente.

### 2.4bis Persistance
- Adaptateur `memory` (perd au rechargement : attendu), `local` (clé, préfixe tenant, quota dépassé → message),
  `http` (succès, échec réseau, 401/403, conflit de version).

## 3. Données de test : règles

- **Fixtures neutres** : `espace-a`, `espace-b`, `site-1`, `site-1-1`… Jamais de vocabulaire d'organisation réelle.
- Un fichier de fixtures partagé : `src/test-utils/context-fixtures.ts` (créé en phase 2), réutilisé partout.
- Les tests d'architecture **excluent** explicitement `docs/` et les fichiers de gabarits d'exemple.

## 4. Tests d'architecture (verrous)

| Test | Vérifie | Phase |
| --- | --- | --- |
| `no-hardcoded-context.architecture.test.ts` | Aucun terme interdit (`02` §4) dans `src/**`, `routes.json`, `translations/*.json` (valeurs par défaut) de `esm-spaces-sites-app`, `esm-sites-app`, `esm-navigation-app` | 10 |
| `deployment-single-reader.architecture.test.ts` | `window.egenCtx*` n'est lu que dans `kernel/deployment.ts` | 1 |
| `layering.architecture.test.ts` | `kernel/` n'importe ni React ni `admin/` ; le runtime n'importe jamais `admin/` | 10 |
| `env-bridge-drift.test.ts` | Tables de pont synchronisées (framework + `serve-prod.mjs`) et préfixes publics | 1 |
| `framework-genericity.test.ts` | Le framework n'exporte aucun terme métier nouveau (liste de mots-clés) | 3 |
| `routes-context-meta` (dans `check-nav-routes.mjs`) | Forme des `meta` de contexte (`08` §8) | 4 |

## 5. Définition de « terminé » pour une étape (checklist de PR)

- [ ] Tests de la matrice concernée écrits **avant ou avec** le code, tous verts.
- [ ] `yarn test` du **paquet touché** vert ; `yarn typescript` vert ; `yarn lint` vert.
- [ ] Aucun terme interdit ; aucune valeur métier ; textes en `t('clé', 'défaut')`.
- [ ] Documentation d'étape mise à jour (README du module si le contrat change).
- [ ] `SUIVI-ESPACE-SITE.md` mis à jour (état, commit, décisions, pièges).
- [ ] Le build du paquet est vert (`yarn build` du paquet).
