# @egen/esm-primary-navigation-app

Configuration et outils de la **barre du haut**. Cette app **ne rend plus la barre** : la barre est la région
`page.haut` de l'arbre global de régions (ossature de `@egen/esm-layout-app`), rendu par la racine unique du shell. Il
n'y a plus ni moteur de régions propre à la barre, ni slot dédié, ni zone figée : tout se compose à l'écran.

Ce que fait encore cette app :

- une **page de service** qui ne rend rien (le bundle se charge dès le départ, `startupApp` s'exécute) ;
- la **disposition de départ du déploiement** : `topbar.layout` de la configuration est proposée à l'arbre global au
  rang 10 (ses régions `topbar.*` sans parent se rangent sous `page.haut`) ;
- les **réglages de la barre** (`topbar.sortShortcut`, `topbar.announcements`) transmis à la racine ;
- le **panneau d'édition des régions** (`registerRegionPanel`), valable pour TOUTES les régions de l'arbre ;
- l'interrupteur « Modifier la disposition » des Paramètres.

## Ajouter une option (depuis une app)

```json
{ "name": "mon-option", "slot": "region-slot", "component": "monOption", "meta": { "global": true } }
```

L'option arrive **masquée**, dans le registre. Elle apparaît quand on la glisse dans une région. L'app peut aussi
configurer n'importe quel réglage, par écran (`meta.region`), et proposer des régions (`regions` de `routes.json`).
Elle reçoit en `state` l'état d'interface partagé (`togglePanel`, `isActivePanel`, `searchOpen`, `isMobile`…).

## Composer

Paramètres → « Modifier la disposition ». Le panneau permet de choisir la portée (moi, organisation, dimension) et
l'écran modifié, de définir des écrans, de glisser les options masquées dans une région, de créer et imbriquer des
régions, de régler toutes les valeurs, puis d'enregistrer après confirmation. `Ctrl + Alt gauche` trie les régions à
la souris.

## Priorité

Apps < déploiement (`topbar.layout`) < organisation < dimension < utilisateur. La couche la plus haute gagne toujours.

## Stockage

Dans le navigateur pour l'instant, sous `egen:regions:` (les couches de l'ancien moteur `egen:topbar-regions:` sont
reprises automatiquement, historique compris, avec leurs régions rangées sous `page.haut`). Une disposition
« organisation » n'est pas encore partagée entre les postes ; les droits relèvent d'un service métier à brancher avec
le serveur (`PersistencePort`).

## Niveaux éphémères (annonces)

Rendus par la racine du shell (`@egen/ui-kit`, `layout/regions-root/transient`). `openTopBarLevel({ extension, ttl,
expiresAt, startsAt, background, settings, parent })` crée sa région `topbar.transient.<id>` sous `page.haut` (réglages de
départ dans `settings`, écrans compris), y range le contenu (slot `topbar-transient-slot`) et la retire à l'expiration.
`parent` range le contenu dans une région existante. Elle se configure dans l'interface comme les autres.
