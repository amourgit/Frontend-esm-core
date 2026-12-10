:wave: New to our project? Be sure to review the [Egen 3 Frontend Developer Documentation](https://egen.atlassian.net/wiki/x/IABBHg). You may find the [Introduction](https://egen.atlassian.net/wiki/x/94ABCQ) especially helpful.

> **Séparation Framework / Core :** depuis la restructuration, ce dépôt (`Frontend-esm-core`) ne contient plus que le code spécifique à l'application ESM Core (les frontend modules sous `packages/apps/*`). Tout le code générique et réutilisable (`@egen-civitas/esm-*`, l'app shell, le CLI `egen`) vit désormais dans le dépôt séparé [`Frontend-esm-framework`](https://github.com/amourgit/Frontend-esm-framework), publié sur npm sous le scope `@egen-civitas` et consommé ici comme une vraie dépendance externe versionnée (voir `docs/analyse-separation-framework.md` pour l'historique de la migration).

Below is the documentation for this repository.

# ESM Core

This repository contains the application-specific frontend modules for ESM Core. It consumes [`Frontend-esm-framework`](https://github.com/amourgit/Frontend-esm-framework) — the app shell, the `egen` CLI, and all the `@egen-civitas/esm-*` framework packages (configuration, extension system, state management, styleguide, etc.) — as an external dependency rather than embedding that code here.

## Available Packages

### Frontend modules

A set of frontend modules provides the core technical functionality of the application.

- [@egen-civitas/esm-devtools-app](packages/apps/esm-devtools-app)
- [@egen-civitas/esm-notifications-app](packages/apps/esm-notifications-app)
- [@egen-civitas/esm-settings-app](packages/apps/esm-settings-app)
- [@egen-civitas/esm-help-menu-app](packages/apps/esm-help-menu-app)
- [@egen-civitas/esm-implementer-tools-app](packages/apps/esm-implementer-tools-app)
- [@egen-civitas/esm-login-app](packages/apps/esm-login-app)
- [@egen-civitas/esm-search-app](packages/apps/esm-search-app)
- [@egen-civitas/esm-launcher-app](packages/apps/esm-launcher-app)
- [@egen-civitas/esm-side-panel-app](packages/apps/esm-side-panel-app)
- [@egen-civitas/esm-navigation-app](packages/apps/esm-navigation-app)
- [@egen-civitas/esm-primary-navigation-app](packages/apps/esm-primary-navigation-app)
- [@egen-civitas/esm-offline-tools-app](packages/apps/esm-offline-tools-app)
- [@egen-civitas/esm-branding-app](packages/apps/esm-branding-app)
- [@egen-civitas/esm-user-profile-app](packages/apps/esm-user-profile-app)
- [@egen-civitas/esm-spaces-sites-app](packages/apps/esm-spaces-sites-app)
- [@egen-civitas/esm-language-app](packages/apps/esm-language-app)
- [@egen-civitas/esm-appearance-app](packages/apps/esm-appearance-app)
- [@egen-civitas/esm-clock-app](packages/apps/esm-clock-app)

## Development

### Getting Started

To set up the repository for development, run the following commands:

```sh
yarn
yarn setup
```

> **Note:** If `yarn setup` fails or causes system resource issues, use this alternative instead:
>
> ```sh
> yarn build --concurrency 1
> ```
>
> Both commands build all the packages — once either completes successfully, you can proceed to [running the app shell and the framework](#running-the-app-shell-and-the-framework).

### Building

To build all packages in the repository, run the following command:

```sh
yarn build
```

You can also verify all packages in one step using `yarn`:

```sh
yarn verify
```

### Running the app shell and the framework

```sh
yarn run:shell
```

`run:shell` runs only the shell and the framework (not the frontend modules).

### Running the frontend modules in `apps`

```sh
yarn start --sources packages/apps/<app folder>
```

For example, to run the Login app, run:

```sh
yarn start --sources packages/apps/esm-login-app
```

This will spin up a development server with hot module reloading so any changes you make to the code in the app will be reflected automatically in the browser.

### Running the tooling

The `egen` CLI lives in this monorepo at `packages/tooling/egen` (`@egen-civitas/egen`, workspace). Just run it directly:

```sh
yarn run:egen --help
```

### Running tests

#### Unit tests

To run tests for all packages, run:

```bash
yarn turbo run test
```

To run tests in `watch` mode, run:

```bash
yarn turbo run test:watch
```

To run tests for a specific package, pass the package name to the `--filter` flag. For example:

```bash
yarn turbo run test --filter="@egen-civitas/esm-styleguide"
```

To run a specific test file, run:

```bash
yarn turbo run test -- login
```

This command runs tests only in files whose names match the provided string.

You can also run those matching tests in watch mode by running:

```bash
yarn turbo run test:watch -- login.test
```

To generate a `coverage` report, run:

```bash
yarn turbo run coverage
```

By default, `turbo` will cache test runs. This means that re-running tests without changing any of the related files will return the cached logs from the last run. To bypass the cache, run tests with the `force` flag, as follows:

```bash
yarn turbo run test --force
```

#### Running End-to-End (E2E) tests

E2E tests run against a complete Egen stack in Docker containers. The test runner handles everything automatically: building the frontend, starting containers, running tests, and cleanup.

**Prerequisites:**

Install Playwright browsers before your first run:

```bash
npx playwright install
```

**Running E2E tests:**

```bash
yarn test-e2e
```

This single command will:
1. Build the frontend with your local changes
2. Start Docker containers (backend, database, gateway, frontend)
3. Wait for the backend to be ready
4. Run all E2E tests in headless mode
5. Automatically stop and remove containers when done

**Common options:**

```bash
# Run tests with browser visible
yarn test-e2e -- --headed

# Run tests in Playwright's interactive UI mode
yarn test-e2e -- --ui

# Run a specific test file
yarn test-e2e -- login.spec.ts

# Keep containers running on test failure (for debugging)
yarn test-e2e --keep-on-failure

# CLI-friendly output (no browser popup, useful for LLM tools)
yarn test-e2e --list
```

**Running tests on multiple branches:**

You can run E2E tests on different branches simultaneously in separate terminal windows. Each run automatically uses a unique port and container names based on your git branch, so there's no interference between concurrent test runs.

**Testing against a remote instance:**

To test against a remote instance instead of Docker containers, set the `E2E_BASE_URL` environment variable:

```bash
E2E_BASE_URL=https://dev.egen.alpha.vercel.com/egen yarn playwright test
```

Note: When testing against a remote instance, use `yarn playwright test` directly (not `yarn test-e2e`) since you don't need the Docker environment.

Read the [e2e testing guide](https://egen.atlassian.net/wiki/spaces/docs/pages/150962731/Testing+Frontend+Modules+O3) to learn more about End-to-End tests in this project.

### Linking the framework

`Frontend-esm-framework` is now consumed as a regular published npm dependency (`@egen-civitas/*`, real semver ranges) — no more relative workspace path to a sibling clone. Day-to-day, `yarn install` here just pulls the published packages like any other dependency.

To test a not-yet-published change to a framework package against this repo, use `yarn link` (or `yalc` if `yarn link` gives you trouble):

1. In `Frontend-esm-framework`, build the package you're changing (`yarn turbo run build --filter=@egen-civitas/<package-name>`), then `yarn link` inside that package's directory.
2. Back in this repo, `yarn link @egen-civitas/<package-name>`.
3. Restart your dev server (`yarn start`) — it now resolves that package from your local framework checkout instead of the published version.
4. **Undo the link before opening a PR** (`yarn unlink @egen-civitas/<package-name>` in this repo, then reinstall) — a linked local path must never end up in a committed lockfile.

If you're unsure whether your linked version is actually being used, add a `console.log` at the top level of a file you're working on and check whether it prints.

### Version and release, and framework API documentation

Versioning, releasing, and publishing `@egen-civitas/*` packages (and generating their TypeDoc API documentation) is no longer done from this repository — that process now lives in [`Frontend-esm-framework`](https://github.com/amourgit/Frontend-esm-framework), since that's where those packages are actually defined. See that repository's own README for the current process.

> **⚠️ `.github/workflows/docs-build.yml` (and the other `docs-*.yml` workflows) need attention.** They run `yarn turbo run document`, which builds `esm-framework`'s TypeDoc output at `packages/framework/esm-framework/docs/` — a path that only ever existed here through the now-removed relative workspace link. `core`'s own `packages/` has never contained a literal `framework/` directory, so this pipeline could not have produced real output even before this change. It should be moved to live in `Frontend-esm-framework` (where the source now canonically resides) rather than patched in place — not done as part of this fix given how security-sensitive that workflow is (PR-triggered code execution, attack-file gating, artifact validation). Flagged here rather than silently left for someone to discover via a failed CI run.

This repo's own `package.json` is `"private": true` and isn't published; it's versioned and deployed independently of the framework.

### Multiplateforme (Web, Android, iOS)

Le programme qui rend les apps de ce dépôt exécutables dans une application native (WebView dans un Host Capacitor), sans régression Web, est documenté dans
[`docs/multiplateforme/`](docs/multiplateforme/README.md) : cadrage, état des lieux, classification des 26 apps, **plan par phases (P0 à P10)**, contrat de session et de login natifs,
guide du développeur, tests et CI, registre des décisions et des risques. L'avancement est dans [`docs/SUIVI-MULTIPLATEFORME.md`](docs/SUIVI-MULTIPLATEFORME.md).

**Règles à connaître avant de modifier une app** : le Web ne change pas ; aucun jeton dans le WebView ; aucune ressource distante en natif ; liens externes par `ExternalLink` (jamais `<a target="_blank">` brut) ;
publication manuelle : incrémenter `version` de l'app modifiée (sinon elle n'est pas republiée).

## Design Patterns

For documentation about our design patterns, please visit our [design system documentation website](https://egen.alpha.vercel.com/design-system).

## Bumping Playwright

Be sure to update the Playwright version in the [Bamboo Playwright Docker image](e2e/support/bamboo/playwright.Dockerfile) whenever making version changes.
Also, ensure you specify fixed (pinned) versions of Playwright in the `package.json` file to maintain consistency between the Playwright version used in the Docker image for Bamboo test execution and the version used in the codebase.

---

## Architecture : une instance EGEN par organisation

EGEN n'a **aucun mécanisme de multitenancy applicatif**. Chaque organisation (institution, entreprise, administration) dispose de sa
propre instance, déployée et exploitée indépendamment, sur son propre domaine :

- `egen.civitas.com` : instance CIVITAS ;
- `ung.civitas.com` : instance UNG ;
- `ministere.civitas.com`, `mairie.civitas.com` : instances d'un ministère, d'une mairie.

Une Gateway centrale peut gérer ces domaines, mais chacun pointe vers son propre environnement d'exécution. Le domaine, l'instance et son
infrastructure constituent le périmètre organisationnel d'exécution ; l'instance n'a besoin d'aucune sélection, résolution ou
identification de tenant pour démarrer.

L'organisation **interne** à une instance reste portée par les **Espaces** et les **Sites** (`@egen-civitas/esm-spaces-sites-app`, variables
`EGEN_CTX_*`), et l'identité par l'authentification de l'instance (Keycloak). Voir `docs/architecture-espace-site/`.
