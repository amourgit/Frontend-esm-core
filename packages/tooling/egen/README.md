# egen

The one stop CLI for using the Egen 3.0 Frontend app.

## Prerequisites

You need Node.js (>= 20.11.0) with NPM. We recommend using version 22 (LTS) or later.

## Installation

`@egen/egen` is a private workspace package of the Core (not published on npm): after `yarn install` at the Core root, run it through the workspace (`yarn egen ...`).

## Available Commands

The following commands are available. For an up-to-date help on your installation run `yarn egen --help` from the Core root.

The `--help` flag can also be applied to any command below, resulting in detailed information about the available options.

### `start`

> For developers.

Starts the app shell configured for the SPA reference application. Includes a default import map working against a working snapshot on the CDN.

Example:

```sh
# run the command
yarn egen
```

### `develop`

> For developers and implementers.

Performs a debug build of the app shell and runs it against a given Egen backend. Can be proxied to any network and used with any import map configuration.

Example:

```sh
# run the command
yarn egen develop
```

### `build`

> For implementers.

Builds the app shell with a given configuration. Provides the assets necessary for the app shell in a distribution.

Example:

```sh
# run the command
yarn egen build
```

### `assemble`

> For implementers.

Assembles an import map incl. assets to provide the frontend module assets for a distribution.

Example:

```sh
# run the command
yarn egen assemble
```

### `create`

Crée une app EGEN **embarquée** à partir d'un gabarit versionné (épinglé sur la version du SDK avec laquelle il a été testé), dans un workspace du Core (la CLI y est référencée en `workspace:*`) :

```bash
yarn egen create mon-app --dir packages/apps/mon-app                     # React + Vite (défaut)
yarn egen create mon-app --dir packages/apps/mon-app --framework vue     # Vue 3 + Vite
yarn egen create mon-app --dir packages/apps/mon-app --framework vanilla # JavaScript natif, sans bundler (import map)
```

Seule l'intégration `embedded` (iframe) est disponible pour le moment. Le projet est refusé si le répertoire existe et n'est pas vide.

### `check-app`

Vérifie une app avant de la déployer ; code de sortie `1` s'il y a une erreur (`--strict` : aussi pour un avertissement ; `--json` pour la CI).

```bash
egen check-app                                   # répertoire courant
egen check-app ./mon-app --shell-origin https://egen.exemple.org --probe
```

- **App native** : `name` (et conteneur `var` valide), `browser`, `peerDependencies`, entrée `main` exposée sous `./start`, `src/routes.json` ↔ composants réellement exportés.
- **App embarquée** : `egen-config.json` (ou `public/egen-config.json`) validé comme le Shell, intégration en iframe (`--shell-origin`, `--probe`), migration v1 → v2.
- **Dépréciations** (`connectToEgen`) et **sécurité** (bac à sable, `sensitiveParams`, jeton dans `localStorage`).

### `manifest validate`

```bash
egen manifest validate [egen-config.json] [--allow-insecure-localhost] [--json]
```

## Client branding (favicon, PWA icon)

`egen` and the app shell are generic and ship no brand identity, only neutral placeholders. A client project supplies its own favicon and installable-app icon by pointing `EGEN_BRAND_DIR` to a folder containing `favicon.ico` and/or `icon-512.png`:

```sh
# .env.development (or .env.production, or the process environment)
EGEN_BRAND_DIR=branding/shell
```

A relative path is resolved from the root of the consuming monorepo. `develop` serves that folder ahead of the app shell's own assets, and `build` copies it over them. Missing files fall back to the neutral ones, and an invalid path is ignored with a warning.
