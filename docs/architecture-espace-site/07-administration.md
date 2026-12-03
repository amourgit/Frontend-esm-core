# 07 — L'espace d'administration

## 1. Rôle

L'administration est **l'interface qui pilote la configuration de structure** (catégorie B, `06`) et, par extension,
les paramètres que les apps rendent éditables. Elle est la réponse à l'exigence « contrôle total depuis le Core ».

Elle n'est **jamais** le canal du déploiement (catégorie A) : elle **affiche** l'interrupteur, le verrou et
l'adaptateur de persistance en lecture seule, avec leur provenance (« défini par l'environnement de déploiement »).

## 2. Emplacement et disponibilité

- **Emplacement v1** : dossier `src/admin/` de `esm-spaces-sites-app` (propriétaire naturel du contexte), **chargé à la
  demande** (import dynamique) : un utilisateur qui n'ouvre jamais l'administration ne télécharge pas son code.
- **Pas une app séparée au départ**, mais code **isolé** (règle de dépendance, `04` §5) pour pouvoir l'extraire.
- **Page** : route `admin/contexte` (nom de route, pas de valeur métier), déclarée dans `routes.json` de l'app.
- **Entrée de navigation** : extension sur `topbar-nav-slot`, `meta.requires` selon le niveau, `privileges` =
  privilège d'administration. Si `administration.spaceId` est renseigné en config, l'entrée porte
  `meta.spaces: [<cet id>]` ; sinon elle est visible dans tous les espaces (pour qui a le privilège).
  Le `routes.json` étant statique, **la valeur de `administration.spaceId` n'est pas écrite dans le fichier** : la
  visibilité par espace de cette entrée est appliquée **à l'exécution** par le composant d'entrée (étape 6.2).
- **Disponibilité** : mode `off` ou `EGEN_CTX_ADMIN=off` → ni page ni entrée (rendent `null`, route « non
  disponible »).
- **Gating** : (1) `privileges` sur l'extension ; (2) **garde dans la page** (jamais la seule cachette de l'entrée) ;
  (3) rappel permanent : « le masquage n'est pas une sécurité ; les droits réels sont appliqués par le serveur ».

## 3. Écrans (cible)

### 3.1 Tableau de bord « État »
- Mode du système (lecture seule, provenance), niveaux actifs, verrou, adaptateur de persistance.
- Compteurs (espaces, sites, contributions inventoriées), **avertissements de validation** (onglet Diagnostic).
- Indicateur **« non persisté »** si l'adaptateur est `memory` et qu'il y a des changements en attente.

### 3.2 Espaces
- **Entité système** : l'Espace par défaut apparaît dans la liste comme les autres (badge « système ») ; on le **renomme**, on le
  réordonne, on peut le désactiver **dès qu'un autre Espace est activé** (invariant `14` §3.2).
- **Définir comme Espace par défaut** : change le pointeur `defaultSpaceId` ; les contributions non déclarées suivent (`14` §4).
- Liste ordonnée : réordonner (glisser-déposer **et** boutons haut/bas au clavier), renommer, sous-titre, icône,
  activer/désactiver, **espace par défaut**, privileges de visibilité.
- Création : formulaire (nom → `id` proposé en slug, modifiable **avant** création, **figé après**).
- Suppression : confirmation ; garde si l'espace contient des sites ou est l'espace par défaut (réaffectation
  proposée) ; règle d'origine (`06` §2.1).

### 3.3 Sites (si niveau `sites` actif)
- Le **Site par défaut** (entité système) existe toujours ; **Définir comme Site par défaut** change `defaultSiteId`.
- **Arborescence** éditable : créer (racine / enfant), renommer, réordonner, **re-parenter**, désactiver, supprimer.
- L'interface **empêche** les cycles (on ne peut pas déposer un nœud dans son propre sous-arbre) : `site-tree.ts`
  les *corrige* après coup, l'UI les *prévient*.
- Champs : `name`, `shortName`, `category`, `description`, `icon`, `order`, **appartenance aux espaces** (multi-choix
  + « tous »).
- Les sites d'origine `app:*` sont **lisibles** et **surchargeables** (copie d'écriture dans la couche modifiable),
  pas éditables « à la source ».

### 3.4 Contributions (inventaire)
- Pour un espace ou un site choisi : liste des entrées de navigation et extensions **déclarées par les apps**, leur
  contexte cible **déclaré** (lecture seule) et leur **affectation** active (éditable). L'administration **n'édite jamais**
  les `meta` d'un `routes.json` : elle écrit des **affectations**, surcouche explicite, réversible, étiquetée par origine
  (risque R3 maîtrisé : une seule déclaration source, une seule surcouche).
- Filtre « visibles dans le contexte X » / « jamais visibles » (détecte les contributions orphelines).

### 3.5 Paramètres
- Édition des réglages de structure non arborescents (`selectors.*`, `sites.route`, `sites.listRoute`,
  `administration.spaceId`, `defaultSpaceId`).
- **Piste de généralisation** (phase 6, étape 6.10) : un formulaire **généré depuis les schémas de configuration**
  (`defineConfigSchema`) de n'importe quelle app, pour offrir un espace de paramétrage commun. Le Core possède déjà
  `esm-implementer-tools-app` : **lire son éditeur de configuration avant** de décider de le réutiliser ou de
  s'en inspirer (ne rien réécrire sans cet inventaire).

### 3.6 Import / Export
- **Export** de la structure (JSON, `schemaVersion` inclus) : téléchargement.
- **Import** : choix du fichier → **prévisualisation du diff** (ajouts / modifications / désactivations) →
  confirmation → application. Import d'une version trop récente refusé avec message clair.

### 3.7 Journal (audit)
- Liste des changements : horodatage ISO 8601, auteur (identifiant de session si disponible), type d'opération,
  cible, avant/après (résumé). Export du journal. Voir phase 7.

## 4. Comportement transversal

| Sujet | Règle |
| --- | --- |
| **Application immédiate** | Chaque changement passe par `provide(config, 'admin-ui')` : effet immédiat via `useConfig`, sans rechargement |
| **Brouillon vs publication** | v1 : application **immédiate** (simple). Un mode « brouillon puis publier » est en horizon (phase 11) |
| **Annuler / rétablir** | Pile d'annulation locale à la session (étape 6.9) |
| **Verrou** | `EGEN_CTX_LOCK=true` → tous les écrans en lecture seule, bandeau explicatif ; **le noyau refuse** aussi toute écriture |
| **Persistance** | Selon l'adaptateur (`memory`, `local`, `http`) ; l'interface **dit toujours** où vont les changements (« conservés sur ce navigateur seulement », « non conservés »…) |
| **Validation** | Les règles de `06` §6 s'appliquent **avant** l'écriture ; une opération invalide est refusée avec un message précis |
| **i18n** | Tous les textes en clés de traduction (`t('clé', 'défaut')`), défauts **neutres** |
| **Accessibilité** | Arbre navigable au clavier, rôles ARIA `tree`/`treeitem`, annonces de changements (voir phase 9) |
| **Aucune valeur en dur** | Les listes (icônes proposées, etc.) viennent de listes blanches existantes, pas de valeurs métier |

## 5. API interne exposée par le noyau à l'administration

L'administration n'écrit **jamais** directement dans les stores. Elle appelle des **commandes** du noyau (pures,
testées) qui valident, écrivent via `provide()`, persistent et journalisent :

```
createSpace(input) · updateSpace(id, patch) · reorderSpaces(ids) · setSpaceEnabled(id, bool) · deleteSpace(id)
createSite(input) · updateSite(id, patch)  · moveSite(id, parentId, index) · setSiteEnabled(id, bool) · deleteSite(id)
setDefaultSpace(id) · updateSettings(patch)
exportConfig() · previewImport(json) · applyImport(json)
undo() · redo()
```

Chaque commande retourne `{ ok: true, change }` ou `{ ok: false, error: { code, message, details } }`
(codes stables : `LOCKED`, `INVALID_ID`, `DUPLICATE_ID`, `NOT_FOUND`, `WOULD_CREATE_CYCLE`, `NOT_EDITABLE_ORIGIN`,
`SCHEMA_TOO_NEW`, `FORBIDDEN`). Les messages utilisateur sont des clés de traduction.
