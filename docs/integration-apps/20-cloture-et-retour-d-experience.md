# 20 — Clôture et retour d'expérience : la voie unique SDK (P7.5)

> Bilan du chantier décidé le 2026-11-26 ([17](17-sdk-embed-protocole-v2.md), [18](18-plan-phases-sdk-embed.md)). État au 2026-11-28.

## 1. Résultat

Une app embarquée dans le Core n'a plus qu'**une seule** façon de s'intégrer : elle **publie** `egen-config.json`, elle parle au Core par le SDK `@egen-civitas/esm-embed-client` (protocole v2, 11 capacités), et l'opérateur **approuve** le plafond de ses droits (capacités, contributions, droits d'iframe) dans `external-apps.json`. Les enveloppes par app, le pont 1.1 (`esm-nextjs-utils`, `egen-bridge.js`) et l'ancienne couche IA du Core sont supprimés.

| Dépôt | Ce qui a changé | Réf. |
|---|---|---|
| Framework | droits d'iframe `sandbox`/`allow` négociés (protocole 0.5), retrait du pont 1.1 et de `esm-nextjs-utils`, contrôle de la déclaration publiée (`egen-embed-check --probe`, testing 0.6), fuzzing et gardes robustes (protocole 0.5.1) | PR #160, #165 |
| Core | outillage (`external:sync`, validation des droits d'iframe, source `url`/`manifest`/`declaration`), `EmbedFrame` applique `effectiveIframe`, `external-apps.json` en entrées `embed`, parité des listes blanches testée | PR #151 |
| tweakcn | `/egen-config.json` (route Next dynamique), client SDK (navigation, langue, toasts via le Core), enveloppe et pont supprimés | PR #1, #2 |
| Character Factory | déclaration rendue au démarrage, client SDK (langue + **navigation partagée** en mode `hash`), identité alignée sur le Core (`character-factory`), enveloppe et archive de l'ancienne intégration supprimées | PR #1, #2, #3 |
| Penpot | déclaration rendue au démarrage (opt-in) ; **client SDK de navigation partagée** (mode `history` : le routeur de Penpot écrit la query-string) chargé par `js/config.js` dans une iframe, sans modifier le frontend ClojureScript | `2d3cbfac60`, `b9a58e4b86`, PR #1, #3 |

Versions publiées : `esm-embed-protocol` 0.5.1, `esm-embed-host` 0.5.0, `esm-embed-client` 0.3.1, `esm-embed-testing` 0.6.0. Tests : 182 côté Framework (72 + 45 + 22 + 43), 65 côté outils du Core, plus ceux des apps.

## 2. Décisions à retenir

1. **L'app déclare, l'opérateur approuve, le Core applique l'intersection.** Aucun droit n'est figé dans le code, aucune auto-attribution.
2. **Règle d'or** : identité, jeton, droits, thème et appels API ne transitent jamais par le SDK.
3. **Un seul calcul** : `effectiveGrants` et `effectiveIframe` vivent dans le protocole ; le Core et l'hôte les appellent. L'outillage du Core garde des listes blanches miroir, **vérifiées par un test de parité** contre le protocole publié.
4. **Source de la déclaration** : l'app elle-même (`<url>/egen-config.json`, voie normale) ; sinon une `declaration` écrite par l'opérateur dans le Core (second recours, figée dans le verrou).
5. **`placement.group` est un libellé** (« Conception ») ; l'identifiant en est dérivé.
6. **Navigation partagée** : Penpot en mode `history` (son routeur écrit `/?screen=…` par `pushState`/`replaceState`, silencieux : l'adaptateur les observe) et Character Factory en mode `hash` (vues par état : chaque vue a un chemin, seules celles qui n'exigent pas de personnage chargé s'ouvrent par lien). Penpot : le client est injecté par `config.js`, pas par `sub_filter` (qui ne s'applique pas aux fichiers `gzip_static`).
7. **Navigation clés en main pour les apps routées par l'historique** : `egen.navigation.bindHistory()` traite le chemin **et** la query-string comme la page (Penpot reste à la racine, seul `screen` change) ; aucun code d'adaptation à écrire.
8. **Une seule implémentation de la navigation** : `egen.navigation.bind` (client 0.5). Les trois apps avaient chacune refait la même colle (annonce, `goto`, anti-écho, chemins sûrs) : elle vit désormais dans le SDK, testée une fois, et chaque app ne fournit qu'un adaptateur de quelques lignes.
9. **Page introuvable = contrat, pas un cas particulier** : l'app signale (`navigation.notFound`), le Core affiche SA 404 par remplacement d'historique (route réservée `not-found`). Limite : la 404 de Penpot est un état interne de son SPA, non détectable sans toucher à son frontend.
10. **Identités = celles déjà en vigueur dans le Core** (`penpot`, `character-factory`) : la déclaration de chaque app a été alignée dessus, pas l'inverse, pour ne rien casser en production.

## 3. Ce qui a coûté du temps (retour d'expérience)

- **Une hypothèse non vérifiée sur le routeur d'une app** : Penpot déclaré en mode `hash` d'après d'anciennes versions, alors que ce fork écrit la query-string par `pushState`. Les tests unitaires (faux hôte, faux `window` à hash) passaient ; seul un essai en conditions réelles l'a révélé. Leçon : lire le routeur de l'app avant d'écrire l'adaptateur, et tester l'adaptateur avec un faux historique **fidèle** (écritures silencieuses), pas avec les événements qu'on suppose.
- **Deux sources de vérité pour les mêmes listes** (outillage du Core et protocole) : source de dérive certaine ; réglée par le test de parité, qui doit rester vert à chaque évolution des listes.
- **Un validateur strict, un outillage tolérant** : le protocole exige https, le Core tolère `http://localhost` en développement ; chaque app doit gérer ce cas pour son propre point d'entrée.
- **Le verrou** (`external-apps.lock.json`) fige le SHA-256 de la déclaration : une déclaration servie avec du cache ou modifiée à chaud provoque un rejet au démarrage. D'où `Cache-Control: no-store` et le rappel de `egen-embed-check`.
- **Plusieurs sessions en parallèle** : des changements concurrents (nettoyage IA, déclaration de Penpot) ont rendu une partie du travail local obsolète. Règle appliquée : `git pull` avant chaque étape, abandon d'un prototype plutôt que doublon.
- **Environnement de travail sans `yarn`** : le lockfile du Core a dû être régénéré par un workflow temporaire. Un `yarn install` fonctionnel en local évite ce détour.

## 3 bis. Diagnostic d'une intégration muette

Une intégration qui ne fait rien doit le dire. Dans l'ordre :

| Où | Signal | Cause et correction |
|---|---|---|
| console de l'iframe (`[egen-embed]`) | `aucune réponse du Shell en 5000 ms` | liste les quatre causes probables avec le nom et les origines utilisés |
| console du **Core** | `l'app s'annonce « X » mais le Core attend « Y »` | verrou périmé après une reconstruction d'image : `yarn external:sync` |
| console du **Core** | `l'iframe parle depuis A alors que le Core attend B` | l'app est ouverte depuis une autre URL que celle déclarée (`localhost` ≠ `127.0.0.1`) |
| `yarn external:check` | `dérive : le manifeste de … a changé (name : … → …)` | même cause, détectée avant d'ouvrir le navigateur |

## 4. Reste à faire

| Sujet | Détail |
|---|---|
| **P7.1 / P8.9** | tests navigateur (Playwright) : poignée de main, navigation (clic, F5, retour, lien partagé), droits d'iframe effectifs, notifications, sur les trois apps **déployées** ; `yarn external:check` propre sur un environnement réel |
| **P8.10** | relecture finale des docs 05 et 12 après le premier déploiement des trois apps en `kind: embed` |
| **Opérateur** | `npm deprecate` des versions publiées de `esm-nextjs-utils` ; reconstruire les images Penpot et Character Factory pour activer le client de navigation ; puis, option, remplacer les `declaration` inline de `external-apps.json` par `url`/`manifest` (voie normale : l'app publie sa déclaration, plus de double saisie) |

Revue de sécurité : [19](19-revue-securite-sdk-embed.md).
