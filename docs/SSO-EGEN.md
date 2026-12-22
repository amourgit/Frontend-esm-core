# SSO et déconnexion unique EGEN

Source de vérité : la session Keycloak (realm `egen`). Le Core ne transmet aucun jeton aux apps.

## Connexion
1. Le Core se connecte en flux `redirect` (Authorization Code + PKCE) : cela pose le cookie SSO Keycloak.
2. L'iframe d'une app charge `auth.silentSso` (`/egen-sso.html?egen_return=…`) : session app valide → page demandée ; sinon OIDC `prompt=none` ; sans session Keycloak → page de connexion de l'app.

## Déconnexion et révocation : réglages Keycloak à faire (un seul mode par client)

| Client | Mode | URL |
|---|---|---|
| projets (OpenProject) | Back-channel | `http://projets.egen.com/auth/egen/backchannel-logout` |
| RH | Back-channel | `http://rh.egen.com/api/method/hrms.api.oauth.backchannel_logout` |
| n8n | Front-channel | `http://n8n.egen.com/egen-logout.html` |
| Mattermost | Front-channel | `http://chat.egen.com/egen-logout.html` |
| Penpot | Front-channel | `http://design.egen.com/egen-logout.html` |

- Activer « Backchannel logout session required » pour OpenProject.
- Client `esm-core` : ajouter les origines du Core dans « Web origins » (token et userinfo).
- Keycloak doit résoudre et joindre `projets.egen.com` et `rh.egen.com` depuis son conteneur.

## Limites connues
- Le Core détecte une révocation au plus tard après `sessionCheckIntervalMs` (3 s).
- n8n, Mattermost et Penpot : le front-channel ne couvre que la déconnexion depuis le navigateur. Une révocation par un administrateur ou une expiration de session n'y met pas fin : il faudra un back-channel dans leur code serveur.
- RH : la correspondance utilisateur du back-channel est créée à la première connexion SSO après mise à jour.
- Se déconnecter depuis une app seule ne ferme pas la session Keycloak : l'ouverture suivante reconnecte.
