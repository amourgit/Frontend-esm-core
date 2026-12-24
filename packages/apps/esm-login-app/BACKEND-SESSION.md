# Connexion par un backend à session serveur

Configuration seule, sans dépendance à un backend particulier : le backend conduit la connexion OpenID Connect,
le navigateur ne détient qu'un cookie. Les chemins ci-dessous sont des exemples à adapter.

```json
{
  "@egen-civitas/esm-login-app": {
    "provider": {
      "type": "oauth2",
      "loginUrl": "${egenBase}/oauth2/authorization/keycloak",
      "changePasswordUrl": "${egenBase}/oauth2/authorization/keycloak?kc_action=UPDATE_PASSWORD"
    }
  },
  "@egen-civitas/esm-api": {
    "csrf": { "headerName": "X-Egen-Csrf" }
  }
}
```

`csrf.headerName` demande une version d'`@egen-civitas/esm-api` qui le prend en charge. La déconnexion utilise
`DELETE /ws/rest/v1/session` : un `204` avec `Location` est suivi par `egenFetch`.
