# 08 — Contrat de déclaration pour les apps (internes et externes)

> À destination des équipes d'apps. Le contrat est **le même** pour une app interne du Core et une app externe :
> uniquement des champs `meta` dans le `routes.json` (ou le manifeste équivalent des apps externes).

## 1. Participer au contexte : le minimum

Rien à faire : une contribution **sans** `meta` de contexte appartient à l'**Espace par défaut** et au **Site par défaut** (`14` §4).
On ne déclare que pour **sortir de ce défaut** : `"*"` pour apparaître partout, ou des `id` précis.

## 2. Restreindre à des Espaces

```json
{ "name": "mon-entree", "slot": "topbar-nav-slot", "component": "navEntry",
  "meta": { "spaces": ["id-espace-a", "id-espace-b"], "section": "…", "label": "…", "route": "…" } }
```

- `spaces: ["*"]`, `[]` ou absent → tous les espaces.
- `workspaces` (ancienne clé) reste lue ; si `spaces` **et** `workspaces` existent, `spaces` prime.
- Les `id` d'espaces viennent de **l'organisation qui déploie** : une app **ne peut pas** les connaître à l'avance.
  Conséquence de conception : une app **livrée** ne doit pas coder des `id` d'espaces propres à un client. Elle
  ne restreint pas et laisse l'organisation **affecter** la contribution à des Espaces/Sites par configuration
  (**affectations**, `04` §3.3 ; édition dans l'administration, onglet « Contributions »).

## 3. Restreindre à des Sites

```json
"meta": { "sites": ["id-site"], "sitesScope": "subtree" }
```

- `sitesScope: "subtree"` (défaut) : visible dans le site ciblé **et** ses descendants.
- `sitesScope: "self"` : visible uniquement dans le site ciblé.
- Sans déclaration `sites`, la contribution appartient au Site par défaut (et à ses descendants). `"*"` : tous les Sites.

## 4. Exiger un niveau de contexte

```json
"meta": { "requires": ["sites"] }
```

Masquée quand le niveau requis est désactivé (mode `off` ou `spaces`). À utiliser pour les contributions qui n'ont
**aucun sens** sans contexte (ex. une page « mes sites »).

## 5. Fournir des Sites (registre)

Une app peut **déclarer des sites** (ex. une app métier qui expose ses propres unités) via une extension du slot de
données `sites-registry-slot`. Les sites ainsi déclarés **s'ajoutent** à ceux de la configuration ; en cas d'`id`
identique, **la configuration gagne**. Le contrat actuel (champ `meta.site`) est conservé ; l'ajout éventuel d'un
champ `spaces` (appartenance) est décidé en phase 4, étape 4.3.

## 6. Ce qu'une app ne doit PAS faire

- Lire `window.egenCtx*` (réservé au noyau).
- Écrire dans le store `egen-spaces-sites` ou `egen-contribution-context` (écrivain unique : le noyau).
- Coder en dur un `id` d'espace ou de site **propre à un client** (le test de routes du dépôt échoue : phase 4.2).
- Se filtrer elle-même selon le contexte : elle **déclare**, le système **filtre**. Pour une logique d'affichage
  interne à l'app, utiliser `useContributionContext()` (lecture).

## 7. Apps externes

- `meta.spaces` / `meta.sites` / `meta.sitesScope` / `meta.requires` sont transmis **tels quels** par la chaîne
  d'intégration (`tools/external-apps.mjs`, `tools/sync-external-apps.mjs`, snapshot de routes de `serve-prod`) —
  **à vérifier et à verrouiller par un test** (phase 4, étape 4.6).
- Une app externe qui ne déclare rien appartient à l'Espace et au Site par défaut, comme une interne.
- Parité complète (contexte transmis à l'app embarquée par le protocole d'embed) : **horizon** (phase 11).

## 8. Validation automatique

`tools/check-nav-routes.mjs` est étendu (phase 4) pour échouer si :

- `meta.spaces`/`meta.sites` n'est pas un tableau de chaînes ;
- `meta.sitesScope` n'est pas `self` ou `subtree` ;
- `meta.requires` contient autre chose que `spaces`/`sites` ;
- un `id` de contexte non conforme (`02`, §2) apparaît.

Il **n'échoue pas** sur un `id` inconnu : les `id` sont des données du déploiement, pas du dépôt.
