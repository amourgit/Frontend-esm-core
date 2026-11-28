# 20 — Clôture et retour d'expérience : la voie unique SDK (P7.5)

> Bilan du chantier décidé le 2026-11-26 ([17](17-sdk-embed-protocole-v2.md), [18](18-plan-phases-sdk-embed.md)). État au 2026-11-28.

## 1. Résultat

Une app embarquée dans le Core n'a plus qu'**une seule** façon de s'intégrer : elle **publie** `egen-config.json`, elle parle au Core par le SDK `@egen-civitas/esm-embed-client` (protocole v2, 11 capacités), et l'opérateur **approuve** le plafond de ses droits (capacités, contributions, droits d'iframe) dans `external-apps.json`. Les enveloppes par app, le pont 1.1 (`esm-nextjs-utils`, `egen-bridge.js`) et l'ancienne couche IA du Core sont supprimés.

| Dépôt | Ce qui a changé | Réf. |
|---|---|---|
| Framework | droits d'iframe `sandbox`/`allow` négociés (protocole 0.5), retrait du pont 1.1 et de `esm-nextjs-utils`, contrôle de la déclaration publiée (`egen-embed-check --probe`, testing 0.6), fuzzing et gardes robustes (protocole 0.5.1) | PR #160, #165 |
| Core | outillage (`external:sync`, validation des droits d'iframe, source `url`/`manifest`/`declaration`), `EmbedFrame` applique `effectiveIframe`, `external-apps.json` en entrées `embed`, parité des listes blanches testée | PR #151 |
| tweakcn | `/egen-config.json` (route Next dynamique), client SDK (navigation, langue, toasts via le Core), enveloppe et pont supprimés | PR #1, #2 |
| Character Factory | déclaration rendue au démarrage, client SDK (langue), enveloppe et archive de l'ancienne intégration supprimées | PR #1, #2 |
| Penpot | déclaration rendue au démarrage (opt-in), sans client SDK | `2d3cbfac60`, `b9a58e4b86` |

Versions publiées : `esm-embed-protocol` 0.5.1, `esm-embed-host` 0.5.0, `esm-embed-client` 0.3.1, `esm-embed-testing` 0.6.0. Tests : 182 côté Framework (72 + 45 + 22 + 43), 65 côté outils du Core, plus ceux des apps.

## 2. Décisions à retenir

1. **L'app déclare, l'opérateur approuve, le Core applique l'intersection.** Aucun droit n'est figé dans le code, aucune auto-attribution.
2. **Règle d'or** : identité, jeton, droits, thème et appels API ne transitent jamais par le SDK.
3. **Un seul calcul** : `effectiveGrants` et `effectiveIframe` vivent dans le protocole ; le Core et l'hôte les appellent. L'outillage du Core garde des listes blanches miroir, **vérifiées par un test de parité** contre le protocole publié.
4. **Source de la déclaration** : l'app elle-même (`<url>/egen-config.json`, voie normale) ; sinon une `declaration` écrite par l'opérateur dans le Core (second recours, figée dans le verrou).
5. **`placement.group` est un libellé** (« Conception ») ; l'identifiant en est dérivé.
6. **Penpot sans client** : l'iframe seule, aucune capacité. Une navigation partagée par injection nginx du client est possible plus tard.

## 3. Ce qui a coûté du temps (retour d'expérience)

- **Deux sources de vérité pour les mêmes listes** (outillage du Core et protocole) : source de dérive certaine ; réglée par le test de parité, qui doit rester vert à chaque évolution des listes.
- **Un validateur strict, un outillage tolérant** : le protocole exige https, le Core tolère `http://localhost` en développement ; chaque app doit gérer ce cas pour son propre point d'entrée.
- **Le verrou** (`external-apps.lock.json`) fige le SHA-256 de la déclaration : une déclaration servie avec du cache ou modifiée à chaud provoque un rejet au démarrage. D'où `Cache-Control: no-store` et le rappel de `egen-embed-check`.
- **Plusieurs sessions en parallèle** : des changements concurrents (nettoyage IA, déclaration de Penpot) ont rendu une partie du travail local obsolète. Règle appliquée : `git pull` avant chaque étape, abandon d'un prototype plutôt que doublon.
- **Environnement de travail sans `yarn`** : le lockfile du Core a dû être régénéré par un workflow temporaire. Un `yarn install` fonctionnel en local évite ce détour.

## 4. Reste à faire

| Sujet | Détail |
|---|---|
| **P7.1 / P8.9** | tests navigateur (Playwright) : poignée de main, navigation (clic, F5, retour, lien partagé), droits d'iframe effectifs, notifications, sur les trois apps **déployées** ; `yarn external:check` propre sur un environnement réel |
| **P8.10** | relecture finale des docs 05 et 12 après le premier déploiement des trois apps en `kind: embed` |
| **Opérateur** | `npm deprecate` des versions publiées de `esm-nextjs-utils` ; déclarer en production les entrées `embed` de Penpot et de Character Factory (seule celle de tweakcn figure dans `external-apps.json`) avec leurs URL publiques |
| **Option** | client SDK pour Penpot (navigation partagée) |

Revue de sécurité : [19](19-revue-securite-sdk-embed.md).
