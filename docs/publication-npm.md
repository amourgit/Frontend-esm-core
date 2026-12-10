# Publication npm

Tous les paquets publics du Core se publient sous le scope **`@egen-civitas`**, comme le framework, avec **Changesets**.

| Étape | Qui | Quoi |
|---|---|---|
| 1 | développeur | `yarn changeset` : une note par changement de paquet publié (patch, minor, major) |
| 2 | `release.yml` (push sur `main`) | build, `yarn verify:publish`, puis ouvre ou met à jour la PR « chore: release packages » |
| 3 | mainteneur | fusionne cette PR : versions et changelogs sont écrits |
| 4 | `release.yml` (push suivant) | plus de changeset en attente : `changeset publish` publie ce qui n'est pas encore sur npm |

`publish-next.yml` (manuel) publie les versions courantes en tag `next`. `ci.yml` ne publie jamais.

## Prérequis, une fois

- Secret du dépôt **`NPM_TOKEN`** (ou `NPM_AUTH_TOKEN`) : token npm de type *automation*, autorisé sur le scope `@egen-civitas`.
- *Settings > Actions > General* : activer « Allow GitHub Actions to create and approve pull requests ».

## Verrou `yarn verify:publish`

Pour `ui-kit`, `egen` et `esm-app-shell` : `publint` sur le vrai tarball (`npm pack`) et présence des fichiers promis
(`dist/r/*.json`, `styles.css`, `egen.tw.css`…). Exécuté à chaque PR et avant chaque publication.
`attw` n'est pas un verrou : ces paquets ciblent les bundlers (imports sans extension).

## Ce qui est publié

Uniquement ce qui est consommé publiquement : **`ui-kit`**, **`egen`** (CLI et preset rspack des apps externes) et
**`esm-app-shell`** (hôte sur lequel tournent les apps externes). La liste blanche est testée
(`tools/publish-pipeline.test.mjs`) : tout autre paquet doit être `private`.

Les 28 apps du Core, `core-contracts`, `esm-core` et `storybook` sont `private` : elles se déploient avec le Core
(import map), pas via npm. Publier une nouvelle bibliothèque = retirer `private`, l'ajouter à la liste blanche et à
`LIBRARIES` dans `tools/verify-publish.mjs`.

## Registre shadcn du ui-kit

`dist/r/` est livré dans le tarball ; jsDelivr le sert, versionné :
`https://cdn.jsdelivr.net/npm/@egen-civitas/ui-kit@0/dist/r/{name}.json`.
