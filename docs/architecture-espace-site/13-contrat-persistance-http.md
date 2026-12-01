# 13 — Contrat de persistance HTTP (proposition à valider avec l'équipe backend)

> Statut : **proposition** (décision D21 ouverte). Aucune implémentation backend n'est exigée par le chantier ; ce
> document permet à l'équipe backend de construire le point d'accès, et au Core d'en implémenter le client
> (phase 7, étape 7.6), **inactif par défaut** (`EGEN_CTX_PERSIST=memory`).

## 1. Point d'accès

Une ressource unique par tenant : `EGEN_CTX_PERSIST_URL` (ex. un chemin relatif sous `EGEN_API_URL`). Le tenant est
porté par l'en-tête `X-Tenant-ID` déjà ajouté par le client HTTP central du framework (`esm-api`).

## 2. Opérations

| Opération | Requête | Réponses |
| --- | --- | --- |
| Lire | `GET {url}` | `200 { "schemaVersion": 1, "config": {…}, "audit": […], "version": "<opaque>" }` · `404` (rien de stocké) · `401/403` |
| Écrire | `PUT {url}` + `If-Match: <version>` + `{ "schemaVersion": 1, "config": {…}, "audit": […] }` | `200 { "version": "<opaque>" }` · `409 { "version", "config" }` (conflit) · `403` · `413` · `422 { "errors": […] }` |
| Effacer | `DELETE {url}` + `If-Match` | `204` · `403` · `409` |

## 3. Règles

- `config` est la **couche modifiable** (format `06` §4, sans les valeurs de déploiement) ; le serveur **valide** le
  gabarit (`schemaVersion` connue, taille ≤ 1 Mo) et **ne l'interprète pas** au-delà.
- `version` est opaque (ETag) ; le client la renvoie dans `If-Match`. Un écrivain concurrent obtient `409`.
- **Autorisation côté serveur** : seuls les détenteurs du droit d'administration du contexte peuvent écrire (`403`
  sinon) ; la lecture est ouverte à tout utilisateur authentifié du tenant (la structure sert à construire l'interface).
- **Audit** : le serveur **peut** conserver `audit` (recommandé) ; sinon l'ignorer sans erreur.
- **Aucun secret** dans `config`. Réponses en JSON UTF-8 ; dates en ISO 8601 avec décalage.

## 4. Codes d'erreur côté client (`PersistenceError.code`)

`NETWORK` (échec réseau) · `FORBIDDEN` (401/403) · `CONFLICT` (409) · `INVALID` (422) · `QUOTA` (413) ·
`UNAVAILABLE` (5xx).
