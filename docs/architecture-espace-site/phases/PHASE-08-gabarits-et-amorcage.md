# Phase 8 — Gabarits et amorçage

> **Objectif** : démarrer vite **sans rien coder en dur** : un gabarit `empty` intégré, des **exemples** copiables, un
> chargeur de gabarit externe, et un écran d'accueil d'administration qui propose de commencer.
> **Dépôt** : Core. **Prérequis** : phases 2 et 6. Corrige l'écart **E10** (`egen-config.example.json`).

---

### Étape 8.1 — Gabarit intégré `empty` et chargeur

- **Où** : `src/presets/index.ts` (+ test).
- **Faire** : `getBuiltinPreset('empty')` renvoie la structure vide de `12` §1. `loadPreset(deployment)` : si
  `bootstrapUrl` défini → `fetch` (**délai 3 s**, taille max 1 Mo, `credentials: 'same-origin'`), **validation**
  (`migrateToCurrent` + `validateRuntimeConfig`) ; sinon si `preset` défini → gabarit intégré **par nom** ; nom inconnu
  → **issue de diagnostic** + structure vide. Toute erreur (réseau, JSON invalide, version future) → structure vide +
  issue ; **jamais** d'exception ni de blocage du démarrage.
- **Tests** : nom connu/inconnu ; URL valide ; URL en erreur ; JSON invalide ; trop gros ; délai dépassé (timers factices).
- **Sécurité** : ne charger que des URL **same-origin** ou dans une liste autorisée de la config de déploiement
  (à défaut : same-origin seulement) ; **aucune exécution** de contenu, JSON uniquement.

### Étape 8.2 — Exemples de gabarits dans le dépôt

- **Où** : `config/presets/` (nouveau dossier, **hors** des paquets applicatifs) :
  `internal-external.json`, `institution-type.json`, `empty.json` (copie documentaire) + `README.md`.
- **Faire** : écrire les fichiers d'après `12` ; `institution-type.json` lie l'espace d'administration par
  `administration.spaceId`. Chaque fichier porte `meta.name` / `meta.description`.
- **Vérifier** : chaque fichier passe `migrateToCurrent` + `validateRuntimeConfig` **sans issue**.

### Étape 8.3 — Test de validité des exemples

- **Où** : `tools/presets.test.mjs` (ou test Vitest de l'app qui lit `../../config/presets`).
- **Faire** : parcourt `config/presets/*.json`, valide chacun, vérifie **l'absence** de nom de personne/identifiant
  opaque (liste noire simple) et l'unicité des `id`.
- **Vérifier** : en cassant un fichier (id dupliqué), le test échoue.

### Étape 8.4 — Corriger `egen-config.example.json`

- **Où** : `egen-config.example.json` (racine du Core).
- **Faire** : ajouter la section `@egen-civitas/esm-spaces-sites-app` avec une structure **neutre et courte** (deux
  espaces `espace-a`/`espace-b`, deux sites) **marquée comme exemple**, en conservant l'existant. Ajouter un
  commentaire de tête dans le README de `config/presets/` expliquant la différence « gabarit » / « config ».
- **Vérifier** : copier le fichier en `egen-config.json` local → le système (mode `full`) affiche ces éléments.
- **Piège** : le format JSON n'a pas de commentaires : l'explication va dans le README, pas dans le fichier.

### Étape 8.5 — Écran d'accueil de l'administration (démarrage assisté)

- **Faire** : quand **aucun espace** n'existe (structure vide), l'onglet État affiche un panneau « Commencer » :
  (a) **créer le premier espace** (formulaire de 6.10) ; (b) **importer** un fichier (7.7) ; (c) rappeler la variable
  `EGEN_CTX_PRESET` / `EGEN_CTX_BOOTSTRAP_URL` pour un amorçage au déploiement. **Aucun** bouton « charger les
  exemples » qui injecterait des libellés d'organisation : les exemples s'**importent** depuis un fichier choisi.
- **Tests** : panneau visible si vide ; masqué sinon ; verrou → lecture seule.

### Étape 8.6 — Préserver le comportement du déploiement de référence

- **Faire** : créer, **dans la configuration de ce déploiement** (pas dans le code), la structure équivalente à
  l'ancien comportement : copier `internal-external` dans `egen-config.json` et y ajouter les **affectations**
  nécessaires (4.8) ; poser `EGEN_CTX_MODE=full` dans son `.env`. Vérifier que la navigation est **identique** à
  l'état d'avant le chantier (comparaison manuelle espace par espace, consignée dans le suivi).
- **Vérifier** : liste « avant/après » des entrées visibles par espace identique.

### Étape 8.7 — Documentation et suivi

- README de `config/presets/` ; mise à jour de `12` si les fichiers ont évolué ; suivi.

## Critères de sortie de la phase 8

- [ ] `empty` intégré ; chargeur externe robuste (jamais bloquant).
- [ ] Exemples validés par test ; aucune donnée personnelle.
- [ ] `egen-config.example.json` corrigé (E10 clos).
- [ ] Déploiement de référence : comportement conservé, par configuration seulement.
