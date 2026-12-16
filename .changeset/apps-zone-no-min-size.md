---
'@egen/ui-kit': patch
---

`#egen-apps-container` n'impose plus de hauteur minimale (`min-height: 400px` supprimé) : la zone des applications
suit l'espace disponible, et une app qui déclare `data-egen-fill` l'occupe entièrement.
