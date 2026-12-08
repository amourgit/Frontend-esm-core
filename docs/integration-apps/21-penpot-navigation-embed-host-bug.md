# Penpot embarqué — diagnostic navigation Core ↔ app

> **Statut : diagnostic terminé, correctif non appliqué.**
> Ce document consigne **uniquement des constatations** (observations,
> mesures, résultats de tests), pas la solution. Il est destiné aux
> développeurs qui prendront le relais.
>
> Date : 2026-12-08. Périmètre : `Frontend-esm-core` (Shell + apps) et
> `Frontend-esm-framework` (packages `esm-embed-*`, lecture seule).

---

## 1. Symptôme rapporté

- La route Core `/egen-civitas/spa/penpot` charge l'app Penpot dans une
  iframe (`http://localhost:9001`).
- **Core → app : fonctionne.** Naviguer vers `/penpot/dashboard` fait
  charger `localhost:9001/dashboard` dans l'iframe.
- **App → Core : ne fonctionne pas.** Un `history.pushState` dans Penpot
  ne fait pas bouger l'URL Core.
- Console Penpot (iframe) :
  `[egen-embed] « penpot » : aucune réponse du Shell en 5000 ms`
  (timeout du handshake côté client), puis plus rien.
- Console Core : silencieuse sur `[egen-embed]` (aucun warning de rejet
  de message).

## 2. Environnement de reproduction

- `tools/serve-prod.mjs` sur `http://localhost:8080` (build de
  production servi depuis `dist/`).
- Penpot en Docker sur `http://localhost:9001`
  (`docker-proxy 127.0.0.1:9001 → container:8080`).
- Tests automatisés via **Playwright + Chrome système**
  (`/usr/bin/google-chrome`, headless).
- Auth : la SPA redirige vers `/login` sans session. Contournement :
  `window.egenDevNoAuth = true` injecté **avant** les scripts de la page
  (via `page.addInitScript` ou réécriture du HTML servi — voir §6, piège
  n°1).
- iframe cross-origin vers `localhost:9001` : Chrome headless bloque par
  `ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` tant que la permission
  playwright `local-network-access` n'est pas accordée au contexte
  (`browser.newContext({ permissions: ['local-network-access'] })`).

## 3. Inventaire des déclarations (toutes conformes)

| Élément | Valeur constatée | Conforme |
|---|---|---|
| `egen-config.json` Penpot | `name: "penpot"`, `url: http://localhost:9001`, `route: penpot`, nav mode `history` | oui |
| `embed-apps.json` (Core) | entrée `penpot` **sans** clé `capabilities` | oui — voir note |
| Sandbox iframe | `allow-scripts allow-same-origin allow-forms allow-popups` + extras approuvés | oui |
| Bundle Penpot | `/js/egen-embed.js?v=1c8427613ff8` → `connectToEgen({moduleName:"penpot", hostOrigins, capabilities:["navigation"]})` → `egen.navigation.bindHistory()` | oui |
| Versions workspace | `esm-embed-protocol@0.15.0`, `esm-embed-client@0.14.0`, `esm-embed-host@0.13.0` | — |

Note : `embed-apps.json` n'a pas de `capabilities` pour penpot, mais
`navigation` est un **defaultGrant** — il est accordé de toute façon
(`effectiveGrants` dans `esm-embed-protocol/src/manifest.ts`). Les grants
jouent **après** le handshake ; ils n'expliquent ni le timeout ni la
fermeture.

## 4. Protocole filaire (vérifié des deux côtés)

- Protocole d'encapsulation : `egen:2` — **identique** côté client Penpot
  et côté host Core.
- Versions SDK : Penpot embarque `esm-embed-client@0.8.0` +
  `esm-embed-protocol@0.7.0` (bundle npm prébuildé dans
  `docker/images/files/egen-embed/`). Character Factory, qui fonctionne,
  est en SDK `0.5.0`. **Écart de version important, mais sans skew de
  protocole** : `parseConnect`, `parsePort`, codes `denied`
  (`UNKNOWN|VERSION|NOT_APPROVED|UNAVAILABLE`) et format RPC
  (`{t:"req|res|sub|unsub|bye"}`) sont compatibles entre 0.7.0 et 0.15.0.
- Handshake : `probe → hello (nonce, protocols) → connect (nonce,
  sdkVersion, protocol, requested[]) → port (granted[], denied[],
  hostVersion)` via `postMessage` puis `MessageChannel`.

## 5. Expérience decisive : host minimal vs host réel

Une page de test `egen-debug.html` déposée dans
`packages/shell/esm-app-shell/dist/` (servie sur `localhost:8080`, donc
origine autorisée) embarquait Penpot avec la **même sandbox** et
réimplémentait à la main le côté host du handshake.

**Résultat : le handshake aboutit.**

```
probe → hello → connect {sdk:"0.8.0", requested:["navigation"]} → port granted
```

→ **Le client Penpot (SDK 0.8.0) est innocent.** Le bug est dans le host
Core. Les 2 warnings console
`postMessage … target origin does not match` pour `127.0.0.1` et
`0.0.0.0` sont les sondes du client vers les origines candidates qui ne
correspondent pas — bruit inoffensif.

## 6. Reproduction sur la vraie route + pièges rencontrés

Sur `/egen-civitas/spa/penpot` (avec bypass auth + permission LNA) :

- `egen-embed.js` est bien chargé et exécuté dans l'iframe.
- **Pas de timeout** `[egen-embed] … aucune réponse` — le handshake
  aboutit dans la vraie page (contrairement au premier essai où il
  timeout : cause identifiée au §7, piège n°1).
- Core → app : OK. App → Core : KO.

### Pièges de débogage (à connaître pour reproduire)

1. **`egenDevNoAuth` écrasé par le HTML servi.**
   `tools/serve-prod.mjs` injecte
   `Object.assign(window, {"egenDevNoAuth":false,…})` depuis la variable
   d'env `EGEN_DEV_NO_AUTH` (l. ~244). Un `addInitScript` qui pose le
   flag est écrasé. Contournement : `page.route` sur les documents,
   réécriture de la réponse HTML (`"egenDevNoAuth":false` → `true`).
   Sans ça, le guard de route redirige vers `/login` **avant même** que
   la session soit fetchée (constaté : aucune requête `/ws/` n'est
   émise).
2. **Service worker + cache immuable.** Le shell enregistre
   `service-worker.js` (`window.serviceWorkerEnabled`, env
   `EGEN_SERVICE_WORKER` de serve-prod). Les chunks hashés sont servis
   avec `Cache-Control: public, max-age=31536000, immutable`. Après
   modification d'un chunk, il faut unregister le SW **et** purger
   `caches`, puis reload — et vérifier que le SW ne s'est pas
   ré-enregistré. Flag Chromium `--disable-features=ServiceWorker`
   n'a **pas** empêché l'enregistrement (1 registration observée).
3. **Double copie des chunks.** `apps/esm-embed-app/<chunk>.js` est
   servi par serve-prod depuis `packages/apps/esm-embed-app/dist/`
   (`mounts.set(dir, distDir)`, serve-prod.mjs l. ~99-111). Une copie
   supplémentaire existe dans
   `packages/shell/esm-app-shell/lib/esm-embed-app/` (produite par le
   build shell). Toute retouche manuelle d'un chunk est **écrasée au
   prochain build** (observé : patchs annulés, fichiers revenus à leur
   taille d'origine).
4. Le serveur `serve-prod` tourne dans le terminal de
   l'utilisateur (`yarn start:prod`, PID actif) — ne pas le redémarrer
   sans accord ; `PORT`/`HOST` sont configurables par env si besoin
   d'une seconde instance (attention : `hostOrigins` côté Penpot et
   `frame-ancestors` sont liés à l'origine `localhost:8080`).

## 7. Instrumentation RPC (preuve du mécanisme)

`page.addInitScript` sur toutes les frames patchant
`MessagePort.prototype.postMessage` (et le setter `onmessage`) a
capturé le trafic du `MessageChannel` du handshake.

Séquence observée (côté Penpot, `[P-RPC]`) :

```
out {"t":"req","id":1,"cap":"navigation","m":"report","a":["/",{"replace":true,…}]}
out {"t":"sub","id":2,"cap":"navigation","ev":"goto"}
in  {"t":"req", …}  → out {"t":"res","id":1,"ok":true}
in  {"t":"sub", …}  → out {"t":"res","id":2,"ok":true,"v":1}
out {"t":"bye"}          ← envoyé par le CORE
in  {"t":"bye"}
```

Le RPC fonctionne **parfaitement** jusqu'au `bye`. Après lui, tout appel
est rejeté silencieusement côté client (`.catch(swallow)` dans
l'annonce de navigation) — d'où le silence radio observé.

### Stack du `bye` (chunk `apps/esm-embed-app/7756.js`, offsets dans le fichier minifié)

```
MessagePort.postMessage
  7756.js:1:62734   RpcEndpoint.send → port.postMessage({t:"bye"})
  7756.js:1:61928   RpcEndpoint.close('local')
  7756.js:1:18233   HostConnection.reset() → rpc.close()
  7756.js:1:3794    HostConnection.hello() → this.reset()
  7756.js:1:31272   HTMLIFrameElement.n  ← listener 'load' de l'iframe
```

Correspondance avec les sources :

- `Frontend-esm-framework/packages/framework/esm-embed-host/src/host.ts`
  (fonction `mount` — dans le bundle, le listener
  `iframe.addEventListener('load', () => connection.hello())`,
  dist `host.js` l. ~501-505).
- `…/esm-embed-host/src/connection.ts` :
  - `hello()` l. 47-52 : `this.reset()` **inconditionnel** puis nouvel
    `hello` ;
  - `reset()` l. 126-131 : `this.rpc?.close()` → envoi `bye`,
    `state = 'idle'` ;
  - `connected` getter l. 121-123 :
    `state === 'connected' && !!this.rpc && !this.rpc.closed`.

## 8. Cause racine (constatée, non corrigée)

**Le host ferme la connexion immédiatement après l'avoir ouverte, sur
l'événement `load` de l'iframe.**

Mécanisme :

1. L'iframe Penpot est insérée ; `egen-embed.js` (module) s'exécute tôt
   pendant le parsing → probes → `hello` → `connect` → `port` →
   connexion RPC **établie**.
2. L'événement `load` de l'iframe n'arrive qu'à la **fin du chargement
   complet** du document Penpot (toutes les ressources : images, fonts,
   wasm…), plusieurs secondes plus tard.
3. Le listener `load` appelle `connection.hello()`, qui appelle
   `reset()` **sans condition** → `rpc.close()` → `bye` →
   `state = 'idle'`, puis un nouveau `hello` est posté.
4. Le client Penpot est déjà `done` (handshake terminé) : il ignore le
   nouveau `hello`. La connexion est morte ; le client croit être
   connecté. Tous les `report`/`goto` suivants sont des no-ops.

**C'est une course** : si `load` se déclenche avant la fin du
handshake, tout va bien. Selon le timing (poids de la page, cache), le
bug est intermittent — ce qui explique qu'il ait pu « marcher parfois ».

Conséquence secondaire : Core → app continuait de fonctionner dans le
test car le `goto` Core→iframe n'utilise pas le RPC (listener
`single-spa:routing-event`/`popstate` côté host → `iframe.src` ou event
local) — la moitié visible de la synchro survit à la fermeture RPC.

## 9. Ce qui a été tenté pour vérifié le fix (non concluant)

Pour isoler la correction sans attendre une release du package :

1. Patch manuel des chunks minifiés `7756.js`
   (`hello()` → `this.connected || this.reset()`) dans
   `packages/apps/esm-embed-app/dist/` **et**
   `packages/shell/esm-app-shell/lib/esm-embed-app/` — servi vérifié par
   `curl` (taille 70911 o vs 70895 o originale), mais les runs
   Playwright ont continué d'exécuter l'ancien code à cause du
   service worker (§6 piège n°2), puis les fichiers ont été **régénérés
   par un build** (§6 piège n°3) avant un retest concluant.
2. Patch de `node_modules/@egen-civitas/esm-embed-host/dist/connection.js`
   (`if (this.connected) return;` en tête de `hello()`) — fait, mais le
   rebuild d'`esm-embed-app` qui aurait embarqué le patch a écrasé les
   dist avant le retest. **La correction n'a jamais été validée de bout
   en bout.**

## 10. Points d'attention pour la suite (constats, pas prescriptions)

- Le code fautif vit dans `esm-embed-host` (package npm
  `@egen-civitas/esm-embed-host@^0.13.0`, sources dans le repo
  `Frontend-esm-framework`, `packages/framework/esm-embed-host/src/`).
  `esm-embed-app` ne contient **pas** le `mount()`/`hello()` — il ne fait
  qu'appeler `createEmbedHost` (`src/embed-frame.component.tsx`).
- `hello()` est aussi appelé sur `probe` en état `idle` et re-posté en
  état `hello` — toute garde ajoutée doit préserver ces chemins.
- Cas limite non traité par un simple garde `connected` : si **l'app
  recharge son propre document** (iframe.same-document → nouveau
  document), l'ancienne connexion RPC peut rester « connected » côté
  host jusqu'à détection par heartbeat (~30-60 s) ; le nouveau client
  probe en état `connected` et sera ignoré. À évaluer lors du fix.
- Ne pas oublier le double cache (SW + immutable) lors de la validation :
  après rebuild, purger SW/caches du navigateur de test.

## 11. Artefacts de debug créés (à supprimer)

Créés à la racine de `Frontend-esm-core` pendant l'investigation :

- `probe-auth.mjs`, `probe-debug.mjs`, `probe-nav.mjs`,
  `chunkcheck.mjs`, `swcheck.mjs`
- `packages/shell/esm-app-shell/dist/egen-debug.html` (page de test,
  non versionnée — `dist/` est ignoré)

Fichiers temporaires hors repo : `/tmp/sdk080`, `/tmp/sdk070`
(sources des tarballs `esm-embed-client`/`protocol` 0.8.0/0.7.0 pour
comparaison), `/tmp/probe-out*.txt`.
