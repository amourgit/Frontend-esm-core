# Phase 6 — Espace d'administration

> **Objectif** : l'organisation **pilote tout** (espaces, sites, affectations, réglages) depuis une interface, sans
> toucher au code. Les écrans appellent des **commandes** du noyau ; rien n'écrit directement dans un store.
> **Dépôt** : Core (`esm-spaces-sites-app/src/admin/` + `src/kernel/commands.ts`). **Prérequis** : phases 2, 3, 4
> (affectations). La **persistance** est la phase 7 : ici les changements s'appliquent **en mémoire** et l'interface le dit.
> **Règles de l'interface** : modales et composants de base **de `@egen-civitas/ui-kit`** (le styleguide du framework a été retiré : D39) ; **ne pas construire de modales maison**. Styles selon la convention de l'app (Tailwind/SCSS : lire ce
> que fait déjà l'app, ne pas mélanger).

---

## Partie A — Le noyau d'abord (commandes), l'interface ensuite

### Étape 6.1 — Inventaire de l'existant réutilisable

- **Faire** :
  1. Lire `packages/apps/esm-implementer-tools-app` : comment l'éditeur de configuration lit/écrit (`provide`,
     schéma, gating) ; noter ce qui est réutilisable.
  2. Lister dans `packages/ui-kit` (qui a absorbé `esm-styleguide`) : modales, tables, arbres, onglets, formulaires, notifications.
  3. Lire comment `privileges` est évalué (chercher `userHasAccess` ou équivalent dans `esm-framework`/`esm-react-utils`).
- **Consigner** dans le suivi : « composants retenus » et la décision **D20** (réutiliser l'éditeur générique de
  paramètres : oui/non, avec raison). **Ne rien créer** qui existe déjà.
- **Piège** : ne pas supposer l'API de gating ; la lire.

### Étape 6.2 — Squelette : route, entrée de navigation, chargement différé, gating

- **Où** : `src/routes.json`, `src/index.ts`, `src/admin/` (nouveau).
- **Faire** :
  1. Page `admin/contexte` (composant `adminPage`, `getAsyncLifecycle(() => import('./admin/admin.page'))`,
     `online:true`, `offline:false`).
  2. Entrée de navigation sur `topbar-nav-slot` : `labelKey`, `requires:["spaces"]`, `privileges: ["context.admin"]`
     (valeur **par défaut** ; le privilège **effectif** vient de `EGEN_CTX_ADMIN_PRIVILEGE` — voir ci-dessous).
  3. **Garde de page** (`AdminGuard`) : (a) `deployment.adminEnabled` sinon « non disponible » ; (b) privilège effectif
     (lu dans `deployment`, **pas** dans le `routes.json`, car statique) ; (c) sinon message « accès refusé ».
  4. Visibilité par espace de l'entrée : si `administration.spaceId` est défini, l'entrée n'est montrée que dans cet
     espace — appliquée **à l'exécution** par le composant d'entrée (rend `null` sinon) ; le `routes.json` ne contient
     **aucun** `id` d'espace.
- **Tests** : mode `off` → ni page ni entrée ; sans privilège → accès refusé ; avec → rendu ; `adminEnabled=false`.
- **Vérifier** : en mode `off`, le bundle de l'admin **n'est pas téléchargé** (le chargement est différé).
- **Piège** : le privilège dans `routes.json` est statique ; la **vraie** décision est la garde de page.

### Étape 6.3 — `kernel/commands.ts` : commandes sur les Espaces

- **Où** : `src/kernel/commands.ts` + `commands.test.ts`.
- **Faire** : implémenter `createSpace`, `updateSpace`, `reorderSpaces`, `setSpaceEnabled`, `deleteSpace`,
  `setDefaultSpace` (`07` §5). Chaque commande :
  1. vérifie **verrou** (`LOCKED`) et **privilège** (`FORBIDDEN`) ;
  2. valide (`INVALID_ID`, `DUPLICATE_ID`, `NOT_FOUND`) ;
  3. calcule la **nouvelle couche modifiable** (couche `admin`) — jamais en modifiant les autres couches ;
  4. applique via `provide(…, 'admin-ui')` puis recalcul du noyau (idempotent) ;
  5. renvoie `{ ok:true, change }` (objet `Change` : `{ id, at (ISO 8601), op, target, before, after }`) ou
     `{ ok:false, error:{ code, message, details } }`.
  `deleteSpace` : si l'élément vient d'une couche **basse** (`preset`/`config`), écrire `enabled:false` (D13) et
  renvoyer `change.kind='disabled'` ; refuser si l'espace est l'espace par défaut sans réaffectation
  (`DEFAULT_SPACE_IN_USE`) ; signaler les sites qui ne seraient plus visibles nulle part (`details`).
- **Tests** : par commande, cas passant + **chaque** code d'erreur ; l'effet exact sur la couche admin ; les couches
  basses **non mutées** ; verrou ; idempotence.

### Étape 6.4 — Commandes sur les Sites

- **Faire** : `createSite`, `updateSite`, `moveSite(id, parentId, index)`, `setSiteEnabled`, `deleteSite`.
  `moveSite` : **refuse** un déplacement dans son propre sous-arbre (`WOULD_CREATE_CYCLE`) ; `deleteSite` : refuse si
  le site a des enfants (`HAS_CHILDREN`) sauf option `{ reparent: 'root' | <id> }` explicite ; un site `app:*` ne
  s'édite pas à la source : `updateSite` crée une **surcharge** dans la couche admin (`NOT_EDITABLE_ORIGIN` n'est
  levé que pour la suppression d'un élément d'app).
- **Tests** : cycle (direct et indirect), re-parentage, réordonnancement (valeur `order` recalculée proprement : pas
  de trous ni de doublons parmi les frères), suppression avec enfants, surcharge d'un site d'app.

### Étape 6.5 — Commandes sur les réglages et les affectations

- **Faire** : `updateSettings(patch)` (clés autorisées seulement : `selectors.*`, `sites.route`, `sites.listRoute`,
  `administration.spaceId`, `defaultSpaceId`) ; `setAssignment(contribution, patch)` / `removeAssignment(contribution)`.
  Les clés de **déploiement** (catégorie A) sont **refusées** (`NOT_EDITABLE_SETTING`).
- **Tests** : clé non autorisée ; validation des routes (`${egenSpaBase}` accepté, protocole `javascript:` **refusé**
  — sécurité) ; affectation.

### Étape 6.6 — Annuler / rétablir

- **Où** : `src/kernel/history.ts`.
- **Faire** : pile d'annulation **de session** (taille bornée, ex. 50) sur la couche admin : `undo()`/`redo()`
  rejouent l'état précédent/suivant **via les mêmes validations** ; une nouvelle commande vide la pile « rétablir ».
- **Tests** : enchaînements ; borne ; undo après import.

### Étape 6.7 — Verrou et diagnostic exposés à l'interface

- **Faire** : un hook `useAdminState()` : `{ deployment (lecture seule), locked, persistenceStatus, issues, canEdit }`.
- **Tests** : verrou → `canEdit:false` **et** toute commande renvoie `LOCKED` (les deux, jamais l'un sans l'autre).

---

## Partie B — Les écrans

### Étape 6.8 — Coque de l'administration

- **Faire** : onglets **État**, **Espaces**, **Sites** (si niveau actif), **Contributions**, **Paramètres**,
  **Import/Export** (phase 7), **Journal** (phase 7). Bandeaux permanents : (1) « non conservé » / « conservé sur ce
  navigateur seulement » selon l'adaptateur ; (2) « verrouillé par l'environnement de déploiement » le cas échéant ;
  (3) « le masquage n'est pas une sécurité : les droits réels sont appliqués par le serveur ». Textes en
  `t('clé','défaut')`.
- **Tests** : bandeaux selon l'état ; onglets selon les niveaux.

### Étape 6.9 — Écran « État / Diagnostic »

- **Faire** : tableau lecture seule du déploiement (mode, niveaux, verrou, adaptateur — avec mention « défini par
  l'environnement de déploiement ») ; compteurs ; **liste des `Issue`** (sévérité, cible, message traduit, lien vers
  l'élément concerné) ; **références orphelines** des affectations (espace/site inconnu).
- **Tests** : rendu des issues ; lien d'élément.

### Étape 6.10 — Écran « Espaces »

- **Faire** : liste ordonnée ; **action « Définir comme Espace par défaut »** (écrit `defaultSpaceId` ; les contributions non
  déclarées suivent, `14` §4) ; renommer l'**entité système** comme toute autre ; réordonner **au clavier** (boutons haut/bas) **et** par glisser-déposer ; formulaire de
  création (nom → `id` proposé en slug **modifiable avant** création, figé après) ; édition (nom, sous-titre, icône
  depuis la liste blanche, activer/désactiver, privilèges de visibilité) ; espace par défaut ; suppression avec
  modale du `ui-kit` et message précis selon l'erreur de commande.
- **Tests** : création, doublon d'id, renommage, réordonnancement au clavier, suppression refusée (espace par
  défaut), mode verrouillé (champs désactivés).

### Étape 6.11 — Écran « Sites » (arbre)

- **Faire** : **action « Définir comme Site par défaut »** (`defaultSiteId`) ; arbre éditable (rôles ARIA `tree`/`treeitem`, flèches/Entrée/Espace) : créer racine/enfant, renommer,
  re-parenter (déplacement **refusé visuellement** dans son propre sous-arbre), activer/désactiver, supprimer ;
  panneau de détails (nom, sigle, catégorie, description, icône, ordre, **appartenance aux espaces** : « tous » ou
  sélection multiple). Badge d'origine (`config`, `app:<nom>`…).
- **Tests** : navigation clavier, création d'un enfant, déplacement interdit, appartenance, site d'app → surcharge.

### Étape 6.12 — Écran « Contributions » (inventaire + affectations)

- **Faire** : lister les entrées de navigation et extensions des slots connus (via `useExtensionSlotMeta` sur
  `topbar-nav-slot`, `site-section-slot`, et la liste des slots **configurable**), avec : app, clé, `meta` déclarée
  par l'app (**lecture seule**), **affectation active** (éditable), résultat « visible dans… ». Filtres : par espace,
  par site, « jamais visible » (orphelines). Éditer = `setAssignment` / `removeAssignment`.
  **On n'édite jamais le `routes.json` d'une app** (R3).
- **Tests** : affecter une contribution → elle apparaît dans la navigation d'un espace de test ; retirer → revient à la
  déclaration de l'app.

### Étape 6.13 — Écran « Paramètres »

- **Faire** : formulaire des réglages de structure (5.5) ; **si D20 = oui** : intégrer l'éditeur générique de
  configuration pour exposer aussi les schémas d'autres apps (en lecture/écriture selon privilège), sinon consigner
  « horizon » dans la phase 11.
- **Tests** : validation d'une route dangereuse ; sauvegarde → effet immédiat.

### Étape 6.14 — Internationalisation

- **Faire** : toutes les clés dans `translations/fr.json` et `en.json` ; extraire avec `yarn extract-translations` ;
  aucun texte en dur ; défauts **neutres**.

### Étape 6.15 — Tests d'ensemble

- **Faire** : un test de **parcours** sans réseau : démarrer en `full` avec fixtures → créer un espace et un site →
  affecter une contribution → la navigation reflète → annuler → retour à l'état initial ; puis `LOCK=true` → tout refusé.

### Étape 6.16 — Suivi

- Cocher ; consigner D20 ; ajouter au suivi la liste des captures d'écran à fournir en revue (à prendre par le
  développeur, hors dépôt).

## Critères de sortie de la phase 6

- [ ] Toutes les commandes testées (cas passants + chaque code d'erreur) ; verrou et privilège appliqués **dans le noyau**.
- [ ] Écrans État, Espaces, Sites, Contributions, Paramètres opérationnels, accessibles au clavier.
- [ ] Aucune modale maison ; aucune valeur métier ; textes traduits.
- [ ] Mode `off` : aucune trace de l'administration (ni entrée, ni bundle chargé).
