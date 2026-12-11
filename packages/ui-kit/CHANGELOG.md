# @egen/ui-kit

## 0.3.0

### Minor Changes

- a6b5cb9: Rails du workbench : l'emplacement d'une option est désormais une **proposition** de l'app (slot + `meta.rail` + `meta.order`), modifiable à chaud par glisser-déposer (`@dnd-kit`, un seul contexte pour les deux rails) ou par le menu contextuel du bouton. La zone ouverte découle de la position courante (rail gauche haut → zone gauche, rail droit haut → zone droite, groupe bas → zone basse) et le contenu reste rendu par le slot déclaré. Une option ouverte qui change de zone s'y rouvre. Seules les surcharges sont mémorisées (`localStorage`, `egen-workbench-rail-layout`).

  Ajouts : `railLayoutStore`, `resetRailLayout`, `moveToolWindow`, `restoreToolWindowPlacement`, `resolveToolWindowZone`, `WorkbenchRails`, `useRailLayout`. `openToolWindow` / `toggleToolWindow` / `closeToolWindow` ouvrent la zone réelle de l'option (l'ancre passée n'est qu'un repli) : aucune modification requise côté apps.

## 0.2.0

### Minor Changes

- 47beb6c: Première publication du ui-kit.

  - Surfaces : `@egen/ui-kit` (sans état), `@egen/ui-kit/internal` (runtime : modales, workspaces, thème — singleton fourni par le shell), `@egen/ui-kit/components/<section>/<nom>`.
  - Distribution par copie : registre shadcn dans `dist/r/` (`@egen/ui-kit/r/*`), thème optionnel `theme`.
  - Rupture par rapport aux sources du dépôt : `components/autres/*` est réparti par section, les démos ne sont plus dans le paquet ;
    `node node_modules/@egen/ui-kit/scripts/migrate-autres.mjs src` migre une app.
