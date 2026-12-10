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

## Reste à faire
Interface d'administration (templates, versions, instances, affectations) : étape C4 du suivi.
Aujourd'hui, l'administration passe par la configuration.
