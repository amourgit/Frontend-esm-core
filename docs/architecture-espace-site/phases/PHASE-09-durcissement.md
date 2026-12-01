# Phase 9 — Durcissement : accessibilité, i18n, performance, sécurité, hors-ligne, multi-tenant

> **Objectif** : qualité de production. Chaque étape est **mesurable** (critère chiffré ou test).
> **Dépôt** : Core. **Prérequis** : phases 1 à 8.

---

### Étape 9.1 — Accessibilité

- **Faire** : (a) sélecteurs d'Espace et cascade de sites : rôles/étiquettes ARIA, parcours **clavier complet**
  (ouvrir, flèches, Échap, Entrée), focus visible, annonces `aria-live` lors d'un changement de contexte ;
  (b) arbre d'administration : `role="tree"`, `aria-expanded`, `aria-level`, `aria-selected`, flèches/Home/End ;
  (c) contrastes via les **tokens** du thème (aucune couleur en dur) ; (d) modales : piège de focus (fournies par le
  styleguide — vérifier, ne pas réimplémenter).
- **Vérifier** : tests Testing Library au clavier ; un contrôle `axe` (si l'outil est déjà dans le dépôt — le chercher ;
  sinon contrôle manuel consigné) sans violation critique.

### Étape 9.2 — Internationalisation

- **Faire** : toutes les clés présentes en **fr et en** ; extraction (`yarn extract-translations`) sans clé orpheline ;
  pas de concaténation de chaînes (utiliser les paramètres d'interpolation) ; pluriels corrects (compteurs) ; dates en
  ISO 8601 stockées, **affichées** selon la locale (jamais de format codé).
- **Vérifier** : un test lit `fr.json`/`en.json` et vérifie **mêmes clés**, aucune valeur vide.

### Étape 9.3 — Robustesse (aucun écran cassé)

- **Faire** : `ErrorBoundary` autour de l'administration et des sélecteurs (un composant qui plante ne doit pas faire
  tomber la TopBar) ; états vides, chargement et erreur sur chaque écran ; test de **fuzz** léger de la config
  (entrées aléatoires/absurdes → jamais d'exception non rattrapée, `kernel/` testé avec 1 000 configurations générées).
- **Vérifier** : le test de fuzz est déterministe (graine fixe) et vert.

### Étape 9.4 — Performance

- **Faire** :
  1. **Mesurer** avant d'optimiser : jeu de 2 000 sites sur 8 niveaux ; temps de `mergeLayers`, `validateRuntimeConfig`,
     `ancestorsOf` (mémoïsé), rendu de la cascade, rendu de l'arbre d'administration. Consigner les chiffres dans le suivi.
  2. Objectifs : recalcul complet du noyau **< 50 ms** sur ce jeu ; changement de site actif **< 16 ms** hors rendu ;
     arbre d'administration **virtualisé** au-delà d'un seuil (ex. 300 nœuds visibles).
  3. Sélecteurs de store **fins** (ne re-rendre que ce qui change), `useMemo` sur les listes dérivées.
- **Vérifier** : test de performance « garde-fou » (budget large pour éviter les faux positifs) + chiffres consignés.
- **Piège** : l'optimisation prématurée ; ne rien changer sans mesure.

### Étape 9.5 — Hors-ligne

- **Faire** : l'administration est `offline:false` ; les sélecteurs fonctionnent hors ligne **avec la dernière
  structure connue** (la couche `persisted` locale suffit) ; l'adaptateur `http` en échec réseau ne casse rien
  (statut `error`, changements gardés en mémoire) ; au retour du réseau : **action manuelle** « Réessayer »
  (pas de synchronisation automatique risquée en v1).
- **Vérifier** : test avec réseau simulé coupé ; démarrage hors ligne avec `local` → structure retrouvée.

### Étape 9.6 — Multi-tenant (`EGEN_CTX_TENANT_SCOPED`)

- **Faire** : quand l'option est active, **toutes** les clés de stockage (`egen:ctx:*`) sont préfixées par le tenant
  actif (`egen:ctx:<tenantId>:…`) ; au **changement de tenant** en cours de session : recharger la structure persistée
  du nouveau tenant et recalculer le noyau ; tenant absent → préfixe neutre `_`.
  Lire le tenant par l'API publique du framework (`esm-tenant`), **pas** en lisant `window.egenTenant*`.
- **Tests** : deux tenants successifs ne se mélangent pas ; option inactive → clés non préfixées (compatibilité).

### Étape 9.7 — Revue de sécurité

- **Faire** (cocher une à une, consigner la preuve) :
  - [ ] Aucun `dangerouslySetInnerHTML` ; libellés rendus comme du texte.
  - [ ] Icônes : **liste blanche uniquement** (nom inconnu → icône neutre).
  - [ ] Routes de configuration (`sites.route`, `listRoute`) : schémas `javascript:`/`data:` refusés ; seuls chemins
        relatifs, `${egenSpaBase}` et URL de même origine acceptés.
  - [ ] Import : taille, clés dangereuses (`__proto__`…), version (7.7).
  - [ ] Gabarit externe : same-origin, taille, JSON seul (8.1).
  - [ ] Verrou et privilèges **dans le noyau** (6.3).
  - [ ] Journal : aucun jeton/secret.
  - [ ] `EGEN_CTX_*` : aucune valeur sensible dans la documentation ni les exemples.
  - [ ] Rappel P9 visible dans l'interface.
- **Vérifier** : tests dédiés pour chaque ligne cochable automatiquement.

### Étape 9.8 — Journalisation et télémétrie

- **Faire** : messages console **dédoublonnés**, préfixés `[ctx]`, niveau `warn` pour les dégradations, **jamais** de
  contenu de configuration complet ; aucune télémétrie nouvelle dans ce chantier.

### Étape 9.9 — Cas limites de navigation

- **Faire** : (a) suppression/désactivation du **site actif** → repli sur le premier ancêtre visible sinon `null`,
  avec message discret ; (b) **deep-link** vers un site désactivé ou hors espace → page « introuvable » (5.5) ;
  (c) changement d'espace avec une page ouverte qui n'existe pas dans le nouvel espace → **navigation vers l'accueil
  configuré** (réutiliser le mécanisme existant de la navigation, ne pas en inventer un) ; (d) bouton « Précédent » du
  navigateur cohérent (`replaceState`, 2.8).
- **Tests** : un test par cas.

### Étape 9.10 — Responsive

- **Faire** : sélecteurs et administration utilisables sur mobile/tablette (pas de largeur minimale imposée, pas de
  défilement horizontal de la page) ; l'arbre passe en liste indentée repliable ; vérifier aux largeurs 320, 768, 1280.
- **Vérifier** : captures aux trois largeurs jointes à la revue.

### Étape 9.11 — Suivi

- Cocher ; consigner les chiffres de 9.4 et les preuves de 9.7.

## Critères de sortie de la phase 9

- [ ] Clavier et ARIA validés ; i18n fr/en complète.
- [ ] Budgets de performance tenus (chiffres consignés).
- [ ] Revue de sécurité cochée ligne par ligne.
- [ ] Hors-ligne, multi-tenant et cas limites de navigation testés.
