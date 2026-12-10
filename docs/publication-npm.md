# Publication npm

Le Core ne publie qu'un paquet : le **ui-kit**, sous le nom npm **`@egen-civitas/ui-kit`**.

Dans le workspace, il reste **`@egen/ui-kit`** : le Shell, les 28 apps et `tooling/egen` le consomment en
`workspace:*`, jamais depuis npm. Le renommage n'a lieu que dans le tarball, au moment de la publication.
La source unique est `tools/publish-targets.mjs` (nom de workspace → nom npm, fichiers attendus).

| Étape | Qui | Quoi |
|---|---|---|
| 1 | développeur | `yarn changeset` sur `@egen/ui-kit` (patch, minor, major) |
| 2 | `release.yml` (push sur `main`) | build, `yarn verify:publish`, puis ouvre ou met à jour la PR « chore: release packages » |
| 3 | mainteneur | fusionne cette PR : version et changelog du ui-kit sont écrits |
| 4 | `release.yml` (push suivant) | `yarn ci:publish` publie `@egen-civitas/ui-kit@<version>` s'il n'est pas déjà sur npm |

`yarn ci:publish` (`tools/ci-publish.mjs`) : `npm pack` sans scripts (le `dist/` est déjà construit), renommage du
manifeste extrait (`name` → `@egen-civitas/ui-kit`, scripts de cycle de vie retirés, refus de tout `workspace:`
résiduel), puis `npm publish`. `changeset publish` n'est pas utilisé : il publierait le nom de workspace. Un
`npm publish` direct depuis `packages/ui-kit` est refusé par `scripts/guard-publish.mjs` (`prepublishOnly`).

`publish-next.yml` (manuel) publie la version courante en tag `next` (`yarn ci:publish-next`). `ci.yml` ne publie jamais.

## Prérequis, une fois

- Secret du dépôt **`NPM_TOKEN`** (ou `NPM_AUTH_TOKEN`) : token npm de type *automation*, autorisé sur le scope `@egen-civitas`.
- *Settings > Actions > General* : activer « Allow GitHub Actions to create and approve pull requests ».

## Verrou `yarn verify:publish`

Pour chaque cible de `tools/publish-targets.mjs` : `publint` sur le vrai tarball (`npm pack`) et présence des
fichiers promis (`dist/r/*.json`, `styles.css`, `egen.tw.css`…). Exécuté à chaque PR et avant chaque publication.

## Règles testées (`tools/publish-pipeline.test.mjs`)

- Tout paquet du workspace est sous `@egen/*` ; le nom publié est sous `@egen-civitas/*`.
- Seul `@egen/ui-kit` est public ; le Shell (`esm-app-shell`), `egen`, les apps, `core-contracts`, `esm-core` et
  `storybook` sont `private`.
- Le Core ne consomme ses propres paquets (ui-kit, Shell, `egen`…) qu'en `workspace:` — y compris les gabarits de
  `egen create` ; les anciens noms npm `@egen-civitas/ui-kit`, `@egen-civitas/esm-app-shell` et `@egen-civitas/egen`
  sont interdits en dépendance (les versions déjà publiées restent sur npm, inutilisées).

Publier une autre bibliothèque = retirer `private` et l'ajouter à `tools/publish-targets.mjs`.

## Registre shadcn du ui-kit

`dist/r/` est livré dans le tarball ; jsDelivr le sert, versionné :
`https://cdn.jsdelivr.net/npm/@egen-civitas/ui-kit@0/dist/r/{name}.json`.
