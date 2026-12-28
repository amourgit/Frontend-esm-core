# À LIRE AVANT TOUTE MODIFICATION (humains et agents IA)

## 0. Avant d'écrire une ligne
1. `git pull` : le dépôt bouge souvent, parfois avec plusieurs sessions en parallèle. Vérifier de nouveau avant de pousser.
2. Lire la documentation et le fichier de suivi du chantier, et coder selon eux uniquement.

## 1. Noms des paquets (règle impérative)
| Où | Nom | Comment le consommer |
| --- | --- | --- |
| Paquets de CE dépôt (apps, `ui-kit`, shell, `egen`, contrats) | `@egen/*` | `workspace:*` — JAMAIS une version npm |
| Framework (dépôt `Frontend-esm-framework`) | `@egen-civitas/*` | version publiée sur npm (`yarn deps:egen`) |
| `ui-kit` publié pour les projets EXTERNES | `@egen-civitas/ui-kit` | nom de publication seulement ; ici c'est `@egen/ui-kit` |

- Seul `ui-kit` est publié depuis ce dépôt. Tous les autres paquets sont `"private": true`.
- `esm-app-shell` et `egen` ne sont plus publiés. Les versions déjà sur npm restent, on ne les utilise pas.
- Ne jamais écrire `@egen-civitas/<paquet local>` dans un import, une dépendance ou une configuration (exception : l'outillage
  de publication de `ui-kit`, voir `docs/publication-npm.md`).

## 2. Organisation par dimensions
L'ancien modèle « Espace / Site » est abandonné : ne rien réintroduire (`EGEN_CTX_*`, store `egen-spaces-sites`).
Voir `docs/dimensions/README.md`. Une app déclare seulement `meta.dimensions` et ne filtre jamais elle-même.

## 3. Avant de pousser
Exécuter `yarn verify`, `yarn turbo run build` et `yarn verify:publish` sur TOUT le dépôt. Un test en erreur casse la CI.

## Mise en page des pages

Une page à colonnes passe OBLIGATOIREMENT par `ThreeColumnsLayout` / `RegionLayout` (`@egen/ui-kit/internal`, voir
`packages/ui-kit/src/registry/new-york-v4/layout/region-layout/README.md`) : pas de grille de colonnes, d'arbre de
régions ni de calcul de hauteur propre à la page. Une structure qui manque s'ajoute au ui-kit. Côté RH, la règle est
tenue par `tools/rh-page-layout.test.mjs`.

