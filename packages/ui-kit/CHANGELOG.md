# @egen/ui-kit

## 0.2.0

### Minor Changes

- 47beb6c: Première publication du ui-kit.

  - Surfaces : `@egen/ui-kit` (sans état), `@egen/ui-kit/internal` (runtime : modales, workspaces, thème — singleton fourni par le shell), `@egen/ui-kit/components/<section>/<nom>`.
  - Distribution par copie : registre shadcn dans `dist/r/` (`@egen/ui-kit/r/*`), thème optionnel `theme`.
  - Rupture par rapport aux sources du dépôt : `components/autres/*` est réparti par section, les démos ne sont plus dans le paquet ;
    `node node_modules/@egen/ui-kit/scripts/migrate-autres.mjs src` migre une app.
