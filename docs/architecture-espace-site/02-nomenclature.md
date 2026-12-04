# 02 — Nomenclature générique

> Ce vocabulaire est **contractuel** : il s'emploie dans le code (noms de types, fonctions, clés de configuration),
> dans les `.env`, dans les `routes.json`, dans la documentation et dans les messages d'erreur.
> Les **libellés affichés à l'écran** (« Intranet », « Direction des achats »…) ne sont **pas** de la nomenclature :
> ce sont des **valeurs de configuration**, propres à chaque organisation.

## 1. Les concepts

| Terme | Définition | Anglais (code) | À ne pas confondre avec |
| --- | --- | --- | --- |
| **Tenant** | L'organisation (le « locataire »). Capturé par `esm-tenant`, envoyé au backend (`X-Tenant-ID`). Hors périmètre de ce chantier, mais premier niveau de la hiérarchie. | `tenant` | Un Espace (le tenant est *au-dessus*) |
| **Espace** | **Frontière d'audience** : qui voit quoi. Liste ouverte, nommée par l'organisation. Un seul Espace est actif à la fois. | `space` | Un Site (l'Espace est une audience, le Site un regroupement fonctionnel) |
| **Site** | **Regroupement fonctionnel** : à quoi ça sert. Organisé en **arbre** (profondeur illimitée) via `parentId`. Un seul Site (ou aucun) est actif. | `site` | Un site web, une implantation physique (c'est un concept logique) |
| **Contexte actif** | Le couple *(Espace actif, Site actif)* à un instant donné, enrichi de dérivés (ancêtres du site, niveaux actifs). | `activeContext` | L'`AppContext` du paquet `esm-context` du framework (autre sujet) |
| **Contribution** | Tout ce qu'une app injecte : entrée de navigation, extension de slot, page. Porte des `meta`. | `contribution` | Une « app » (une app contient plusieurs contributions) |
| **Axe** | Une dimension de filtrage d'une contribution. Aujourd'hui : l'axe `spaces` et l'axe `sites`. Extensible. | `axis` | — |
| **Affectation** | Surcouche de **configuration** qui remplace les `spaces`/`sites` d'une contribution, désignée par sa clé. Ne modifie jamais l'app. | `assignment` | Une modification du `routes.json` |
| **Registre** | La liste des Espaces et des Sites connus, avec leurs sources (config, apps, administration). | `registry` | Le registre d'apps externes |
| **Sélecteur** | Composant d'interface qui change l'Espace ou le Site actif. | `selector` | — |
| **Administration** | L'interface qui pilote la configuration du contexte (et plus largement des paramètres). | `administration` | Les droits « admin » du backend |
| **Espace par défaut / Site par défaut** | Entités **système** fournies au déploiement (id technique `default`, nom fourni par `EGEN_CTX_DEFAULT_SPACE_NAME` / `EGEN_CTX_DEFAULT_SITE_NAME`), auxquelles toute contribution non déclarée est rattachée. Renommables, remplaçables comme défaut. Voir `14`. | `default space` / `default site` | Un Espace « principal » codé en dur (aucun nom d'organisation) |
| **Gabarit** | Un fichier de configuration **d'exemple ou d'amorçage** (jamais un défaut du code). | `preset` | Un thème, un template d'UI |
| **Noyau de contexte** | Le module du Core qui possède le modèle, les sources, le store et l'URL. | `context kernel` | — |
| **Interrupteur maître** | La variable `EGEN_CTX_MODE` qui active ou éteint le système. | `master switch` | Un « feature flag » utilisateur |
| **Adaptateur de persistance** | La façon dont les changements d'administration sont conservés (mémoire, navigateur, HTTP). | `persistence adapter` | — |

## 2. Identifiants et clés

- **Identifiants** (`id` d'espace ou de site) : *slug* stable, `a-z0-9-` (et `_`), 1 à 64 caractères, **jamais**
  réutilisé après suppression sans migration, jamais affiché. Exemple de forme : `ma-direction`. Les libellés
  (`name`) peuvent changer librement, les `id` non.
- **Valeur joker** : `'*'` = « tous ». Exemple : `meta.spaces: ['*']`.
- **Identifiant réservé** : `default` désigne l'entité système de chaque niveau (Espace par défaut, Site par défaut). C'est une constante technique, pas une valeur d'organisation.
- **Clés de configuration** : `camelCase` (comme le reste des schémas de config du Core).
- **Variables d'environnement** : `EGEN_CTX_<NOM>` en `MAJUSCULES_AVEC_SOUS_TIRETS`.
- **Globals runtime** : `window.egenCtx<Nom>` (même convention que `window.egenTenantMode`).
- **Stores globaux** : `egen-spaces-sites` (existant, conservé) et `egen-contribution-context` (nouveau, voir `04`).
- **Privilèges** : `context.<action>` (ex. `context.admin`), le nom exact étant lui-même configurable.

## 3. Clés `meta` des contributions

| Clé | Type | Sens | Remarque |
| --- | --- | --- | --- |
| `spaces` | `string[]` | Espaces cibles | `'*'` = tous ; **absent ou vide = l'Espace par défaut** (`14` §4) |
| `workspaces` | `string[]` | **Ancienne clé**, alias de `spaces` | Conservée (compatibilité), dépréciation douce |
| `sites` | `string[]` | Sites cibles | `'*'` = tous ; **absent ou vide = le Site par défaut** (et ses descendants) |
| `sitesScope` | `'self' \| 'subtree'` | Un site ciblé couvre-t-il ses descendants ? | Défaut `subtree` |
| `requires` | `('spaces' \| 'sites')[]` | Niveaux de contexte **indispensables** à la contribution | Masquée si un niveau requis est désactivé |

Voir `08-contrat-declaration-apps.md` pour le détail et les exemples.

## 4. Interdits de vocabulaire

À **ne jamais** trouver dans le code, les `routes.json`, les valeurs par défaut, les clés de traduction par défaut :

- Noms d'espaces ou de sites réels ou plausibles de façon figée : `intranet`, `extranet`, `public`, `personnel`,
  `direction-*`, `dsi`, `drh`, `workspace` *comme valeur*, etc. (les *clés* `workspaces`/`spaces` de `meta` sont
  des noms de mécanisme, pas des valeurs).
- Noms de personnes, de responsables, d'organisations.
- Identifiants opaques copiés d'une base réelle (`srv-8f92a10b`…).
- Le mot « EGEN » ou le nom d'un produit dans un nom de type, de fonction ou de clé de config (le préfixe technique
  `EGEN_` des variables d'environnement et `egen-` des stores est la **seule** exception, il existe déjà partout).
- « Hôpital », « patient », « FHIR » (éradiqués du projet).

> Un test d'architecture (phase 10, étape 10.4) verrouille ces interdits.

## 5. Renommages décidés

| Existant | Devient | Stratégie |
| --- | --- | --- |
| `NavEntryMeta.workspaces` | `NavEntryMeta.spaces` | **Alias additif** : les deux clés sont lues, `spaces` prime si les deux sont présentes ; `workspaces` marquée dépréciée (JSDoc `@deprecated`), aucune suppression avant une version majeure |
| `isNavEntryInWorkspace` | conservée ; nouvelle `isContributionVisible` | L'ancienne devient un cas particulier de la nouvelle |
| Valeurs par défaut de `spaces` dans le schéma (4 espaces nommés) | `[]` | Migration : les anciennes valeurs deviennent un **gabarit** (`12-gabarits-exemples.md`) |
