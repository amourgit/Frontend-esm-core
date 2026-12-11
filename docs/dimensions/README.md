# Système de dimensions dans le Core

Modèle, règles et suivi : dépôt framework, `docs/dimensions/ARCHITECTURE.md` et `SUIVI.md` (ils font foi).
Ce système REMPLACE l'ancien modèle « Espace / Site » : aucune variable `EGEN_CTX_*`, aucun store `egen-spaces-sites`.

## Qui fait quoi

| Élément | Rôle |
| --- | --- |
| `@egen-civitas/esm-dimensions` (framework) | Moteur : registre, contexte actif, visibilité, commandes |
| `esm-dimensions-app` (Core) | Configuration, démarrage, droits, persistance, routes, sélecteurs |
| Toute app | Déclare seulement `meta.dimensions: [idInstance]` sur ses pages, extensions, modals |

## Exemple de bout en bout

Configuration (module `@egen/esm-dimensions-app`) :

```json
{
  "@egen/esm-dimensions-app": {
    "templates": [
      { "id": "spaces", "name": "Espaces",
        "versions": [{ "version": "1.0.0", "status": "published", "spec": { "behavior": "flat" } }] },
      { "id": "sites", "name": "Sites", "parent": "spaces",
        "versions": [{ "version": "1.0.0", "status": "published", "spec": { "behavior": "tree", "requireParent": true } }] }
    ],
    "instances": [
      { "id": "intranet", "templateId": "spaces", "version": "1.0.0", "name": "Intranet" },
      { "id": "extranet", "templateId": "spaces", "version": "1.0.0", "name": "Extranet" },
      { "id": "dsi", "templateId": "sites", "version": "1.0.0", "name": "DSI", "parentId": "intranet" }
    ],
    "defaults": { "spaces": "intranet" },
    "system": { "routes": { "sites": "${egenSpaBase}/sites/{instanceId}/applications" } }
  }
}
```

1. Au démarrage, le contexte est { Intranet, DSI } et les sélecteurs « Espaces » puis « Sites » apparaissent.
2. Une extension sans `meta.dimensions` n'est montée que dans le contexte par défaut (Intranet).
3. Choisir « Extranet » la démonte ; une extension `meta.dimensions: ["extranet"]` apparaît.
4. L'adresse porte `?dim.spaces=extranet` et le choix est mémorisé.

Sans aucune configuration, la seule dimension « Général » existe et rien n'est filtré.

## Écran d'administration (`/dimensions`)

Entrée « Administration › Dimensions » de la barre de navigation, réservée au privilège `dimensions.admin`
(réglable : `system.adminPrivilege`, ou `access` du template). Quatre onglets, construits avec les composants de `@egen/ui-kit` :

| Onglet | Ce qu'on y fait |
| --- | --- |
| Templates | Créer, modifier, supprimer ; écrire un brouillon de version (comportement, limites, champs, verrous), le publier ou le déprécier |
| Instances | Créer, modifier, désactiver, supprimer, définir par défaut ; l'arbre est affiché avec sa profondeur ; les instances écartées par le moteur restent visibles |
| Affectations | Remplacer, pour une contribution `module/nom`, les instances que l'app déclare |
| Réglages | Voir les réglages système effectifs ; générer le bloc de configuration à coller dans le déploiement |

Toute écriture passe par les commandes du moteur : un refus (droit, verrou, version publiée, élément utilisé, incohérence)
s'affiche avec son motif et rien n'est modifié. La page et son entrée de menu se déclarent `meta.dimensions: ["*"]` : aucune
affectation ne peut enfermer l'administrateur hors de l'écran.

**Où vont les changements ?** `system.persistence` : `memory` (perdus au rechargement) ou `browser` (ce navigateur seulement).
Pour appliquer à TOUS les utilisateurs : onglet Réglages › « Générer la configuration », puis coller le bloc dans la
configuration du déploiement. Un stockage serveur est un port à brancher plus tard (`PersistencePort`).
