# 17 — SDK d'intégration embarquée et protocole v2

> **Statut : implémenté (✅) — protocole, client, hôte, testing publiés ; app générique et outillage dans le Core. Plan et reste à faire : [18](18-plan-phases-sdk-embed.md).**
> **Décisions du 2026-11-26 (actées)** :
> - **Voie unique.** Le SDK embed (protocole v2) est LA voie d'intégration des apps externes en iframe. L'ancien pipeline « enveloppe par app + pont 1.1 » est en cours de retrait (phases de nettoyage : doc 18, P8).
> - **`egen-config.json` publié par l'app.** L'app externe sert son propre fichier de déclaration à la racine de son URL (`https://<app>/egen-config.json`) : manifeste + configuration publique. La déclaration `embed` dans `external-apps.json` du Core reste le **second recours** (app qui n'a pas publié son fichier) et le lieu de l'**approbation** des droits.
> - **Droits de l'iframe négociés.** Les attributs `sandbox` et `allow` de l'iframe ne sont plus figés : l'app les **demande** dans `egen-config.json`, l'opérateur les **approuve** dans `external-apps.json` ; les droits effectifs sont l'intersection, validée par liste blanche stricte (§7 bis).
> - **Notifications : un seul point d'entrée.** `egen.notify(toast, local)` — le Core affiche par défaut et seul ; l'app ne rend son propre composant de toasts que si le Core ne s'en charge pas (§5).
> **Origine** : audit du 2026-11-23 sur l'intégration des apps externes (Penpal, tweakcn, Character Factory) et décision de passer à un niveau industriel.

## 1. Constat qui motive la réforme

| Mode d'intégration | Parité avec une app interne |
| --- | --- |
| Module Federation (React, Vue, Angular : docs 05, 13) | Quasi totale : config, session, flags, i18n, slots, extensions via `esm-integration-utils` et les adaptateurs |
| Iframe + pont `postMessage` (Next.js, Penpot, tweakcn, Character : docs 15, 16) | **Faible** : session filtrée, langue, navigation (1.1), hauteur, titre. Rien d'autre |

Problèmes structurels du pont v1/1.1 :
1. **Pas de catalogue de capacités** : chaque besoin (thème, événements, notifications, permissions, API) obligerait à étendre le protocole et à republier la chaîne Framework → Shell → Core → wrapper → app (doc 16 §8).
2. **Un paquet « wrapper » par app iframe** (projet, CI, tag, tarball) alors que son contenu est de la configuration.
3. **Aucune gouvernance** : pas de permissions par app, pas de moindre privilège.
4. **Aucun test en vrai navigateur** ni simulateur d'hôte pour développer l'app seule.

## 2. Décision d'architecture

**SDK distinct, protocole d'abord.** Le contrat est un protocole versionné, spécifié et testé ; le SDK n'en est qu'un client. Le mode Module Federation n'est pas touché (parité déjà quasi totale).

Limites assumées (aucun SDK ne les lève) : une app iframe ne partage ni le contexte React, ni les stores en mémoire, ni les styles du Core ; elle ne rend pas dans un `ExtensionSlot` du Core ; tout est **asynchrone**. La parité passe par des **services** (§5) et par la **déclaration** pour le visuel (rails, zones, slots : manifeste §7).

### 2.0 Règle d'or : le SDK ne transporte que ce dont le Core est lui-même la source

Le Core affiche une interface et rend des services d'interface ; il n'est **ni** la source de l'identité, **ni** des droits, **ni** du thème. Faire transiter ces éléments par le Core créerait une classe entière de failles (jeton ou session relayés, droits périmés, thème détourné) pour rien : les apps peuvent les obtenir **directement** auprès de leur source.

| Élément | Source réelle | Dans le SDK ? | Comment l'app l'obtient |
| --- | --- | --- | --- |
| Identité, session, jeton | Keycloak (le backend du Core y récupère le jeton) | **Non** (capacités `session`, `auth` retirées) | OIDC auprès de Keycloak (voir §9) |
| Droits, rôles, privilèges | Jeton Keycloak + backends | **Non** (`permissions` retirée) | Claims du jeton, vérifiés par **son** backend |
| Thème | Source de thèmes décentralisée | **Non** (`theme` retirée) | Directement auprès du service de thèmes |
| Appels API authentifiés | Backends, avec le jeton de l'app | **Non** (`api` retirée) | `fetch` avec **son** jeton Keycloak ; le Core ne relaie pas |
| Langue, drapeaux, config de l'app | État d'interface et configuration du **Core** | Oui | Capacités `locale`, `flags`, `config` |
| Événements, notifications, dialogues, navigation, cycle de vie | Interface du **Core** | Oui | Capacités du même nom |
| Extensions (contribuer / découvrir) | Système d'extensions du **Core** | Oui | Capacité `extensions` + `extensions[]` du manifeste |

Une demande de capacité retirée est **rejetée avec la raison et la voie à suivre** (`REMOVED_CAPABILITIES`), jamais ignorée en silence. La capacité `tenant` a été supprimée avec le multitenancy applicatif : une instance EGEN est dédiée à une organisation.

### 2.1 Choix de la couche RPC (justifié)

Une bibliothèque RPC générique (Comlink) a été écartée : elle résout les appels par **chemin de propriétés arbitraire** (`get`/`set`/`apply`/`construct`) sur l'objet exposé, ce qui permet à un pair non fiable d'atteindre `constructor.constructor` et donc d'exécuter du code dans l'hôte. C'est incompatible avec un hôte qui accueille des apps tierces. Le protocole v2 réutilise les primitives standard (`MessageChannel`, clonage structuré) et un RPC minimal (~200 lignes) à **table de dispatch fermée** : `Map<capacité, Map<méthode, fonction>>`, aucune résolution dynamique de chemin.

## 3. Transport et poignée de main

Deux phases, la première sur `window.postMessage`, la seconde sur un `MessagePort` dédié.

```
Hôte (Shell)                                   App (iframe)
   │◀─ {egen:2, kind:'probe'} ── (facultatif : l'app a chargé après l'événement `load` de l'iframe)
   │── {egen:2, kind:'hello', nonce, protocols:[2,1], hostVersion} ─▶
   │◀─ {egen:2, kind:'connect', nonce, protocol:2, sdk, requested:[{id,version}]} ──
   │   (hôte vérifie : source = iframe, origine exacte, nonce, grants)
   │── {egen:2, kind:'port', protocol:2, granted:[…], denied:[{id,reason}]} + transfert(port2) ─▶
   │◀══════════════ RPC sur MessagePort (req/res/evt/sub/unsub/ping/bye) ═══════════════▶
```

- Enveloppe de poignée de main : `{ egen: 2, moduleName, message }` (même forme que la v1, `egen` vaut `2`).
- L'hôte **n'envoie `port` qu'après validation** : `event.source === iframe.contentWindow`, `event.origin === origine autorisée` (jamais `*`), `nonce` identique, `protocol` supporté.
- `probe` : l'app, qui peut charger **après** l'événement `load` de l'iframe, demande à l'hôte de renvoyer `hello`. Elle l'envoie à chacune de ses `hostOrigins` (origine cible explicite).
- **Cycle de connexion (hôte)** : la connexion appartient au document de l'iframe qui l'a ouverte. L'événement `load` de l'iframe **n'est pas** la preuve d'un nouveau document (une app lourde se connecte bien avant son `load`) : il ne ferme jamais une connexion établie et ne change jamais le nonce d'une poignée de main en cours (le client ne retient que le premier `hello`) ; il n'invite l'app (`hello`) que si l'hôte est au repos. Un **nouveau document** (rechargement ou navigation de l'app) se signale par son `probe`, envoyé une seule fois au début de `connectToEgen` : reçu alors que la connexion est établie, il ferme l'ancienne connexion et rouvre une poignée de main. Voir le doc 21 §12.
- **Compatibilité** : si l'app ne répond pas `connect` dans le délai (5 s par défaut), l'hôte reste en protocole 1.1 (messages `ready`, `location`, `goto`, `title`, `resize`, `navigate` inchangés). Une app v1 continue donc de fonctionner à l'identique.

### 3.1 Format RPC sur le port

| Type | Champs | Sens |
| --- | --- | --- |
| `req` | `id`, `cap`, `m`, `a` (tableau) | appel de méthode (les deux sens : hôte → app est permis pour les capacités déclarées « rappel ») |
| `res` | `id`, `ok`, `v` ou `e:{code,message}` | réponse |
| `sub` / `unsub` | `id`, `cap`, `ev` / `sid` | abonnement à un événement de capacité |
| `evt` | `sid`, `v` | événement poussé |
| `ping` / `pong` | `t` | vivacité (30 s) |
| `bye` | — | fermeture propre |

Codes d'erreur : `DENIED`, `UNKNOWN_CAPABILITY`, `UNKNOWN_METHOD`, `INVALID_ARGS`, `TIMEOUT`, `RATE_LIMITED`, `TOO_LARGE`, `CLOSED`, `INTERNAL`.

Limites par défaut (surchargeables par l'opérateur) : message ≤ 256 Kio · 100 requêtes/s par app · délai d'appel 10 s · 100 abonnements · 1 000 événements/s sortants.

## 4. Versionnage et négociation

- **Protocole** : entier majeur (`2`). L'hôte supporte N et N-1 (donc 2 et 1.1 pendant la transition).
- **Capacité** : `{ id, version }` ; version = entier majeur propre à la capacité. L'hôte accorde si `versionHôte ≥ versionDemandée` dans la même majeure ; sinon refus `denied: { id, reason: 'VERSION' }`.
- Le client expose `client.has('theme')` et `client.caps` : une app dégrade proprement quand une capacité est refusée ou absente (hôte plus ancien).
- Toute évolution **additive** (nouvelle méthode, champ facultatif) ne change pas la version ; tout retrait ou changement de sémantique incrémente la majeure de la capacité.

## 5. Catalogue de capacités (12, version 1 chacune)

| Capacité | Méthodes (app → hôte) | Événements (hôte → app) | Grant par défaut |
| --- | --- | --- | --- |
| `locale` | `get()` | `change` | accordé |
| `navigation` | `report(path, {replace,title})` · `navigate(to)` (chemin interne du Core) · `setTitle` · `resize(h)` | `goto { path, seq }` | accordé (reprend le protocole 1.1) |
| `config` | `get()` → configuration publique de l'app fixée par l'opérateur (`embed[].config`) | `change` | accordé |
| `telemetry` | `log(level, message, ctx?)` · `metric(name, value, tags?)` | — | accordé (débit plafonné) |
| `lifecycle` | `ready()` · (hôte → app) `canLeave()` | `visibility`, `focus` | accordé |
| `events` | `publish(topic, payload)` · abonnement par sujet | événements des sujets autorisés | refusé (publication limitée à `app.<slug>.*`, abonnement par motifs approuvés) |
| `notifications` | `show({ kind, title, subtitle?, timeoutMs? })` | — | refusé |
| `dialogs` | `confirm({ title, message, danger? })` → booléen (dialogue natif du Core) | — | refusé |
| `flags` | `isEnabled(name)` (noms listés par le grant) | `change` | refusé |
| `extensions` | `list(slot)` → métadonnées des extensions du slot (grant `discover`) | par slot : liste à jour | refusé |

Toute capacité hors catalogue est refusée (`UNKNOWN`). Le catalogue vit dans `@egen-civitas/esm-embed-protocol`.

### 5.1 Notifications : un seul point d'entrée, jamais de doublon

Le Core est la source d'affichage des toasts : une app embarquée ne doit **jamais** rendre son propre composant de notifications quand le Core s'en charge — deux toasts identiques pour un même événement est le bug à éviter par construction. Le contrat complet (`egen.notify`, politique `exclusive`/`rate`, dédoublonnage, garanties Core) est détaillé en [§5 ter](#5-ter-toasts-partagés--le-core-est-lafficheur-jamais-de-doublon).

## 5 bis. Extensions : contribuer aux slots du Core et découvrir ses extensions

Objectif : une app embarquée dispose, dans la mesure du possible, de ce que dispose une app interne — **injecter ses composants dans les slots** des apps internes et du framework, et **voir** ce que d'autres y ont injecté.

**Contribuer (déclaratif, approuvé par slot).** Le manifeste déclare `extensions[]` ; l'opérateur approuve les slots autorisés (`approved.extensions.contribute`, motifs exacts ou `annuaire-*`, jamais `*` seul). Seul l'approuvé est injecté : c'est le seul moyen d'ajouter un composant à un slot du Core. `serve-prod` synthétise alors l'extension dans le registry, que le système d'extensions du Core traite comme n'importe quelle autre (ordre, privilèges, drapeau de fonctionnalité, `meta`) :

| Contribution déclarée | Composant synthétisé | Rendu |
| --- | --- | --- |
| avec `view` | `extensionView` | la page `view` de l'app, **dans une iframe dédiée à l'intérieur du slot** (hauteur initiale `height`, ajustable via `navigation.resize`) |
| slot de rail, sans `view` | `railPanel` | sous-options de la section de l'app (comme une app interne) |
| autre slot, sans `view` | `navEntry` | déclaratif : seule la `meta` est lue par le slot (ex. entrée de TopBar) |

Raccourcis du manifeste : `placement` (titre, icône, groupe, `rail: left|right`) produit l'entrée de TopBar et le panneau de rail correspondants — toujours sous réserve d'approbation du slot.

```json
"extensions": [
  { "name": "chip", "slot": "topbar-actions-slot", "view": "/_egen/chip", "order": 5, "height": 48,
    "privileges": ["Voir Studio"], "featureFlag": "studio" }
]
```

**Découvrir.** `extensions.list(slot)` renvoie les métadonnées (`name`, `moduleName`, `order`, `meta`) des extensions attachées au slot — apps internes, framework, autres apps — **déjà filtrées par le Core** selon les privilèges de l'utilisateur et les drapeaux de fonctionnalité (le Core reste l'autorité d'affichage). Slots lisibles : grant `extensions.discover`. L'app construit ainsi ses menus et liens.

**Limites assumées.** Un composant React du Core ne s'affiche pas dans l'iframe d'une app (ni l'inverse) : l'équivalent est la **métadonnée** (découverte) et la **vue iframe** (contribution). Pour injecter du code dans le processus du Core, il faut un module Federation (scénarios A/B).

**Sécurité des contributions.** `meta` ≤ 4 Ko, `iconUrl` en https **de la même origine que l'app** (pas de pistage par image externe), ≤ 20 contributions, privilèges et drapeaux **appliqués par le Core** (jamais par l'app), chaque vue est une connexion hôte distincte avec les mêmes grants que l'app.

## 5 ter. Toasts partagés : le Core est l'afficheur, jamais de doublon

Une app en iframe qui affiche son toast pendant que le Core affiche le même donne deux messages identiques. Le SDK règle cela **à un seul endroit** :

| Élément | Rôle |
| --- | --- |
| `notifications.show(toast)` | envoie le toast au Core **en temps réel** (même canal que les autres appels, ordre conservé) ; réponse `{ displayed }` |
| `egen.notify(toast, local?)` | **point d'entrée unique de l'app** : Core affiche seul → envoyé au Core, `local` **non appelé** ; capacité non accordée, fermée ou client autonome → `local` ; `exclusive: false` → Core **et** `local` ; trop de toasts → abandonné |
| `egen.coreDisplaysNotifications` | l'app ne rend son propre composant de toasts que si c'est `false` |
| `useEgenNotify(local)` (React) | `{ notify, coreDisplays }` |

**Politique de l'opérateur** (grant `notifications`) : `exclusive` (défaut `true` : le Core affiche seul) et `rate` (`{ max, perSeconds }`, défaut 10 par 10 s ; au-delà `RATE_LIMITED`). L'app la lit dans le grant négocié : aucune configuration à dupliquer côté app.

**Garanties côté Core** : le toast est **attribué à l'app d'origine** (sous-titre préfixé par le titre de l'app : une iframe ne peut pas se faire passer pour un message système) ; un même `id` n'est pas réaffiché pendant 5 s (réponse `displayed: false`) ; titre ≤ 200, sous-titre ≤ 500, types `info|success|warning|error` ; plafond de débit.

## 5 quater. Navigation partagée et pages introuvables : le contrat

Deux sens, une seule source de vérité (l'URL du Core).

**App → Core (page courante).** À chaque changement de page, l'app appelle `egen.navigation.report(chemin)` : le Core reflète le chemin dans son URL (`<base>/<route>/<chemin>` en mode `history`, `<base>/<route>#<chemin>` en mode `hash`) — actualisation, retour/avance et lien partageable fonctionnent. Les paramètres sensibles ne sont jamais recopiés.

**Core → App (URL ouverte, retour, lien).** Le Core charge l'iframe sur le chemin de son URL, puis pousse `goto` à chaque changement (retour/avance). L'app applique le chemin avec son routeur ; elle n'accepte que des chemins **internes**.

**Une seule implémentation côté app : `egen.navigation.bind(adaptateur)`** (client ≥ 0.5.0). L'app ne manipule ni `report`, ni `goto`, ni `notFound` : elle décrit ses pages (`current`, `go`, `watch`, et au besoin `initial`, `isKnown`, `resolve`, `title`) et le SDK garantit, pour toutes les apps, le même comportement :

| Garantie | Détail |
|---|---|
| app → Core | page d'ouverture annoncée (remplacement), puis chaque changement ; deux annonces identiques n'en font qu'une ; titre borné à 300 |
| Core → app | page demandée à l'ouverture (`initial` : lien, actualisation) puis chaque `goto` (retour/avance) ; **jamais** pour un chemin non interne |
| Pas d'écho | une page demandée par le Core n'est pas ré-annoncée au Core |
| Routeur asynchrone | la page tout juste ouverte est annoncée explicitement, jamais l'ancienne |
| Pages de repli (`resolve`) | si l'app affiche une autre page que celle demandée (état requis), le Core est **corrigé** par un remplacement, sans empiler d'entrée |
| Page introuvable (`isKnown`) | déléguée au Core, voir ci-dessous |
| Sans hôte / sans la capacité | ne fait rien |

Adaptateurs en production : tweakcn (routeur Next, mode `history`), Character Factory (vues par état ↔ chemins, mode `hash`, repli pour les vues qui exigent un personnage chargé), Penpot (routeur à query-string `/?screen=workspace&file-id=…` écrit par `pushState`/`replaceState`, mode `history` : l'adaptateur observe ces deux méthodes puisqu'elles ne déclenchent aucun événement).

**Apps dont la page ne tient que dans la query-string : `egen.navigation.bindHistory(options?)`** (client ≥ 0.6.0). Cas de Penpot : l'app reste à la racine, seul `screen` (et ses paramètres : `team-id`, `file-id`, `page-id`…) change d'une page à l'autre. Pour toute app routée par l'API History, la **page est le chemin ET la query-string** ; le SDK observe `pushState`/`replaceState`/`popstate`, ouvre une page demandée par le Core par `replaceState` + `popstate` (aucune entrée d'historique ajoutée par l'app) et n'a besoin d'aucun code propre à l'app. `ignoreParams` / `pageParams` écartent les paramètres qui ne définissent pas la page (zoom, panneau…) : les modifier n'est pas une navigation, et ils sont conservés quand le Core demande une page. Côté Core, le chemin annoncé `/?screen=…` donne l'URL `<base>/<route>/?screen=…` (paramètres sensibles retirés), restaurée telle quelle à l'actualisation et au retour/avance.

**Ce qui est partagé, dans les deux sens (routes, paramètres, fragment).** Le Core garde l'adresse complète `<base>/<route>/<chemin>?requête#fragment` : le chemin, la requête et le fragment annoncés par l'app y figurent tels quels, et le Core les rend à l'app à l'ouverture d'un lien, à l'actualisation et au retour/avance.

| Élément | App → Core (`report`) | Core → app (ouverture, `goto`) |
|---|---|---|
| Chemin (`/dossiers/42`) | oui | oui |
| Requête (`?onglet=historique`) | oui (hors paramètres sensibles) | oui |
| Fragment (`#haut`, ou `#/chemin` en mode `hash`) | oui | oui |
| Paramètres sensibles (`token`, `code`, `state`… + `sensitiveParams`) | **retirés** de l'adresse du Core | jamais renvoyés (ils n'y sont pas) |
| Paramètres qui ne définissent pas la page (zoom, panneau) | `ignoreParams` / `pageParams` du `bindHistory` : non annoncés, conservés au `goto` | — |
| Limites | chemin ≤ 2000, interne uniquement (jamais `//hôte`, schéma, espace) ; annonces limitées en fréquence | idem |

> ⚠️ **Piège constaté en conditions réelles (2026-11-29).** Avant d'écrire un adaptateur, lire **comment le routeur de l'app écrit l'URL**. Penpot a d'abord été déclaré en mode `hash` (hypothèse tirée d'anciennes versions) alors que ce fork range la page dans la query-string : le client n'écoutait que `hashchange`, rien ne bougeait dans l'URL du Core. `pushState`/`replaceState` sont silencieux : un adaptateur doit les observer (ou s'abonner au routeur de l'app), pas seulement écouter `hashchange`/`popstate`.

**Page introuvable : l'app délègue au Core.** Une app embarquée ne rend **jamais sa propre 404**. Quand elle ne connaît pas un chemin (route inconnue de son routeur, `goto` d'un chemin qu'elle ne sait pas rendre), elle appelle `egen.navigation.notFound(chemin?)` :

| Règle | Détail |
|---|---|
| Qui décide | l'**app** (seule à connaître ses routes) ; le Core ne devine jamais |
| Effet côté Core | il **remplace** l'entrée d'historique courante par `<base>/not-found?from=<route><chemin>` : sa page 404 (`esm-not-found-app`) s'affiche, « retour » ramène à la dernière bonne page, l'actualisation reste sur la 404 |
| Route réservée | `not-found` appartient au Core : l'outillage rejette une app qui la déclare comme `route` |
| Chemin transmis | normalisé, interne uniquement, **sans paramètre sensible** ; `from` ne sert qu'au diagnostic |
| Argument invalide | `//…`, URL absolue, `javascript:`, antislash… : `INVALID_ARGS`, rien n'atteint le Shell |
| Vue d'extension | un widget dans un slot ne détourne pas la page hôte : l'appel y est accepté **sans effet** |
| Sans Core (autonome) | l'app garde et affiche sa propre 404 ; elle n'appelle `notFound` que si `egen.connected` |
| Débit | limité comme `report` |

Implémentation : protocole `navigation.notFound` (≥ 0.6.0), hôte `onNotFound({ path })`, client `egen.navigation.notFound()` ; côté Core `esm-embed-app` (`lib/not-found.ts`, `EmbedFrame`) et `RESERVED_ROUTES` (`tools/external-apps.mjs`).

## 5 quinquies. Intents : ouvrir une page d'une autre app sans la connaître

Une app appelle `navigation.intent('dossier-ouvrir', { id: 42 })` : elle exprime ce qu'elle veut (`objet-action`), jamais où ça se trouve.
Le Shell choisit la destination ; l'app appelante ne peut ni la nommer ni la détourner.

- **Déclaration (app fournisseuse, manifeste v2)** : `"provides": [{ "intent": "dossier-ouvrir", "path": "/dossiers/:id", "query": ["onglet"] }]`. Le chemin est interne à l'app ; `:nom` est remplacé par le paramètre du même nom (valeur texte non vide ou nombre, encodée : une valeur ne sort jamais de son segment).
- **Paramètres de requête (`query`, D-06b)** : liste **fermée** des paramètres que le fournisseur accepte en plus du chemin. `navigation.intent('dossier-ouvrir', { id: 42, onglet: 'historique' })` donne `/dossiers/dossiers/42?onglet=historique`. Règles : ≤ 20 noms, sans doublon (casse ignorée), jamais un paramètre sensible (`token`, `code`… ni `navigation.sensitiveParams` de l'app : ils seraient retirés de l'adresse), jamais un nom déjà présent dans le chemin ; absent ou `null` : omis ; type autre que texte/nombre : `INVALID_ARGS`. Pourquoi une liste déclarée : une adresse fuit (historique, journaux, liens copiés) et le fournisseur doit rester maître de ce qu'il reçoit.
- **Approbation (opérateur)** : `external-apps.json` → `"intents": { "dossier-ouvrir": { "provider": "@civitas/esm-dossiers-app" } }`. Un intent n'existe que si l'opérateur l'approuve ET que le fournisseur le déclare. Un slug a un seul fournisseur (clé d'objet) : en cas de collision entre deux apps, seul le fournisseur approuvé est servi, l'autre est signalé.
- **Cas signalés au chargement** (`yarn sync:external`, `--strict` pour échouer) : intent déclaré mais non approuvé (sans effet, avertissement) ; approuvé mais non déclaré, ou fournisseur inconnu/rejeté (refusé, erreur) ; table invalide (refusée en bloc).
- **Chemin résultant** : `/<route du fournisseur><chemin>` (ex. `/dossiers/dossiers/42`), puis navigation comme `navigation.navigate`. Intent inconnu : `NOT_FOUND` ; paramètre manquant : `INVALID_ARGS`. Paramètres fournis ni dans le chemin ni dans `query` : écartés (jamais dans l'adresse).
- **Publication** : `embed-apps.json` porte `intents: { slug: { app, route, path, query } }`. Absente (ancien fichier), `navigation.intent` n'est pas servie ; en vue d'extension (widget dans un slot), elle ne l'est jamais.

## 6. Sécurité

1. **Règle d'or** (§2.0) : aucune identité, aucun jeton, aucun droit, aucun thème ni appel API ne transite par le Core.
2. **Moindre privilège** : accordé = demandé ∩ approuvé par l'opérateur (§7). Défaut = refus, sauf les capacités d'état d'interface en lecture marquées « accordé ».
3. **Poignée de main authentifiée** (source, origine exacte, nonce) ; port transféré seulement après validation ; une seconde `connect` est ignorée.
4. **Dispatch fermé** (§2.1) ; arguments validés par schéma avant tout appel ; pas d'`eval`, pas de résolution de chemin.
5. **Anti-abus** : limites §3.1, déconnexion après dépassement répété.
6. **Contributions** : approbation par slot, `meta` bornée, `iconUrl` même origine (§5 bis).
7. **Paramètres sensibles** : la règle `sensitiveParams` du doc 16 §5 reste en vigueur pour la navigation.
8. **Droits de l'iframe négociés** : `sandbox` et `allow` sont demandés par l'app et approuvés par l'opérateur (§7 bis) — jamais de droits figés dans le code, jamais d'auto-attribution.
9. **Sandbox et CSP** (doc 15 C3) : `frame-ancestors` côté app, `frame-src` côté Core ; `egen-embed-check --probe` le vérifie.
10. **Backends** : un backend d'app ne fait jamais confiance à l'iframe ; il valide le jeton Keycloak de l'utilisateur (§9).

## 7. `egen-config.json` : la déclaration publiée par l'app

> ⚠️ **Ne pas confondre** avec le `egen-config.json` du Core (`EGEN_CONFIG_FILE`, doc 15 A10) : celui-ci configure les apps **Module Federation** au runtime (`{ "<app>": { … } }`, servi à `<spa>/config.json`). Ici, `egen-config.json` est le fichier de **déclaration d'intégration** qu'une app **embarquée** publie à la racine de **sa propre** URL — deux fichiers, deux rôles, deux endroits.

**Voie normale : l'app sert elle-même son fichier de déclaration.** À la racine de son URL, l'app expose `egen-config.json` — un seul fichier qui rassemble tout ce que le Core doit savoir pour l'intégrer : identité, route, navigation, capacités demandées, contributions d'extensions, configuration publique et droits d'iframe demandés.

```json
{
  "manifestVersion": 1,
  "name": "@civitas/esm-studio-app",
  "version": "1.2.0",
  "title": "Theme Studio",
  "url": "https://studio.exemple.org",
  "route": "studio",
  "technology": "nextjs",
  "navigation": { "mode": "history", "basePath": "/", "sensitiveParams": ["invite"] },
  "placement": { "rail": "left", "group": "tools", "icon": "Palette" },
  "capabilities": {
    "events": { "publish": ["app.studio.*"], "subscribe": ["core.*"] },
    "notifications": {},
    "extensions": { "discover": ["topbar-nav-slot"] }
  },
  "extensions": [
    { "name": "chip", "slot": "topbar-actions-slot", "view": "/_egen/chip", "height": 48 }
  ],
  "iframe": {
    "sandbox": ["allow-downloads", "allow-modals", "allow-popups-to-escape-sandbox"],
    "allow": ["clipboard-read", "clipboard-write", "fullscreen"]
  },
  "config": { "studioApi": "https://api.exemple.org" }
}
```

Règles de forme (validées par `validateManifest`, doc 17 §7 historique) : `manifestVersion: 1` ; `name` = nom de paquet ; `version` semver ; `title` ≤ 100 ; `url` https sans identifiants ; `route` minuscules/chiffres/tirets (≤ 64) ; `technology` ∈ `nextjs|react|vue|angular|static|other` ; `navigation.mode` ∈ `none|history|hash` ; `extensions[]` ≤ 20 contributions (`meta` ≤ 4 Ko, `iconUrl` https même origine) ; `config` ≤ 8 Ko, rien de secret.

**Second recours : la déclaration côté Core.** Si l'app n'a pas publié `egen-config.json` (ou pour la figer avant mise en production), l'opérateur peut déclarer l'app dans `external-apps.json` — c'est aussi **le seul endroit où les droits sont approuvés** :

```json
{ "embed": [ {
    "manifest": "https://studio.exemple.org/egen-config.json",
    "grants": {
      "notifications": {},
      "events": { "publish": ["app.studio.*"], "subscribe": ["core.*"] },
      "extensions": { "discover": ["topbar-nav-slot"], "contribute": ["topbar-nav-slot", "shell-rail-left-slot", "topbar-actions-slot"] },
      "iframe": { "sandbox": ["allow-downloads", "allow-modals", "allow-popups-to-escape-sandbox"],
                  "allow": ["clipboard-read", "clipboard-write", "fullscreen"] }
    },
    "limits": { "requestsPerSecond": 50 },
    "config": { "studioApi": "https://api.exemple.org" }
} ] }
```

- Les **droits effectifs** (capacités et iframe) = demandé ∩ approuvé, calculés dans le navigateur par le protocole (une seule implémentation : `effectiveGrants` pour les capacités, `effectiveIframe` pour l'iframe). Le verrou `external-apps.lock.json` fige : déclaration (SHA-256), plafond approuvé, limites, `config`.
- Une déclaration modifiée sans nouvelle synchro → **rejet au démarrage** (même logique que les bundles hébergés, doc 15 A7).
- Plus de paquet wrapper : l'app générique `@egen-civitas/esm-embed-app` fabrique la page et monte l'hôte ; `serve-prod` fusionne pages et extensions dans le registry et publie `<spa>/embed-apps.json`.

### 7 bis. Droits de l'iframe : `sandbox` et `allow` négociés

Une iframe est enfermée par deux attributs posés par le parent : `sandbox` (ce que l'app peut faire : scripts, téléchargements, dialogues, popups…) et `allow` (permissions riches : presse-papiers, plein écran, caméra…). **Ces droits ne sont pas figés dans le code** : ils se négocient comme les capacités — l'app **demande**, l'opérateur **approuve**, le Core **applique** l'intersection.

| Étape | Où | Contenu |
| --- | --- | --- |
| Demande | `egen-config.json` → `iframe.sandbox[]`, `iframe.allow[]` | jetons demandés par l'app |
| Approbation | `external-apps.json` → `grants.iframe.sandbox[]`, `grants.iframe.allow[]` | plafond de l'opérateur (`false` = rien d'accordé) |
| Calcul | navigateur, `effectiveIframe` (protocole ≥ 0.5.0) | effectif = demande ∩ plafond, chaque jeton validé par **liste blanche** |
| Application | `esm-embed-host` → attributs de l'iframe | `sandbox="…"`, `allow="…"` |

Règles :

- **Liste blanche stricte** des jetons `sandbox` et `allow` (validée côté protocole et outillage) : une app ne peut jamais s'auto-accorder un droit, ni une permission `allow` non prévue — ce qui casserait l'isolation. Le socle par défaut (`allow-scripts allow-same-origin allow-forms allow-popups`) s'applique à toute app ; les droits négociés peuvent l'**étendre** (`allow-downloads`, `allow-modals`, `allow-popups-to-escape-sandbox`, `clipboard-*`, `fullscreen`…) **uniquement** si l'opérateur les a approuvés.
- `allow-same-origin` + `allow-scripts` ensemble neutralisent le sandbox : ce couple n'est jamais accordé à une app d'une origine différente du Shell sans revue explicite de l'opérateur (le protocole journalise l'avertissement existant de `esm-embed-host`).
- Chaque jetion est journalisée dans `external-apps.status.json` (demandé vs approuvé) pour revue opérateur.
- Cas réel : Penpot, tweakcn et Character Factory demandent `allow-downloads`, `allow-modals`, `allow-popups-to-escape-sandbox` et `allow="clipboard-read; clipboard-write; fullscreen"` — impossibles avec le sandbox par défaut.

## 8. Paquets

| Paquet | Dépôt | Rôle | Dépendances |
| --- | --- | --- | --- |
| `@egen-civitas/esm-embed-protocol` | Framework | types, enveloppes, catalogue de 10 capacités (+ `REMOVED_CAPABILITIES`), validateurs, manifeste et contributions d'extension, négociation, moteur RPC pur | aucune |
| `@egen-civitas/esm-embed-client` | Framework | côté app : `connectToEgen()`, façades typées par capacité, mode autonome, liaison `/react` (`useEgenLocale`, `useEgenExtensions`, `useEgenEvent`) | protocole |
| `@egen-civitas/esm-embed-host` | Framework | côté Core : iframe, poignée de main, application des grants, interfaces de fournisseurs (`HostProviders`), navigation partagée, compatibilité du pont 1.1 (sans session) | protocole |
| `@egen-civitas/esm-embed-testing` | Framework | hôte de test en mémoire, suite de conformité, simulateur (`egen-embed-sim`), vérificateur (`egen-embed-check`) | protocole, client, host |
| `@egen-civitas/esm-embed-app` | Core | app générique : page, vues d'extension, panneau de rail, entrée de navigation ; adaptateurs sur les services du Core | host, protocole |

`esm-nextjs-utils` est déprécié (P6.4) puis supprimé (P8) avec le pont 1.1 de l'hôte, une fois aucune app déployée ne l'utilisant ; `esm-integration-utils` reste (apps Module Federation). L'hôte est embarqué dans `esm-embed-app` (Core), pas dans le Shell : la chaîne de release d'une nouvelle capacité se réduit à Framework → Core.

## 9. Identité, droits et thème : les obtenir sans le SDK

Ces éléments ne viennent pas du Core ; une app embarquée les obtient **à leur source**. Recommandations (à valider avec la configuration réelle du realm Keycloak) :

1. **Identité (SSO).** L'app est un client OIDC public du **même realm** Keycloak que le Core : Authorization Code + PKCE (par exemple `keycloak-js`, `onLoad: 'check-sso'` avec `silent-check-sso.html`). Si une session Keycloak existe, la connexion est transparente. **Contrainte navigateur** : en iframe, les cookies Keycloak sont « tiers » s'ils ne sont pas du même site ; les navigateurs les bloquent. Hébergez donc l'app sur le **même domaine enregistrable** que Keycloak et le Core (ex. `studio.egen.exemple.org` pour `auth.egen.exemple.org`), ce qui rend les cookies « même site ». À défaut : redirection de la fenêtre entière vers Keycloak.
2. **Droits.** Rôles et privilèges sont des claims du jeton ; le **backend de l'app** valide le jeton (signature, audience, expiration) et applique les droits. L'iframe n'est jamais une source de vérité.
3. **Thème.** L'app interroge directement le service de thèmes (source décentralisée) ; elle n'attend pas qu'on le lui transmette.
4. **Appels API.** Avec **son** jeton Keycloak. Le Core ne relaie aucun appel authentifié.

## 10. Qualité et vérification

| Niveau | Moyen |
| --- | --- |
| Unitaire | Vitest ; le transport de test est un **vrai `MessageChannel`** (aucune simulation de fenêtre pour le RPC) |
| Poignée de main | tests avec fenêtres simulées (comme `esm-nextjs-utils`) : source, origine, nonce, double `connect`, délai dépassé → repli 1.1 |
| Conformité | suite `esm-embed-testing` exécutable contre n'importe quelle app (SDK ou implémentation tierce) |
| Développement d'app | simulateur d'hôte : l'app se développe seule, sans Core |
| Navigateur réel | Playwright (phase 7) : iframe, poignée de main, thème, événements, navigation F5/retour |

## 11. Ce qui ne change pas

- Mode Module Federation (docs 05, 13), `external:sync`, verrou, validation des bundles.
- Protocole 1.1 et script `egen-bridge.js` : **en voie de retrait** (décision du 2026-11-26, voie unique SDK). Le pont 1.1 dans `esm-embed-host` est conservé tant qu'une app déployée l'utilise encore ; sa suppression est planifiée (doc 18, P8).
- Règle de release du doc 16 §8 (Framework → Core) : simplifiée, pas supprimée.
