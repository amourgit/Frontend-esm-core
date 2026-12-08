# 04 — Architecture cible

> **Amendement D35/D36 (8 décembre 2026)** : le contrat de contexte (types, constante du store, `isContributionVisible`) vit **dans le noyau du Core**, pas dans le framework ; le filtrage est porté par **une politique du Core** (`egen-context`) branchée sur le pipeline neutre `registerVisibilityPolicy` du framework (FW-05). Aux §3.4 et §4, lire « framework » comme « noyau du Core » pour la fonction et les types ; l'**algorithme** (§4) est inchangé. Voir `16`.

## 1. Vue d'ensemble (schéma texte)

```
 .env (EGEN_CTX_*) ──build──► window.egenCtx* ─────────┐   (orientation du déploiement, AUTORITAIRE)
                                                        ▼
 gabarit ─► configUrls ─► config du module ───►  NOYAU DE CONTEXTE  ◄── Administration (provide + persistance)
 (structure)  (structure)   (@egen-civitas/esm-spaces-sites-app)         (pilotage à chaud)
                                    │
              ┌─────────────────────┼──────────────────────────┐
              ▼                     ▼                          ▼
   store `egen-spaces-sites`   URL (site + espace)   store `egen-contribution-context`
   (état complet, existant)    (partageable)          (contrat NEUTRE lu par tout le monde)
                                                                │
                                          ┌─────────────────────┴───────────────────┐
                                          ▼                                         ▼
                             Core (noyau) : isContributionVisible()      apps/extensions : lisent
                             politique `egen-context` ⇄ FW-05            le contexte sans dépendance
                                          │
                       ┌──────────────────┼──────────────────┐
                       ▼                  ▼                  ▼
               navigation (TopBar)   page « Site »     listes/accueil/admin
```

Le **noyau de contexte** est le seul écrivain des deux stores. Tout le reste **lit**.

## 2. Répartition framework / Core

| Responsabilité | Où | Pourquoi là |
| --- | --- | --- |
| Pont `EGEN_CTX_*` → `window.egenCtx*` (build, dev, prod), types `Window` | **Core** (`packages/shell/esm-app-shell`, `packages/tooling/egen`, `tools/serve-prod.mjs`) — D41 | Le shell et le CLI sont des paquets du Core : le pont se modifie dans un seul dépôt |
| `ContributionMeta`, `ContributionContext`, `isContributionVisible`, constante du store neutre `egen-contribution-context` ; **politique** `egen-context` | **Core** (noyau de `esm-spaces-sites-app`) — D35, D36 | Le framework est neutre (aucun mot espace/site) ; il ne fournit que le pipeline FW-05 |
| Pipeline `registerVisibilityPolicy`, `explainVisibility`, `invalidateVisibility` (extensions, pages, modals) | **Framework** (`esm-extensions`, `esm-routes`) | Mécanisme générique, sans valeur métier (FW-05) |
| Lecture des globals `window.egenCtx*`, interrupteur, modèle, sources, store, URL, persistance, sélecteurs, administration, gabarits | **Core** (`esm-spaces-sites-app`) | Données, écrans et paramétrage |
| Filtrage de la navigation | **Pipeline FW-05** (la navigation ne filtre plus, sauf repli si FW-05 absent) | Une seule règle pour navigation, pages, extensions, modals |
| Page « Site actif » | **Core** (`esm-sites-app`) | Consommateur |

Règle : **le framework ne reçoit que du générique**. Si une étape semble réclamer une notion métier dans le
framework, c'est qu'elle a été mal découpée : la remonter dans le journal du suivi.

## 3. Modèle de données (tout en configuration)

### 3.1 Configuration du module (`@egen-civitas/esm-spaces-sites-app`)

```jsonc
{
  "schemaVersion": 1,                     // version du FORMAT (migrations, phase 7)
  "spaces": [                             // défaut : [] côté configuration — l'Espace par défaut est fourni par le système (14)
    {
      "id": "…",                           // slug stable
      "name": "…",                         // libellé affiché (ou nameKey pour i18n)
      "nameKey": "",                       // clé de traduction optionnelle (prime sur name si résolue)
      "subtitle": "",
      "icon": "",                          // nom d'icône (liste blanche, comme la navigation)
      "order": 0,
      "enabled": true,                     // désactiver sans supprimer
      "privileges": []                     // privilèges requis pour VOIR l'espace (affichage seulement, cf. P9)
    }
  ],
  "defaultSpaceId": "",                   // pointeur ; vide = résolu par les couches basses (EGEN_CTX_DEFAULT_SPACE, puis l'entité système)
  "defaultSiteId": "",                    // idem pour le Site (mode full)                   // défaut : '' (premier espace actif)
  "sites": {
    "items": [                            // défaut : []  (aucun site)
      {
        "id": "…", "parentId": "", "spaces": ["*"],   // appartenance : '*' = tous les espaces
        "name": "…", "nameKey": "", "shortName": "", "category": "", "description": "",
        "icon": "", "order": 0, "enabled": true
      }
    ],
    "route": "${egenSpaBase}/sites/{siteId}/applications",
    "listRoute": "${egenSpaBase}/sites"
  },
  "selectors": { "showSpaces": true, "showSites": true },
  "administration": { "spaceId": "" },     // espace (optionnel) où l'administration se range ; '' = aucun
  "assignments": [                        // défaut : []  (aucune affectation)
    { "contribution": "<clé>", "spaces": ["…"], "sites": ["…"], "sitesScope": "subtree", "enabled": true }
  ]
}
```

**Nouveautés par rapport à l'existant** : `schemaVersion`, `assignments` (affectations, voir §3.3), `enabled`, `icon`, `order` et `privileges` sur l'espace,
`spaces`/`nameKey`/`icon`/`enabled` sur le site, `administration`. **Valeurs par défaut vidées** (E2).

### 3.2 Appartenance Espace ↔ Site (décision D3)

Un site déclare `spaces: string[]` (défaut `['*']`) :

- `['*']` ou absent : visible dans **tous** les espaces ;
- `['a','b']` : visible dans les espaces `a` et `b` seulement.

Un site **enfant hérite** de la visibilité de son parent (un enfant n'est jamais visible dans un espace où son parent
ne l'est pas). Raison du choix (plutôt qu'un seul `spaceId` obligatoire) : un même regroupement fonctionnel peut servir
plusieurs audiences ; la valeur par défaut `['*']` garde la compatibilité avec les sites existants.

### 3.3 Les `meta` d'une contribution

Voir `02-nomenclature.md` §3 et `08-contrat-declaration-apps.md`. Résumé : `spaces`, `sites`, `sitesScope`, `requires`
(et `workspaces` en alias).

**Affectations (surcouche de configuration).** Une app livrée ne peut pas connaître les `id` d'espaces ou de sites
d'une organisation. L'organisation les **affecte** donc par configuration : une affectation désigne une contribution par
sa **clé** (`<moduleName>/<nom de l'extension>`, phase 4.5) et **remplace** ses `spaces` / `sites` / `sitesScope`.
Elle ne modifie jamais le `routes.json` de l'app ; elle est publiée dans le store neutre (`overrides`) et appliquée par
`isContributionVisible`. `requires` n'est **pas** affectable (c'est une propriété de la contribution, pas de l'audience).

### 3.4 Le store neutre `egen-contribution-context` (contrat public)

```ts
interface ContributionContext {
  /** Le système de contexte est-il actif ? (EGEN_CTX_MODE != off) */
  enabled: boolean;
  /** Niveaux actifs selon le mode : permet `meta.requires`. */
  levels: { spaces: boolean; sites: boolean };
  /** Valeur active par axe ; toujours définie quand le niveau est actif (null seulement si le niveau est éteint). */
  active: { spaces: string | null; sites: string | null };
  /** Éléments par défaut : appartenance des contributions non déclarées (null si le niveau est éteint). */
  defaults: { spaces: string | null; sites: string | null };
  /** Chaîne d'ancêtres de l'élément actif, du plus proche au plus lointain, élément actif inclus. */
  ancestors: { sites: string[] };
  /** Affectations actives : clé de contribution → axes qui remplacent ceux déclarés par l'app. */
  overrides: Record<string, { spaces?: string[]; sites?: string[]; sitesScope?: 'self' | 'subtree' }>;
  /** Version du contrat (évolutions compatibles). */
  version: 1;
}
```

- **Écrivain unique** : le noyau de contexte.
- **Lecteurs** : n'importe qui, via `getContributionContext()` / `useContributionContext()` exportés par le framework,
  ou `getGlobalStore('egen-contribution-context')` sans dépendance de code.
- Système éteint : `{ enabled:false, levels:{spaces:false,sites:false}, active:{spaces:null,sites:null}, ancestors:{sites:[]}, defaults:{spaces:null,sites:null}, overrides:{}, version:1 }`.

Le store `egen-spaces-sites` (existant) reste l'**état complet** (listes d'espaces et de sites, etc.) ; le store neutre
est la **vue minimale** pour filtrer. On ne fait pas lire le premier par le framework (il connaîtrait le Core).

## 4. Règle de visibilité (fonction pure)

```
isContributionVisible(meta, ctx?, key?) :
  0. si ctx actif ET key ET ctx.overrides[key] existe : les axes spaces/sites/sitesScope de l'override
     REMPLACENT ceux de meta (champ par champ : un champ absent de l'override garde la valeur de meta).
  1. si meta.requires contient un niveau (spaces|sites) :
       si ctx absent OU ctx.levels[niveau] faux  → MASQUÉE.
  2. si ctx absent OU ctx.enabled faux           → VISIBLE (le système n'existe pas : tout s'affiche).
  3. axe « spaces » : liste = meta.spaces (sinon meta.workspaces) ;
       liste absente ou vide                     → liste = [ctx.defaults.spaces]   (appartenance PAR DÉFAUT, D27)
       liste contient '*'                        → passe
       sinon                                     → passe si la liste contient (ctx.active.spaces ?? ctx.defaults.spaces)
  4. axe « sites » (seulement si ctx.levels.sites ; sinon l'axe est ignoré) : liste = meta.sites ;
       liste absente ou vide                     → liste = [ctx.defaults.sites]
       liste contient '*'                        → passe
       sitesScope = 'self'                       → passe si la liste contient le site actif
       sitesScope = 'subtree' (défaut)           → passe si la liste contient un élément de ctx.ancestors.sites
                                                    (le site actif est toujours défini en mode full, D30)
  5. VISIBLE ⇔ axe spaces passe ET axe sites passe  (combinaison en ET).
```

Points à retenir :

- **Un axe non déclaré rattache la contribution à l'élément PAR DÉFAUT** (D27) : sans `meta`, une app est dans l'Espace par défaut
  et le Site par défaut — et nulle part ailleurs tant qu'on ne l'a pas affectée ou déclarée `'*'`.
- **L'Espace actif (mode ≠ off) et le Site actif (mode full) sont toujours définis** (D30) : il n'y a plus de vue « tous les sites ».
- **Sous-arbre par défaut** : cibler un site couvre ses descendants (D5) ; `sitesScope:'self'` pour restreindre.
- La fonction est **pure** et **sans I/O** : testable exhaustivement, réutilisable par tout composant.

## 5. Le noyau de contexte : modules internes (cible)

```
packages/apps/esm-spaces-sites-app/src/
  kernel/                         ← NOUVEAU : cœur sans React (testable seul)
    deployment.ts                 ← lit window.egenCtx* → DeploymentConfig (mode, niveaux, persistance, verrou…)
    model.ts                      ← types Space, Site, ContextConfig, validation, migrations de schemaVersion
    sources.ts                    ← fusion des couches de configuration (règles de priorité)
    registry.ts                   ← registre espaces + sites (réutilise sites/site-registry.ts existant)
    active-context.ts             ← résolution du contexte actif (URL > mémoire > défaut > premier)
    contribution-context.ts       ← publie le store neutre (écrivain unique)
    persistence/                  ← ports et adaptateurs (memory, local, http)
    audit.ts                      ← journal des changements d'administration
  store/                          ← existant (étendu : enabled, levels, version)
  sites/ · spaces/ · context-selectors/   ← existants, protégés par l'interrupteur
  admin/                          ← NOUVEAU, chargé à la demande (lazy), ne doit jamais être importé par le runtime
  presets/                        ← NOUVEAU : chargeur de gabarits (les gabarits eux-mêmes : `config/presets/*.json`)
```

**Règle de dépendance** (verrouillée par un test, phase 10) : `kernel/` n'importe ni React ni `admin/` ; `admin/`
importe `kernel/` ; le runtime (sélecteurs, store) importe `kernel/` mais **jamais** `admin/`. Ainsi l'administration peut
un jour devenir sa propre app sans réécriture (voir phase 11).

## 6. Cycle de vie (boot)

```
1. Le shell injecte window.egenCtx* (pont .env).
2. startupApp() du module :
   a. deployment = readDeployment()            ← interrupteur, niveaux, persistance, verrou
   b. si mode == off :
        publier le contexte « éteint » ; ne rien définir d'autre ; FIN  (zéro surcoût)
   c. defineConfigSchema(moduleName, configSchema)
   d. layers = [gabarit?, config du module, config persistée?]  → merged = fusion (06-configuration)
   e. valider (doublons, cycles, parents manquants) → corriger/ignorer avec avertissement
   f. initialiser le registre, l'Espace actif, le Site actif (URL > mémoire > défaut)
   g. publier les deux stores
   h. brancher : écoute URL, écoute du registre (sites déclarés par les apps), écoute d'`provide()` (admin)
3. Les composants (sélecteurs, administration) lisent le mode : mode off → ils rendent `null`.
```

## 7. Instance dédiée

- Une instance EGEN est dédiée à une organisation (ADR-21 du framework) : le contexte Espace/Site organise l'intérieur d'une instance et ne dépend d'aucune notion de tenant.
- La configuration de la structure depuis un backend reste un **horizon** (phase 11), pas un prérequis.

## 8. Ce qui ne change pas

- Le contrat des slots (`topbar-slot`, `topbar-nav-slot`, `sites-registry-slot`, `staggered-menu-slot`).
- Le principe rails/zones et TopBar à N niveaux (« à ne pas changer »).
- Les noms de store existants, les noms d'extensions existants.
