# @egen/ui-kit

> Workspace : `@egen/ui-kit` (Shell, apps et tooling du Core, en `workspace:*`). Publié sur npm sous
> **`@egen-civitas/ui-kit`** pour les applications externes : remplacer `@egen/ui-kit` par `@egen-civitas/ui-kit`
> dans les imports ci-dessous. Voir `docs/publication-npm.md`.

Bibliothèque de composants React réutilisables du core EGEN — le « styleguide applicatif ».

Elle complète `@egen-civitas/esm-styleguide` (primitives stables) : ici vivent les composants
métier et les imports open-source, organisés par catégorie, consommables par n'importe quelle
app via `import { ... } from '@egen/ui-kit'`.

## Structure

```
src/
  index.ts                          # barrel public — uniquement les composants « promus »
  components/<catégorie>/<slug>.ts  # un fichier par item : ré-export du registry
  components/data/data-table/       # composant « maison » complet (plusieurs fichiers)
  registry/new-york-v4/             # code source partagé, par couche (lib, hooks, ui, … workspaces)
  theme/index.ts                    # façade sur @egen-civitas/esm-theme (thème runtime)
scripts/
  add-component.mjs                 # import depuis un registry open-source
  build.mjs                         # transpile swc src → dist (pattern framework)
sources.json                        # registries externes connues
egen.tw.css                         # entrée Tailwind v4 autonome (mapping → variables du thème)
```

- **`components/<cat>/<slug>.ts`** : `export *` des fichiers de l'item +
  `export { default as X }` pour les `export default` nommés (le registry shadcn
  les utilise massivement).
- **`registry/`** : arborescence partagée style projet shadcn — les imports
  `@/registry/new-york-v4/X` ont été réécrits en chemins relatifs à l'import.
- **Catégories** : la section native du registry, jamais de fourre-tout : `ui` (primitives shadcn), `buttons`, `data`,
  `forms`, `feedback`, `layout`, `media`, `navigation`, `overlays`, `workspaces`, `grid`, `loading`, `sections`
  (ordre des couches : `layers.json`).
- **Démos** (`examples`, `blocks`, `charts`, `internal`) : hors du paquet, dans `esm-ui-kit-app/src/demos`. Le paquet
  ne les importe jamais ; `add:component` les y écrit.

## Thème — aucune valeur codée en dur

Les composants consomment des variables CSS (`var(--primary)`, `var(--background)`…),
jamais de couleurs en dur. **Le contenu complet des thèmes provient du package
framework `@egen-civitas/esm-theme`** (contrat Tweakcn : toutes les variables,
clair + sombre, mode `.dark`, surcharges) :

| Cas | Ce qu'il faut faire |
| --- | --- |
| App interne du core | Rien — le shell a déjà appelé `setupTheme()` (singleton). Utiliser `getThemeMode()` / `toggleThemeMode()` depuis `@egen/ui-kit/theme` si besoin. |
| Application externe (Storybook…) | `import { setupUiKitTheme } from '@egen/ui-kit/theme'` puis `await setupUiKitTheme({ app: 'mon-app' })` au démarrage. Si l'app est servie à la **même origine** que le Core, `GET /api/theme` renvoie le thème résolu de la session (tenant, utilisateur, surcharges) — le thème courant exact. Sinon, le thème de repli embarqué dans esm-theme s'applique. |

`@egen/ui-kit/theme` ré-exporte l'API complète d'esm-theme (`setupTheme`,
`getTheme`, `getThemeMode`, `setThemeMode`, `toggleThemeMode`, `reloadTheme`,
`ThemeStylesRuntime`, `defaultThemeStyles`, `themeStylesToCss`, types).

## Styles — Tailwind v4

`egen.tw.css` est une entrée Tailwind v4 **autonome** pour les consommateurs qui
n'ont pas `@egen-civitas/tailwind-preset` (Storybook, app externe) :

```ts
import '@egen/ui-kit/egen.tw.css';   // une fois, avant les composants
```

Elle génère les utilitaires des composants du kit (`@source "./dist"`) et les
rattache aux variables du thème (`@theme inline`). Dans le core, les apps
utilisent le preset du framework et ajoutent `@source` vers `ui-kit/dist`
(voir `esm-ui-kit-app/src/tailwind.tw.css`).

## Consommer

```ts
import { DataTable } from '@egen/ui-kit';                                     // composant promu (barrel)
import { DataTable } from '@egen/ui-kit/components/data/data-table';          // idem, sous-chemin explicite
import { Badge } from '@egen/ui-kit/components/ui/badge';                     // section 'ui' du registry
import { Button } from '@egen/ui-kit/registry/new-york-v4/ui/button';         // source registry brute
import { useMediaQuery } from '@egen/ui-kit/hooks/use-media-query';           // hook
```

| Sous-chemin | Contenu |
| --- | --- |
| `.` | composants promus (barrel `src/index.ts`) |
| `./components/*` | un fichier par item (`components/<cat>/<slug>.ts`) |
| `./registry/*` | sources registry brutes (`registry/new-york-v4/**`) |
| `./hooks/*` | hooks utilitaires |
| `./theme` | façade thème (`@egen-civitas/esm-theme`) |
| `./egen.tw.css` | entrée Tailwind autonome |
| `./sources.json` | registries externes connues |

Promotion : déplacer `components/<cat>/<slug>.ts` vers sa catégorie et ajouter
`export * from './components/<cat>/<slug>';` dans `src/index.ts`.

## Build & publication

```bash
yarn workspace @egen/ui-kit build     # swc → dist + tsc → .d.ts (comme esm-styleguide)
yarn workspace @egen/ui-kit test      # vitest
yarn workspace @egen/ui-kit typescript
```

`dist/` est généré (gitignoré) ; `files`/`exports`/`publishConfig.access:
restricted` sont prêts pour `npm publish` / `yarn npm publish` sous un scope
client. `prepack` lance le build automatiquement.

## Importer des composants open-source

```bash
yarn workspace @egen/ui-kit add:component <source> <item> [--category=<cat>] [--name=<slug>]
yarn workspace @egen/ui-kit add:component <source> --all               # tout le registry, rangé par section
yarn workspace @egen/ui-kit add:component <source> --list=items.json   # liste locale
```

- `<source>` : nom d'une entrée de `sources.json` (`shadcn`) ou URL de registry.
- Format accepté : registry shadcn `{ files: [{ path, content }] }`.
- Les items dépendant de `next/*` sont ignorés (incompatibles MF).
- Le script affiche les dépendances npm requises → `yarn workspace @egen/ui-kit add …`.
- Un stub de vitrine est généré dans `esm-ui-kit-app/src/ui-kit/catalog/<cat>/<slug>/` (`<cat>` = section du registry).

## Vitrine de test

`@egen/esm-ui-kit-app` (route `ui-kit`) consomme le package comme n'importe quelle app :
le `catalog/` contient les entrées de démonstration (données mocks, actions, variantes,
atelier JSON de props), découvertes par convention (`scripts/generate-catalog.mjs`).

**Organisation — une seule taxonomie** (`esm-ui-kit-app/src/ui-kit/kit/taxonomy.ts`), qui reflète le paquet :

| Famille | Groupes | Source de vérité |
| --- | --- | --- |
| **Composants** | les sections de `registry/new-york-v4`, dans l'ordre des couches de `layers.json` (ui, media, buttons, data, forms, grid, layout, loading, navigation, sections, feedback, overlays, workspaces) | ce paquet |
| **Démos** | `examples`, `blocks`, `charts` (`internal` masqué) | `esm-ui-kit-app/src/demos` |

- Le dossier `catalog/<groupe>/<nom>/` **est** le groupe d'affichage : pas de champ `group`, pas de fourre-tout.
- Toutes les sections visibles sont listées, même sans fiche (« à documenter ») : la vitrine montre la couverture réelle.
- Ajouter une section au registry : la déclarer dans `layers.json` **et** dans `taxonomy.ts` — `taxonomy.test.ts` échoue tant que les deux ne sont pas alignés.
- Ajouter un composant : `yarn workspace @egen/ui-kit add:component …`, ou déposer `catalog/<section>/<nom>/index.tsx`.

## Migrer une app depuis `components/autres/*`

```sh
node node_modules/@egen/ui-kit/scripts/migrate-autres.mjs src            # --dry-run pour prévisualiser
```

## Distribution

| Consommateur | Mode | Comment |
|---|---|---|
| App du Core | paquet workspace | `@egen/ui-kit` (sans état) et `@egen/ui-kit/internal` (runtime, singleton fourni par le shell) |
| App externe | dépendance npm | mêmes surfaces ; preset `@egen/egen/default-rspack-config` pour partager le runtime |
| App externe | copie des sources (primitives) | registry shadcn généré dans `dist/r/` |

Mode copie, dans le `components.json` de l'app :

```json
{ "registries": { "@egen": "https://cdn.jsdelivr.net/npm/@egen-civitas/ui-kit@0/dist/r/{name}.json" } }
```

Le registre est servi par npm (via jsDelivr) : il est versionné avec le paquet, `@0` suit les mises à jour compatibles.

```sh
npx shadcn@latest add @egen-civitas/button
npx shadcn@latest add @egen-civitas/theme    # optionnel : couleurs EGEN (écrase les variables de l'app)
```

## Couches

L'ordre des dossiers de `src/registry/new-york-v4` est déclaré dans `layers.json` et vérifié en CI.
