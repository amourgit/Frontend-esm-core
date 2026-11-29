# 19 — Revue de sécurité du SDK embed (P7.4)

> Revue de la liste de contrôle du [doc 17 §6](17-sdk-embed-protocole-v2.md), faite le 2026-11-28 sur les versions publiées `esm-embed-protocol` 0.5.1, `esm-embed-host` 0.5.0, `esm-embed-client` 0.3.1, `esm-embed-testing` 0.6.0. Chaque verdict cite la preuve (test ou code). **Ce n'est pas un audit externe** : voir §4.

## 1. Liste de contrôle

| # | Contrôle | Verdict | Preuve |
|---|---|---|---|
| 1 | Règle d'or : aucune identité, jeton, droit, thème ni appel API via le Core | ✅ | 11 capacités seulement ; `REMOVED_CAPABILITIES` refuse session, thème, droits, api (`esm-embed-host` `connection.test.ts`, « capacités retirées du SDK ») ; l'outillage du Core les rejette aussi (`tools/embed-apps.test.mjs`) |
| 2 | Moindre privilège : accordé = demandé ∩ approuvé | ✅ | `effectiveGrants`, `effectiveIframe` ; fuzzing : aucune capacité sans plafond, et sortie iframe ⊆ liste blanche ∩ plafond ∩ demande (3000 tours) |
| 3 | Poignée de main authentifiée (source, origine, nonce) | ✅ | `connection.test.ts`, `host.test.ts` (origine exacte, messages d'une autre origine ignorés) ; `parseEnvelope/Hello/Connect/Port/Rpc` : jamais d'exception sur 3000 entrées mal formées |
| 4 | Dispatch fermé, arguments validés | ✅ | « une capacité non accordée n'existe pas côté hôte (dispatch fermé) » ; `parseRpc` fuzzé |
| 5 | Anti-abus (limites, débit) | ✅ | `RATE_LIMITED` (`connection.test.ts`) ; `createRateLimiter` (navigation) |
| 6 | Contributions : approbation par slot, `meta` bornée, `iconUrl` même origine | ✅ | `protocol.test.ts` (« meta : 4 Ko max, iconUrl https de la même origine que l'app », « discover et contribute = demandé ∩ approuvé ») |
| 7 | Paramètres sensibles hors du Core | ✅ | `stripSensitive` fuzzé (5000 tours, requête et hash) : aucun paramètre sensible ne survit |
| 8 | Droits d'iframe négociés, jamais figés ni auto-attribués | ✅ | listes blanches sans `allow-top-navigation*` ; revalidées par l'hôte (`sanitizeIframeRights`) ; parité outillage du Core ↔ protocole testée ; `EmbedFrame` : intersection testée (`root.test.tsx`) |
| 9 | `frame-ancestors` côté app, `frame-src` côté Core | 🟡 | les trois dépôts limitent `frame-ancestors` à l'origine du Shell (variables d'environnement) ; `egen-embed-check --probe` le contrôle. **Non vérifié sur un déploiement réel** |
| 10 | Les backends d'app ne font pas confiance à l'iframe | ⚪ | hors périmètre du SDK, **non couvert par cette revue** |
| + | Notifications sans doublon | ✅ | `exclusive`/`rate`/dédoublonnage (`connection.test.ts`) ; tweakcn : un seul afficheur (`notify-bridge.test.ts`) |
| + | Un seul protocole | ✅ | `SUPPORTED_PROTOCOLS = [2]` ; un message `{ egen: 1 }` est ignoré, sans réponse ni navigation (`host.test.ts`) |

## 2. Fuzzing léger des gardes

Suites déterministes (générateur à graine fixe : un échec se rejoue à l'identique) : `esm-embed-protocol/src/fuzz.test.ts` (parseurs, `validateManifest`, `validateConfig`, `effectiveIframe`, `sanitizeIframeRights`, pollution de prototype, négociation) et `esm-embed-host/src/navigation.fuzz.test.ts` (`normalizeAppPath`, `stripSensitive`, URLs de navigation, `toCorePath`/`toAppPath`). Entrées : chaînes hostiles (`..`, `//`, `\`, `__proto__`, `javascript:`, caractères de contrôle), objets imbriqués, valeurs non textuelles.

## 3. Constats

| Constat | Gravité | Statut |
|---|---|---|
| `effectiveGrants` et `allowedContributions` levaient une `TypeError` si le plafond approuvé n'était pas un objet (trouvé par le fuzzing) | Faible : le plafond vient du verrou validé, mais une garde ne doit pas lever | **Corrigé** (protocole 0.5.1, test de régression) |
| Le validateur du protocole refusait `http://localhost` alors que l'outillage du Core le tolère en développement | Faible (fonctionnel) | **Corrigé** côté tweakcn (validation sous forme https équivalente, localhost seulement) |
| `placement.group` est le **libellé** affiché (le Core en dérive l'identifiant) ; deux apps y mettaient un identifiant minuscule | Faible (affichage) | **Corrigé** (tweakcn, Character Factory) |
| Mentions erronées du « protocole 1.1 » dans la déclaration de Penpot | Documentaire | **Corrigé** |

### Ajouts après la revue initiale (2026-11-29)

| Surface | Contrôle | Preuve |
|---|---|---|
| `navigation.notFound(path?)` | argument validé (chemin interne ou aucun) ; chemin normalisé et **sans paramètre sensible** avant d'atteindre le Shell ; limité en débit ; sans callback : sans effet | `iframe.test.ts` (validation), `connection.test.ts`, `host.test.ts` (bout en bout avec le vrai client) |
| Route Core `not-found` | réservée : aucune app ne peut la déclarer (`RESERVED_ROUTES`) ; `from=` encodé, ne sort jamais de la base du Shell | `tools/embed-apps.test.mjs`, `not-found.test.ts` |
| Vue d'extension | un widget ne détourne pas la page hôte (`onNotFound` non fourni) | `embed-frame.test.tsx` |
| `navigation.bind` | n'applique que des chemins internes (`isInternalPath`), jamais d'écho, annonces défaillantes sans effet sur l'app | `navigation-sync.test.ts` (21 cas dont chemins hostiles) |

## 4. Limites de cette revue (à lire)

- Pas de test navigateur de bout en bout (P7.1 reste ouvert) : le comportement réel de l'iframe (attributs `sandbox`/`allow` effectivement appliqués par un navigateur) n'est vérifié que par jsdom/happy-dom.
- Le fuzzing est aléatoire à graine fixe, pas guidé par la couverture.
- Aucun audit externe, aucun test d'intrusion sur un déploiement.
- Les en-têtes `frame-ancestors` des trois apps sont testés dans leurs dépôts, pas sur un environnement déployé.

## 5. Risques résiduels et recommandations

1. **`allow-popups-to-escape-sandbox`** est approuvé pour les trois apps (liens externes). Les pages ouvertes n'héritent plus du bac à sable : à garder limité aux apps qui en ont besoin.
2. **`allow-same-origin` + `allow-scripts`** forment le socle de l'hôte. Ils ne sont sûrs que si l'app est servie depuis **une autre origine que le Shell** (l'hôte avertit sinon). Ne jamais servir une app embarquée depuis l'origine du Core.
3. **Permissions sensibles** (`camera`, `microphone`, `geolocation`, `display-capture`) : jamais dans le plafond par défaut ; `egen-embed-check` les signale.
4. **Client SDK de Penpot** (navigation partagée, ajouté après la revue de la liste de contrôle) : chargé par `js/config.js` **uniquement dans une iframe**, capacité `navigation` seule, origines du Shell **exactes** (les entrées à joker de `PENPOT_FRAME_ANCESTORS` sont ignorées, `postMessage` ne peut pas viser un joker), `goto` limité aux chemins internes. Le comportement du chargeur (idempotence, retrait si l'opt-in est retiré, bundle absent) est testé par `test-egen-embed.sh` ; le client par 20 tests. Le comportement réel dans un navigateur reste à valider (P7.1).
5. Tout jeton d'accès collé en clair dans une conversation ou un ticket doit être **révoqué** et remplacé.
