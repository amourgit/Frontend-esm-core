# @egen/esm-primary-navigation-app

Affiche la TopBar d'EGEN. La barre n'a **aucune zone, aucun niveau et aucun élément figé** : elle affiche les régions
`topbar.*` sans parent du moteur `@egen-civitas/esm-regions`, et tout se compose à l'écran.

## Ajouter une option (depuis une app)

```json
{ "name": "mon-option", "slot": "topbar-slot", "component": "monOption" }
```

L'option arrive **masquée**, dans le registre. Elle apparaît quand on la glisse dans une région. L'app peut aussi
configurer n'importe quel réglage, par écran (`meta.region`), et proposer des écrans ou des régions (`meta.regions`).

## Composer

Paramètres → « Modifier la disposition de la barre ». Le panneau permet de choisir la portée (moi, organisation,
dimension) et l'écran modifié, de définir des écrans, de glisser les options masquées dans une région, de créer et
imbriquer des régions, de régler toutes les valeurs, puis d'enregistrer après confirmation. `Ctrl + Alt gauche` trie
les régions à la souris.

## Priorité

Apps < déploiement (`topbar.layout`) < organisation < dimension < utilisateur. La couche la plus haute gagne toujours.

## Stockage

Dans le navigateur pour l'instant : une disposition « organisation » n'est pas encore partagée entre les postes. Les
droits relèvent d'un service métier à brancher avec le serveur (`PersistencePort`).

## Niveaux éphémères

Un niveau éphémère est une région : `openTopBarLevel({ extension, ttl, expiresAt, startsAt, background, settings, parent })`
crée sa région `topbar.transient.<id>` (réglages de départ dans `settings`, écrans compris), y range le contenu
(slot `topbar-transient-slot`) et la retire à l'expiration. `parent` range le contenu dans une région existante. Elle se
configure dans l'interface comme les autres.
