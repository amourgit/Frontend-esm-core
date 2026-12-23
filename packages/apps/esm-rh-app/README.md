# @egen/esm-rh-app

Application native **Ressources Humaines** du Core EGEN (frontend uniquement).

- Route : `rh` (page `rh`, rail global `rh`, sections topbar).
- Périmètre : personnes, emplois, métiers, postes, affectations, mandats, organisation
  par Dimension. La paie est hors périmètre.
- Architecture : `src/domain` (règles métier pures), `src/data/ports` (interfaces),
  `src/data/demo` (données fictives), `src/data/http` (réservé backend),
  `src/features/*`, `src/shared/*`.

## Données de démonstration

Par défaut `dataSource: 'demo'` : référentiel Dimension figé (annexe A) + personnes,
emplois, postes, affectations et mandats fictifs. Les données sont persistées dans
`localStorage` (`@egen/esm-rh-app/demo-state`) pour la démonstration ; elles ne
protègent rien et ne sont pas des données personnelles réelles.

Configuration (`egen-config` / `defineConfigSchema('@egen/esm-rh-app')`) :

```json
{
  "dataSource": "demo",
  "defaultRole": "employee",
  "demo": { "persist": true, "latencyMs": 120 }
}
```

- `dataSource: 'http'` est réservé : `createHttpRhPorts()` renvoie `UNAVAILABLE`
  tant que le backend RH n'existe pas.
- En `spaEnv === 'development'` et `dataSource === 'demo'`, un sélecteur de rôle
  permet de tester `employee`, `manager`, `hr-manager`, `hr-responsible`,
  `recruiter`, `trainer`, `auditor`.

Réinitialisation : `ports.meta.reset()` (bouton à brancher dans les écrans de
paramétrage/démo) ou suppression de la clé `localStorage` `@egen/esm-rh-app/demo-state`.

## Scripts

```sh
yarn workspace @egen/esm-rh-app test
yarn workspace @egen/esm-rh-app typescript
yarn workspace @egen/esm-rh-app build
```

Voir `docs/rh/instructions.md`, `docs/rh/CONTRAT-API.md`, `docs/rh/SUIVI-RH.md`.
