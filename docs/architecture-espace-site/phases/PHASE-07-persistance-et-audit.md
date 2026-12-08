# Phase 7 — Persistance, import/export, audit

> **Objectif** : les changements d'administration **survivent** (selon l'adaptateur choisi par l'exploitant), sont
> **exportables/importables** et **tracés**. Le noyau reste indépendant du moyen de stockage (port + adaptateurs).
> **Dépôt** : Core. **Prérequis** : phase 6. **Rappel** : `provide()` est en mémoire (E12).

---

### Étape 7.1 — Le port de persistance

- **Où** : `src/kernel/persistence/port.ts`.
- **Faire** : définir l'interface
  ```ts
  interface PersistencePort {
    readonly kind: 'memory' | 'local' | 'http';
    readonly durability: 'none' | 'browser' | 'server';   // pour les bandeaux
    load(): Promise<{ config: unknown; version?: string } | null>;
    save(config: unknown, expectedVersion?: string): Promise<{ version?: string }>;
    clear(): Promise<void>;
  }
  ```
  et une fabrique `createPersistence(deployment, deps)` qui choisit l'adaptateur selon `deployment.persist`.
  Erreurs typées : `PersistenceError { code: 'QUOTA'|'NETWORK'|'FORBIDDEN'|'CONFLICT'|'INVALID'|'UNAVAILABLE' }`.
- **Tests** : la fabrique choisit le bon adaptateur ; `http` sans URL → mémoire (déjà géré en 1.11).

### Étape 7.2 — Adaptateur `memory`

- **Faire** : stocke dans une variable ; `durability:'none'` ; sert de **double de test** pour toute la suite.
- **Tests** : aller-retour ; `clear`.

### Étape 7.3 — Adaptateur `local`

- **Faire** : `localStorage`, clé `egen:ctx:config` (jamais préfixée, D34) ; contenu =
  JSON **avec** `schemaVersion` ; `durability:'browser'` ; `QUOTA` sur dépassement ; indisponible (navigation privée) →
  `UNAVAILABLE` et **repli mémoire** avec bandeau.
- **Tests** : clé unique ; JSON corrompu → `INVALID` + ignoré (on repart de la couche de config, pas de
  plantage) ; quota simulé.
- **Rappel affiché** : « visible seulement sur ce navigateur » — c'est le **bandeau** (6.8), pas une option cachée.

### Étape 7.4 — Lecture de la couche `persisted` au démarrage

- **Où** : `src/kernel/boot.ts`.
- **Faire** : après la config runtime, `persistence.load()` → `migrateToCurrent` → couche `persisted` (au-dessus de
  `config`, au-dessous de la couche `admin` de session). `SCHEMA_TOO_NEW` → **ignorer la couche**, issue de diagnostic.
  Aucune attente bloquante au-delà d'un **délai** (ex. 3 s) : au-delà, démarrer sans cette couche et l'appliquer à son
  arrivée (recalcul idempotent).
- **Tests** : couche présente → appliquée ; version future → ignorée + issue ; lenteur → démarrage non bloqué.

### Étape 7.5 — Chemin d'écriture et statut

- **Faire** : après chaque commande réussie : **sauvegarde différée** (anti-rebond ~500 ms) de la couche modifiable
  complète ; statut publié dans un store `egen-ctx-persistence` : `idle | pending | saved | error(code)` ; l'interface
  l'affiche. Échec → **les changements restent appliqués en mémoire**, le bandeau passe en erreur avec **Réessayer**.
- **Tests** : anti-rebond (une seule sauvegarde pour une rafale) ; erreur puis réessai ; **jamais** de perte de la
  mémoire en cas d'échec.

### Étape 7.6 — Contrat et adaptateur `http`

- **Où** : `docs/architecture-espace-site/13-contrat-persistance-http.md` (nouveau, **à écrire dans cette étape**) puis
  `src/kernel/persistence/http.ts`.
- **Contrat proposé (D21)** : `GET {url}` → `200 { schemaVersion, config, version }` ou `404` (rien de stocké) ;
  `PUT {url}` avec en-tête `If-Match: <version>` et corps `{ schemaVersion, config }` → `200 { version }`,
  `409` (conflit : renvoie l'état serveur), `403` (non autorisé), `413`, `422` (invalide). Authentification : **la
  session existante** (utiliser le client HTTP central du framework, `esm-api`, qui ajoute déjà les en-têtes nécessaires
  (plus d'en-tête de tenant : D34) et gère l'URL d'API absolue des cibles natives — **lire son API avant** ; ne **pas** écrire un `fetch` nu).
- **Conflit** : sur `409`, **ne pas écraser** : proposer « recharger l'état serveur » ou « réappliquer mes changements
  par-dessus » (fusion par couches puis nouvelle écriture).
- **Tests** : succès ; 404 ; 403 ; 409 + stratégie ; réseau coupé ; l'adaptateur est testé contre un faux serveur local.
- **Piège** : le contrat est une **proposition** destinée à l'équipe backend ; le noter dans le suivi (D21 ouverte tant
  qu'elle n'est pas validée) ; l'implémentation reste **inactive** sans `EGEN_CTX_PERSIST=http`.

### Étape 7.7 — Export / import avec prévisualisation du diff

- **Où** : `kernel/export-import.ts` + écran « Import/Export » (phase 6, coque).
- **Faire** : `exportConfig()` → JSON (`schemaVersion`, couche modifiable **et** option « structure fusionnée » ;
  jamais de secret) ; `previewImport(json)` → `{ added[], modified[], disabled[], ignored[], errors[] }` ;
  `applyImport(json)` (commande standard : verrou, validation, journal, annulable).
  **Sécurité** : taille maximale (ex. 1 Mo), `JSON.parse` dans `try/catch`, **ignorer** `__proto__`/`constructor`/
  `prototype` à tous les niveaux, `schemaVersion` trop récente → refus.
- **Tests** : aller-retour sans perte ; diff exact ; fichier trop gros ; clés dangereuses ; version future ; import
  annulable.

### Étape 7.8 — Journal d'audit

- **Où** : `kernel/audit.ts` + écran « Journal ».
- **Faire** : chaque `Change` (6.3) est ajouté au journal : `{ id, at ISO 8601, actor (identifiant de session si
  disponible, sinon 'inconnu'), op, target, before, after (résumés bornés) }`. Journal **borné** (ex. 500 entrées,
  les plus anciennes sont roulées) et **persisté** avec la config (même adaptateur, clé distincte). Export CSV/JSON.
  Avec l'adaptateur `http` : envoyer aussi les entrées (champ `audit` du `PUT`, à confirmer avec le backend).
- **Tests** : une entrée par commande ; borne ; export ; acteur absent.
- **Piège** : ne **jamais** journaliser de jeton ou de donnée de session au-delà d'un identifiant.

### Étape 7.9 — Réinitialisation maîtrisée

- **Faire** : action « Revenir à la configuration de déploiement » (efface la couche `persisted` **après
  confirmation** par modale du `ui-kit`) ; désactivée si verrouillé.
- **Tests** : effacement → structure = gabarit + config ; journalisé.

### Étape 7.10 — Suivi

- Cocher ; consigner D21 ; consigner la taille typique d'un export de 200 sites (mesure) pour la phase 9.

## Critères de sortie de la phase 7

- [ ] Adaptateurs `memory`/`local` complets ; `http` implémenté contre le contrat, **inactif par défaut**.
- [ ] Changements conservés selon l'adaptateur ; échec de sauvegarde sans perte en mémoire ; bandeaux exacts.
- [ ] Export/import avec diff, sécurisé et annulable ; journal borné et exportable.
- [ ] `13-contrat-persistance-http.md` publié pour l'équipe backend.
