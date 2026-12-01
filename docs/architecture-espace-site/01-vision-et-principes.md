# 01 — Vision et principes directeurs

## 1. La vision

Une organisation qui déploie la plateforme doit pouvoir, **uniquement par configuration et par l'interface
d'administration** :

- ne pas utiliser de contexte du tout (déploiement simple, un seul « monde ») ;
- ou découper sa plateforme en **Espaces** (audiences : interne, externe, public, personnel… — c'est *elle* qui
  nomme) ;
- ou aller plus loin avec des **Sites** (regroupements fonctionnels organisés en arbre, de profondeur illimitée) ;
- et décider, app par app, **où** chaque contribution (entrée de navigation, extension, page) apparaît.

Ce n'est pas un système « pour une organisation donnée ». C'est un socle **générique** : le Core ne sait pas ce qu'est
une « direction », une « DSI » ou un « intranet ». Il sait ce qu'est un Espace, un Site, un Contexte actif et une
Contribution.

## 2. Les principes non négociables

### P1 — Activable et désactivable (interrupteur maître)

- Le système de contexte est **éteint par défaut** dans le code (comme `EGEN_TENANT_MODE=off`).
- Éteint, il ne laisse **aucune trace** : pas de sélecteur, pas d'entrée d'administration, pas de filtre, pas de
  requête, pas de store rempli. Les contributions s'affichent comme si le système n'existait pas.
- L'interrupteur est une **décision de déploiement** (`.env`), pas un réglage que l'administration peut contourner.
  Voir `05-activation-et-desactivation.md`.

### P2 — Inversion de contrôle

Le **framework** fournit des *mécanismes* (slots, stores, helpers de visibilité, pont `.env`). Le **Core** fournit les
*données*, les *écrans d'administration* et le *paramétrage*. Aucune notion métier dans le framework.

### P3 — Rien en dur

- Aucun libellé d'organisation dans le code, les tests (hors fixtures clairement neutres), les `routes.json` ni les
  traductions par défaut.
- **Par défaut, la configuration est vide** : zéro espace, zéro site. Le système doit fonctionner ainsi (aucun écran
  cassé), puis se construire entièrement par configuration.
- Les exemples (« Interne », « Public », « Direction X ») vivent dans des **gabarits** optionnels (`12-gabarits-exemples.md`),
  jamais dans les valeurs par défaut du code.
- Aucune donnée personnelle fictive dans le dépôt (noms de personnes, etc.).

### P4 — Nomenclature générique

Espace / Site / Contexte / Contribution / Registre / Sélecteur / Administration / Gabarit. Voir `02-nomenclature.md`.

### P5 — Trois canaux de configuration, chacun à sa place

| Canal | Rôle | Fréquence de changement |
| --- | --- | --- |
| **`.env` (`EGEN_CTX_*`)** | Orientation du déploiement : interrupteur, niveaux actifs, adaptateur de persistance, verrouillage | Rare (au déploiement) |
| **Configuration runtime** (`configUrls` / gabarit, clé du module) | Structure : espaces, sites, sélecteurs | Occasionnelle |
| **Interface d'administration** | Pilotage fin à chaud : renommer, réorganiser, activer/désactiver, affecter | Fréquente |

Les règles de priorité, **différentes selon la nature du réglage**, sont figées dans `06-configuration.md`.

### P6 — Déclaratif partout

Une app (interne ou **externe**) déclare ses contextes cibles dans `meta` (via `routes.json`). Aucune app n'a besoin
d'un packaging spécial pour participer. Le contexte actif **filtre**, les apps **ne se filtrent pas elles-mêmes**.

### P7 — Le contexte actif est une donnée publique, pas un état caché

`spaceId` / `siteId` vivent dans un **store global** *et* dans l'**URL** : partageables, « bookmarkables », lisibles par
n'importe quelle app **sans dépendance de code**.

### P8 — Dégradation gracieuse

Une contribution sans déclaration est visible partout. Un site supprimé ne casse pas la page courante (repli). Un
espace vide est valide. Un shell plus ancien que le framework attendu ne plante pas (repli local, voir phase 3).

### P9 — Le frontend n'est pas une barrière de sécurité

Masquer un espace ou une entrée côté interface **n'est pas** une autorisation. Toute règle d'accès réelle reste
**côté backend**. Le système le dit explicitement dans l'interface d'administration (voir `07`).

### P10 — Testabilité et verrouillage par des tests d'architecture

Les règles ci-dessus sont **verrouillées par des tests** (aucun nom métier en dur, `routes.json` neutres, tables du
pont `.env` synchronisées…). Une règle qui n'est pas testée finit par être violée.

## 3. Ce que ce système n'est PAS

- Ce n'est **pas** un système de permissions (rôles, droits) : il filtre l'**affichage** selon un contexte.
- Ce n'est **pas** un registre de tenants : le tenant reste géré par `esm-tenant` (capture + en-tête `X-Tenant-ID`).
- Ce n'est **pas** un gestionnaire de contenu : il organise l'accès aux apps, il n'héberge pas leur contenu.
- Ce n'est **pas** propre à une organisation ou à un produit : aucun couplage avec un déploiement particulier.

## 4. Critères de succès (recette finale)

1. `EGEN_CTX_MODE=off` (ou absent) : plateforme identique à l'état « sans contexte », **aucun** élément de contexte
   visible, aucune erreur console, aucun appel réseau supplémentaire.
2. Mode actif avec **zéro** espace et **zéro** site : tout fonctionne, les sélecteurs sont masqués proprement.
3. Une organisation crée espaces et sites **sans toucher au code** (config + administration).
4. Une app (interne ou externe) participe au contexte en ajoutant `meta` dans son `routes.json`, **rien d'autre**.
5. Le framework ne connaît ni « Espace de travail » ni « DSI » : seulement des mécanismes génériques.
6. Les tests d'architecture (phase 10) passent : aucun libellé métier en dur nulle part.
