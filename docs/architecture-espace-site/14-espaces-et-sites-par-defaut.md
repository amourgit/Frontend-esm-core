# 14 — Espace par défaut et Site par défaut (règle d'amorçage)

> **Ce document fait foi** sur le démarrage d'un déploiement vide. Il **prime** sur toute phrase des autres documents
> qui parlerait d'une structure « vide », de « zéro espace » ou d'une contribution « visible partout » par défaut.
> Origine : consigne du propriétaire du produit (2 décembre 2026) — *les Espaces et les Sites se créent par configuration,
> rien n'est codé en dur, pas même des données ; au déploiement il n'y a que l'Espace par défaut et le Site par défaut.*

## 1. Le principe

À l'instant du déploiement, **rien n'est configuré** : aucune structure propre à l'organisation n'existe, ni dans le code,
ni dans les fichiers du dépôt. Le système fournit seulement deux **entités techniques** :

- l'**Espace par défaut** (dès que le système de contexte est actif) ;
- le **Site par défaut** (en mode `full` uniquement).

**Toutes les apps y sont rattachées** tant que l'organisation n'a rien décidé d'autre. Ensuite, **tout** se pilote à chaud
depuis l'interface d'administration : renommer ces entités, en créer d'autres, **changer lequel est le défaut**, affecter
les apps. Aucun redéploiement.

## 2. Ce qu'on voit à chaque mode, à un déploiement vide

| Mode | Ce qui existe | Où sont les apps | Sélecteurs |
| --- | --- | --- | --- |
| `off` | Rien. Le système n'existe pas. | **Toutes visibles, naturellement**, sans aucun filtre | Aucun |
| `spaces` | L'Espace par défaut | Toutes dans l'Espace par défaut | Sélecteur d'Espace (un seul choix, mais **visible** : on sait où l'on est) |
| `full` | L'Espace par défaut **et** le Site par défaut | Toutes dans l'Espace par défaut **et** le Site par défaut | Sélecteur d'Espace + cascade de Sites |

## 3. Les entités par défaut

| Propriété | Valeur | Pourquoi |
| --- | --- | --- |
| Nature | **Système** (`origin: 'system'`), couche la plus basse de la structure | Ce sont de vraies entrées du registre : on les renomme, les réordonne, les désactive comme les autres |
| Identifiant | `default` (constante technique, **non métier**) pour l'Espace et pour le Site | Un identifiant stable est nécessaire ; il ne nomme rien d'une organisation |
| Nom affiché | **Fourni par le déploiement** : `EGEN_CTX_DEFAULT_SPACE_NAME` / `EGEN_CTX_DEFAULT_SITE_NAME`, dans le `.env` du Core | Le code ne porte **aucun** libellé ; le nom de départ est choisi par l'exploitant ; **renommable à chaud** depuis l'administration |
| Appartenance | Le Site par défaut appartient à **tous** les Espaces (`['*']`), à la racine | Il est disponible dans tout Espace |
| Variable de déploiement | `EGEN_CTX_DEFAULT_SPACE` (déjà existante) : **désigne** l'Espace par défaut (un `id`) ; vide = l'Espace système | Le Core, par son `.env`, peut pointer d'emblée un Espace défini dans sa configuration |

### 3.1 Changer le défaut

Le défaut est un **pointeur**, pas un identifiant figé : `defaultSpaceId` et `defaultSiteId`, résolus du plus bas au plus haut :

```
 système (`default`)  <  EGEN_CTX_DEFAULT_SPACE (Espace seulement)  <  configuration  <  couche persistée  <  administration
```

Quand l'organisation pointe un autre Espace par défaut, **les apps rattachées « par défaut » le suivent** (voir §4). L'entité
système n'est pas supprimée pour autant : elle devient un Espace ordinaire (renommable, désactivable).

### 3.2 Invariants (garantis par la validation, jamais par l'interface seule)

1. En mode ≠ `off`, il existe **au moins un Espace activé** ; en mode `full`, **au moins un Site activé**.
2. `defaultSpaceId` désigne toujours un Espace **existant et activé** ; sinon : repli sur le premier Espace activé, avec un
   avertissement de diagnostic. S'il n'en reste aucun, l'entité système est **réactivée** (`NO_ENABLED_SPACE`).
3. Idem pour `defaultSiteId` et les Sites (`NO_ENABLED_SITE`).
4. L'Espace actif est **toujours défini** en mode ≠ `off` (jamais « aucun »). Le Site actif l'est toujours en mode `full`.

### 3.3 Les noms par défaut sont OBLIGATOIRES — sinon le serveur refuse de démarrer (D33)

| Mode | Variables exigées |
| --- | --- |
| `off` (ou absent) | aucune |
| `spaces` | `EGEN_CTX_DEFAULT_SPACE_NAME` |
| `full` | `EGEN_CTX_DEFAULT_SPACE_NAME` **et** `EGEN_CTX_DEFAULT_SITE_NAME` |

- **Règles d'un nom** : non vide après `trim`, 80 caractères au maximum, ni caractère de contrôle ni `<` `>` (le nom est injecté dans
  une page HTML par le pont du shell : on le contraint plutôt que de compter sur l'échappement).
- **Qui refuse** (deux lignes de défense, une seule règle — un test de **parité** les verrouille) :
  1. **le serveur** : `tools/ctx-env.mjs`, exécuté par `yarn start` (développement) et au démarrage de `tools/serve-prod.mjs`
     (production). Code de sortie 1 et un rapport qui dit **quelle variable**, **pourquoi**, **la valeur lue**, **quoi définir**,
     **où** la définir et **comment désactiver** le système (`EGEN_CTX_MODE=off`) ;
  2. **l'application** : `startContextSystem` lève `DeploymentError` avec le même contenu (protège un déploiement lancé par un autre
     chemin que `yarn start`).
- Un réglage `EGEN_CTX_*` **fourni mais invalide** (mode inconnu, identifiant, privilège, paramètre d'URL, persistance, URL de
  persistance dangereuse ou portant des identifiants) refuse aussi le démarrage : jamais corrigé en silence quand le système est actif.
  Les booléens ambigus ne donnent qu'un avertissement.
- **Sécurité** : ces variables sont **publiques** (servies au navigateur) : jamais de secret ; l'URL de persistance ne doit pas
  contenir d'identifiants.

## 4. Appartenance par défaut des contributions (règle D27)

Une contribution (entrée de navigation, extension, page) **sans déclaration** sur un axe appartient à l'**élément par défaut**
de cet axe — **pas à tous**.

| Déclaration de l'app | Axe Espaces | Axe Sites (mode `full`) |
| --- | --- | --- |
| *(rien)* | Espace **par défaut** | Site **par défaut** (et ses descendants, `sitesScope: subtree`) |
| `["*"]` | **Tous** les Espaces | **Tous** les Sites |
| `["id-a", "id-b"]` | Ces Espaces | Ces Sites |
| **Affectation** de l'administration | Remplace la déclaration de l'app | Idem |

Conséquences à connaître :

- **Une organisation qui crée un deuxième Espace le trouve vide** : aucune app n'y est tant qu'on ne l'y a pas **affectée**.
  (À l'inverse d'une règle « visible partout », qui aurait inondé chaque nouvel Espace.)
- **Changer l'Espace par défaut déplace d'un coup toutes les apps non déclarées** vers lui.
- Les apps qui doivent apparaître **dans tous les Espaces** (aide, recherche, notifications…) le **déclarent** (`"spaces": ["*"]`) ;
  c'est une propriété de l'app, pas une valeur d'organisation.
- Une app **ne déclare jamais** un `id` d'Espace ou de Site propre à une organisation (règle D23).
- **Mode `off`** : aucune règle de contexte n'existe, tout est visible. **Mode `spaces`** : seul l'axe des Espaces compte.

## 5. Contexte actif

| | Mode `spaces` | Mode `full` |
| --- | --- | --- |
| Espace actif | URL `?space=` > mémoire du navigateur > **Espace par défaut** > premier Espace activé | idem |
| Site actif | — | URL (`/sites/{id}`) > **Site par défaut** |
| « Tous les sites » (aucun site) | — | **Supprimé** (décision D30) : en mode `full` un Site est toujours actif ; la liste de tous les Sites est la page « Sites » |

## 6. Ce qui est de la configuration, et ce qui est du code

| Élément | Où | Nature |
| --- | --- | --- |
| Identifiant technique `default` | code (`kernel/defaults.ts`) | constante technique, aucune notion d'organisation |
| Noms de départ de l'Espace et du Site par défaut | `.env` du Core : `EGEN_CTX_DEFAULT_SPACE_NAME`, `EGEN_CTX_DEFAULT_SITE_NAME` | **obligatoires** dès que le système est actif ; **remplacés** dès qu'on renomme à chaud |
| Toute autre structure (Espaces, Sites, noms, ordre, défaut choisi) | configuration, persistance, **administration** | 100 % configurée |
| Structure d'une organisation dans le dépôt | **interdite** (`egen-config.json` du Core ne porte aucun Espace ni Site) | test d'architecture |

## 7. Décisions

| # | Décision |
| --- | --- |
| **D27** | Une contribution sans déclaration appartient à l'**élément par défaut** de l'axe (pas à tous). `'*'` = tous. Remplace « sans déclaration = visible partout ». |
| **D28** | Le système fournit toujours un Espace par défaut (mode ≠ off) et un Site par défaut (mode `full`) : entités **système** réelles, id technique `default`, noms par clés de traduction, renommables et désactivables. |
| **D29** | `defaultSpaceId` / `defaultSiteId` sont des **pointeurs** résolus par couches ; `EGEN_CTX_DEFAULT_SPACE` en fournit la base côté déploiement. |
| **D30** | L'Espace actif (mode ≠ off) et le Site actif (mode `full`) sont **toujours définis** ; « tous les sites » est supprimé (D4 caduque). |
| **D31** | Le sélecteur d'Espace est **visible même avec un seul Espace** (on doit savoir où l'on est et pouvoir basculer dès qu'il y en a deux). |
| **D33** | Les **noms** de l'Espace et du Site par défaut viennent du `.env` (`EGEN_CTX_DEFAULT_SPACE_NAME`, `EGEN_CTX_DEFAULT_SITE_NAME`) ; obligatoires dès que le système est actif (Espace en `spaces`, Espace et Site en `full`), sinon le **serveur refuse de démarrer** avec un message explicite. Remplace les noms par clés de traduction. |
| **D32** | Aucune structure d'organisation n'est versionnée dans le dépôt (ni code, ni `routes.json`, ni `egen-config.json`). |

## 8. Impact sur le plan (où c'est repris)

| Document / phase | Reprise |
| --- | --- |
| `01`, `02`, `04`, `05`, `06`, `07`, `08`, `11`, `12` | Règles et tableaux corrigés (renvoient ici) |
| Phase 1 | Inchangée (interrupteur) ; `EGEN_CTX_DEFAULT_SPACE` précisé |
| Phase 2 | **Étape 2.16** (entités par défaut, couche système, pointeurs, invariants) ; 2.3/2.4/2.5/2.7/2.12/2.13 ajustées |
| Phase 3 | Algorithme de visibilité révisé (appartenance par défaut) |
| Phase 4 | **4.8** avancée : retrait de toute valeur d'organisation des `routes.json` ; liste des apps « globales » à déclarer `*` |
| Phase 5 | Page « Sites » : le Site par défaut existe toujours |
| Phase 6 | Écrans : définir l'Espace/le Site par défaut ; renommer les entités système |
| Phase 8 | Plus de « structure de référence » dans le dépôt ; l'écran « Commencer » propose de renommer/créer |
