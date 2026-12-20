# Suivi — Ouverture de zones libre (rails × zones), séparée des régions

> **Point de reprise** : **O1 faite** (ouverture de zones) et **O2a faite** (groupes de rail libres et nommés). Reste
> **O2b** (rendre les options et groupes du rail par l'arbre de régions). Mettre ce fichier à jour à CHAQUE étape
> terminée avant de pousser.

## 1. Demande (Kim, 19/12/2026)

La topbar est l'exemple de référence : ses options sont des éléments de régions autonomes, placés et regroupés par
l'arbre global. Les rails et les zones suivent la même voie :

1. Les options des rails sont des contributions aux régions `page.rail-gauche` / `page.rail-droite` (comme la topbar), avec
   des groupes libres : plus de « groupe haut / groupe bas » imposé.
2. **Quelle zone une option ouvre** n'a rien à voir avec les régions : c'est un **autre système**, séparé, configuré
   proprement (pas en dur) et totalement croisé : une option du rail gauche peut ouvrir la zone droite ou basse.
3. Une option qui ne fait que naviguer vers une page n'ouvre aucune zone.
4. Configuration par clic droit, sur une option ou sur un groupe d'options.

## 2. Les trois systèmes à ne pas confondre

| Système | Répond à | Où |
| --- | --- | --- |
| **Régions** (framework `esm-regions`, arbre `page.*`) | où sont placés les options, les groupes, les zones | `docs/SUIVI-SHELL-REGIONS.md` |
| **Placement** des options | quel rang, quel groupe a choisi l'utilisateur | `workbench/rail-layout.ts` |
| **Ouverture de zones** (ce document) | quelle zone s'ouvre au clic | `workbench/zone-opening.ts` |

## 3. Ce que fait O1 (fait)

- **Configuration déclarée** : `meta.opening: { zone: 'left' | 'right' | 'bottom', mode?: 'default' | 'separate' }` dans le
  `routes.json` de l'option (contrat : framework `esm-extensions`, `TOOL-WINDOWS.md`). Absente → comportement d'avant.
- **Choix de l'utilisateur** : clic droit sur une option (section « S'ouvre dans » : Automatique, Zone gauche, Zone droite,
  Zone basse) ou clic droit sur un groupe (« Le groupe ouvre dans »). Mémorisé (`egen-workbench-zone-opening`, versionné,
  seulement les écarts) ; « Tout réinitialiser » l'efface aussi.
- **Ordre de résolution** (`resolveOpening`) : choix pour l'option > choix pour le groupe > `meta.opening` > position dans
  le rail (compatibilité). `ToolWindow.zone`, `zoneSource` et `zoneOverride` l'exposent.
- **Table zone → région** : `ZONE_REGION_IDS` (`page.zone-gauche`, `page.zone-droite`, `page.zone-bas`), en configuration.
- Une option ouverte qui change de zone s'y rouvre aussitôt (compartiment par défaut ou séparé selon son mode).
- Code : `zone-opening.ts` (modèle pur + store), `use-tool-windows.ts` (résolution), `workbench.store.ts`
  (`setToolWindowOpeningZone`, `setGroupOpeningZone`), `rail-menu.ts` (sections), `rail-context-menu.component.tsx`
  (cible option ou groupe), `tool-window-rail.component.tsx` (clic droit sur le groupe). Tests : `zone-opening.test.ts`.
- Le compartiment séparé se décide désormais d'après la zone **résolue** (`tool.compartment`), plus d'après le groupe.

## 4. O2a : groupes de rail libres (fait)

- `RailGroup` n'est plus `'top' | 'bottom'` mais un nom libre (lettres, chiffres, tirets). `top` et `bottom` existent toujours
  et gardent leur comportement ; tout autre groupe existe dès qu'une option s'y range ou qu'il est déclaré.
- **Rangement** : `meta.group` dans le `routes.json` (contrat : framework `esm-extensions`). L'option va dans ce groupe du
  rail de son slot (`rail` pour le slot de zone basse).
- **Déclaration** : `registerRailGroup({ rail, id, label?, anchor?: 'start' | 'end', order? })` (`rail-groups.ts`) nomme un
  groupe, le place avant (`start`) ou après (`end`) l'espace libre du rail, et le fait exister sans option.
- **Utilisateur** : le glisser-déposer, « Déplacer vers » et le clic droit sur un groupe couvrent tous les groupes existants ;
  placement, ordre et ouverture mémorisés par clé `côté:groupe` (relecture tolérante, même version de stockage).
- La zone ouverte reste indépendante du groupe (section 3) : un groupe libre ouvre par défaut la zone de son côté.
- Le compartiment séparé se décide sur la zone résolue. Pendant un glisser, l'aperçu de séparation utilise la position
  de départ de l'option.

## 4 bis. O2b : à faire

- Rendre les rails par les régions (`page.rail-gauche`, `page.rail-droite`) : une option est un élément de région dont le
  parent par défaut est son rail ; chaque groupe est une sous-région déclarée par configuration (`registerRailGroup` en est
  l'équivalent actuel, hors arbre). Le glisser-déposer, qui vit dans une seule racine React pour les deux rails, devra
  être repensé pour des sous-régions montées séparément.
- Le système d'ouverture n'a pas à changer pour cela : il ne connaît que des ids d'option et de groupe.

## 5. Pièges

- Ne pas déduire la zone de la position hors de `resolveOpening` : c'est le seul endroit (repli de compatibilité).
- Une option du groupe du bas qui ouvre une zone latérale reste dans le groupe du bas : son bouton ne bouge pas.
