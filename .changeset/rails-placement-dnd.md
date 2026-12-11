---
'@egen/ui-kit': minor
---

Rails du workbench : l'emplacement d'une option est désormais une **proposition** de l'app (slot + `meta.rail` + `meta.order`), modifiable à chaud par glisser-déposer (`@dnd-kit`, un seul contexte pour les deux rails) ou par le menu contextuel du bouton. La zone ouverte découle de la position courante (rail gauche haut → zone gauche, rail droit haut → zone droite, groupe bas → zone basse) et le contenu reste rendu par le slot déclaré. Une option ouverte qui change de zone s'y rouvre. Seules les surcharges sont mémorisées (`localStorage`, `egen-workbench-rail-layout`).

Ajouts : `railLayoutStore`, `resetRailLayout`, `moveToolWindow`, `restoreToolWindowPlacement`, `resolveToolWindowZone`, `WorkbenchRails`, `useRailLayout`. `openToolWindow` / `toggleToolWindow` / `closeToolWindow` ouvrent la zone réelle de l'option (l'ancre passée n'est qu'un repli) : aucune modification requise côté apps.
