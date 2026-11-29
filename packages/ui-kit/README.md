# @egen/ui-kit

Bibliothèque de composants React réutilisables du core EGEN — le « styleguide applicatif ».

Elle complète `@egen-civitas/esm-styleguide` (primitives stables) : ici vivent les composants
métier et les imports open-source, organisés par catégorie, consommables par n'importe quelle
app via `import { ... } from '@egen/ui-kit'`.

## Structure

```
src/
  index.ts                          # barrel public — uniquement les composants « promus »
  components/<catégorie>/<slug>/    # un dossier par item : index.ts de ré-export
  registry/new-york-v4/             # code source partagé (fusion des registries importés)
  hooks/                            # hooks utilitaires (use-media-query, use-copy-to-clipboard)
scripts/
  add-component.mjs                 # import depuis un registry open-source
  restructure-registry.mjs          # migration one-shot (registry partagé)
  fix-item-indexes.mjs              # complétion des index (defaults nommés)
sources.json                        # registries externes connues
```

- **`components/<cat>/<slug>/index.ts`** : `export *` des fichiers de l'item +
  `export { default as X }` pour les `export default` nommés (le registry shadcn
  les utilise massivement).
- **`registry/`** : arborescence partagée style projet shadcn — les imports
  `@/registry/new-york-v4/X` ont été réécrits en chemins relatifs à l'import.
- **Catégories** : `data`, `forms`, `feedback`, `layout`, `navigation`, `media`,
  `autres` (zone d'attente des imports groupés, à trier).

## Importer des composants open-source

```bash
yarn workspace @egen/ui-kit add:component <source> <item> [--category=<cat>] [--name=<slug>]
yarn workspace @egen/ui-kit add:component <source> --all               # tout le registry → 'autres'
yarn workspace @egen/ui-kit add:component <source> --list=items.json   # liste locale
```

- `<source>` : nom d'une entrée de `sources.json` (`shadcn`) ou URL de registry.
- Format accepté : registry shadcn `{ files: [{ path, content }] }`.
- Les items dépendant de `next/*` sont ignorés (incompatibles MF).
- Le script affiche les dépendances npm requises → `yarn workspace @egen/ui-kit add …`.
- Un stub de vitrine est généré dans `esm-ui-kit-app/src/ui-kit/catalog/<cat>/<slug>/`.

## Consommer

```ts
import { DataTable } from '@egen/ui-kit';                                   // composant promu
import { Badge } from '@egen/ui-kit/src/components/autres/badge';          // item 'autres'
```

Promotion : déplacer `components/<cat>/<slug>/` vers sa catégorie et ajouter
`export * from './components/<cat>/<slug>';` dans `src/index.ts`.

## Vitrine de test

`@egen/esm-ui-kit-app` (route `ui-kit`) consomme le package comme n'importe quelle app :
le `catalog/` contient les entrées de démonstration (données mocks, actions, variantes,
atelier JSON de props) auto-découvertes par `import.meta.glob`.
