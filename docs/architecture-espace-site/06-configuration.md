# 06 — Configuration : sources, priorités, schéma

## 1. Deux catégories de réglages

| Catégorie | Contenu | Autorité | Canaux |
| --- | --- | --- | --- |
| **A — Déploiement** | Interrupteur, administration on/off, privilège, verrou, adaptateur de persistance, mémoire, URL, tenant-scoped | **L'exploitant** : non modifiable depuis l'interface | `.env` uniquement (`05`) |
| **B — Structure et paramètres** | Espaces, sites, sélecteurs, espace par défaut, espace d'administration, appartenance, ordres, icônes | **L'organisation** : modifiable à chaud | gabarit, config runtime, administration |

Cette séparation lève une ambiguïté du plan d'origine : le `.env` est « le plus bas » pour la **structure** (simple
orientation initiale, tout peut la surcharger) mais « le plus haut » pour le **déploiement** (rien ne peut le
contredire).

## 2. Les sources de la structure (catégorie B), de la plus basse à la plus haute

```
 0. Couche SYSTÈME (origin `system`)     l'Espace par défaut et, en mode full, le Site par défaut (id `default`, noms
                                         traduits) + les pointeurs `defaultSpaceId`/`defaultSiteId` ; jamais de valeur métier
 1. Valeurs par défaut du code           aucune autre structure : ni espace, ni site
 2. EGEN_CTX_DEFAULT_SPACE (.env)        seul champ de structure admis dans l'.env : désigne l'Espace par défaut (un `id`)
 3. Gabarit d'amorçage                   EGEN_CTX_BOOTSTRAP_URL, sinon EGEN_CTX_PRESET
 4. Configuration runtime                clé @egen-civitas/esm-spaces-sites-app de egen-config.json / configUrls
 5. Couche persistée                     ce que l'adaptateur de persistance a conservé (phase 7)
 6. Administration (en session)          provide(…, 'admin-ui') : effet immédiat, persisté selon l'adaptateur
 7. Déclarations des apps                sites déclarés via `sites-registry-slot` (S'AJOUTENT, ne remplacent pas)
```

### 2.1 Règles de fusion (par clé) — à implémenter dans `kernel/sources.ts`

| Clé | Règle |
| --- | --- |
| `spaces` | Fusion **par `id`** : une couche plus haute remplace l'élément de même `id`, ajoute les nouveaux, et peut le **retirer** par `{ "id": "x", "enabled": false }` (jamais par disparition silencieuse : sinon une couche basse le ferait revenir) |
| `sites.items` | Idem par `id`. Les sites des **apps** (source 7) s'ajoutent ; en cas d'`id` identique **la configuration gagne** (règle déjà en vigueur) |
| `assignments` | Fusion **par `contribution`** (clé) ; `enabled:false` désactive une affectation héritée ; l'affectation remplace, champ par champ, les axes déclarés par l'app |
| `defaultSpaceId`, `selectors.*`, `sites.route`, `sites.listRoute`, `administration.*` | La couche la plus haute **définie** gagne |
| `schemaVersion` | Chaque couche est **migrée** vers la version courante avant fusion (§5) |

> Pourquoi « désactiver » plutôt que « supprimer » dans une couche haute ? Parce que la fusion est une superposition :
> supprimer un élément d'une couche haute ne supprime pas celui de la couche basse. Désactiver est explicite et
> réversible. L'administration traduit « Supprimer » en : retirer de la couche **modifiable** si l'élément n'y est
> qu'à cet endroit, sinon écrire la désactivation (et l'indiquer à l'utilisateur).

### 2.2 Origine de chaque élément (traçabilité)

Chaque espace et chaque site fusionné porte un champ **d'exécution** `origin` : `preset` | `config` | `persisted` |
`admin` | `app:<nom>`. L'administration l'affiche (savoir d'où vient un élément) et s'en sert pour décider ce qui est
modifiable (un élément `app:*` n'est modifiable que par surcharge, jamais « édité »).

## 3. Où vit quoi (pour ne jamais hésiter)

| Je veux… | Je l'écris dans… |
| --- | --- |
| Éteindre ou allumer le système | `.env` : `EGEN_CTX_MODE` |
| Imposer qu'aucune interface ne change la structure | `.env` : `EGEN_CTX_LOCK=true` |
| Livrer une structure initiale à tous les déploiements d'un client | gabarit (`EGEN_CTX_BOOTSTRAP_URL`) |
| Définir la structure d'un déploiement, versionnée avec ses fichiers | `egen-config.json` (clé du module) |
| Changer un libellé, réordonner, affecter un site à un espace, à chaud | Administration |
| Déclarer qu'une entrée de menu n'apparaît que dans certains sites | `meta.sites` dans le `routes.json` de l'app, **ou** (si l'app ne peut pas connaître les `id`) une **affectation** dans la configuration |
| Déclarer qu'une app fournit un site | extension `sites-registry-slot` dans l'app |

## 4. Schéma de configuration (cible)

Le fichier `src/config-schema.ts` est refondu (phase 2) : **tous** les `_default` métier disparaissent.

Principes d'écriture du schéma :

- `spaces._default = []`, `sites.items._default = []`, `defaultSpaceId._default = ''`.
- Chaque champ a une `_description` rédigée **sans** exemple métier ou avec un exemple manifestement neutre
  (`"mon-espace"`).
- Les validateurs du framework (`esm-config/validators`) servent à rejeter les `id` hors format (`02`, §2).
- Les `_default` **ne dépendent d'aucune** variable d'environnement : l'`.env` n'entre pas dans `defineConfigSchema`
  (il alimente `kernel/deployment.ts`, séparé).

## 5. Versionnement du format (`schemaVersion`)

- Version courante : `1`. Un fichier sans `schemaVersion` est traité comme `1`.
- Toute évolution **incompatible** du format incrémente la version et ajoute une fonction
  `migrate_<n>_to_<n+1>` pure dans `kernel/model.ts`, avec test.
- Une configuration plus **récente** que celle que le code comprend est **refusée avec message clair** (jamais
  « réparée » au hasard) ; le système reste sur la couche précédente valide.

## 6. Validation et tolérance

`kernel/model.ts` valide **après** fusion et **avant** publication :

| Problème | Traitement |
| --- | --- |
| `id` invalide ou vide | élément ignoré + avertissement |
| `id` dupliqué dans une même couche | le **dernier** gagne + avertissement |
| Site avec `parentId` inexistant | rattaché à la racine + avertissement (comportement déjà assuré par `site-tree.ts`) |
| Cycle dans l'arbre de sites | cycle rompu + avertissement (idem `site-tree.ts`) |
| `defaultSpaceId` inconnu | premier espace actif |
| `spaces` d'un site référençant un espace inconnu | référence ignorée ; si plus aucune valide → traité comme `['*']` + avertissement |

Les avertissements vont dans un **tampon consultable** (affiché dans l'administration, onglet « Diagnostic ») et en
console **une fois par message**. Rien ne plante jamais : la validation **dégrade**, elle ne lève pas.

## 7. Gabarits (amorçage)

Un gabarit est un fichier JSON **au même format** que la configuration de structure (avec `schemaVersion`), plus un
bloc facultatif `meta` (`name`, `description`). Il est chargé comme **couche 3**. Voir `12-gabarits-exemples.md` et
la phase 8. Le code livre **un seul** gabarit intégré, **`empty`** (structure vide) ; les autres sont des **fichiers
d'exemples** du dépôt (hors paquet) qu'une organisation copie et adapte.
