# Suivi — Ouverture de zones libre (rails × zones), rails dans les régions

> **Point de reprise** : **O1** (ouverture de zones libre), **O2a** (groupes nommés) et **O2b** (rails rendus par l'arbre de
> régions) sont faits. Le glisser-déposer et le déplacement des options et des groupes sont ceux du moteur de régions
> (mode édition) : ils ne se refont jamais dans les rails. Mettre ce fichier à jour à CHAQUE étape terminée avant de pousser.

## 1. Demande (Kim, 19/12/2026)

La topbar est l'exemple de référence : ses options sont des éléments de régions autonomes, placés et regroupés par
l'arbre global. Les rails et les zones suivent la même voie :

1. Les options des rails sont des contributions aux régions `page.rail-gauche` / `page.rail-droite` (comme la topbar), avec
   des groupes libres : plus de « groupe haut / groupe bas » imposé.
2. **Quelle zone une option ouvre** n'a rien à voir avec les régions : c'est un **autre système**, séparé, configuré
   proprement (pas en dur) et totalement croisé : une option du rail gauche peut ouvrir la zone droite ou basse.
3. Une option qui ne fait que naviguer vers une page n'ouvre aucune zone.
4. Configuration par clic droit, sur une option ou sur un groupe d'options.

## 2. Qui fait quoi

| Système | Répond à | Où |
| --- | --- | --- |
| **Régions** (framework `esm-regions`, arbre `page.*`) | où sont placés et déplacés les options, les groupes et les zones ; glisser-déposer | `docs/SUIVI-SHELL-REGIONS.md` |
| **Rails** (`workbench/rail-regions.ts`, `rail-options.component.tsx`) | **indexent** l'arbre : options (éléments) et groupes (régions `groupe.*`) | ui-kit |
| **Ouverture de zones** (`workbench/zone-opening.ts`) | quelle zone s'ouvre au clic, pour une option ou un groupe | ui-kit |

## 3. Les rails dans l'arbre (O2b, fait)

- Chaque option de rail est un **élément** de l'arbre (`rail.option.<id>`), posé par `RailOptionElements` dans le fournisseur
  de régions du shell (`regions-root`). Son parent par défaut est la région de son groupe : `page.rail-gauche.groupe.haut`
  (slots de rail) ou `…groupe.bas` (slot de zone basse), ou `…groupe.<nom>` avec `meta.group`.
- **Groupes** : toute région de `page.rail-gauche` / `page.rail-droite` dont l'id contient un segment `groupe.<nom>`. Deux
  existent par défaut par rail (`esm-layout-app`, `routes.json`). Une app en déclare d'autres comme n'importe quelle région
  (clé `regions` de son `routes.json`) ; si une option référence un groupe que personne n'a déclaré, une proposition de rang bas
  le crée sous le rail. Les groupes se placent où l'on veut dans l'arbre ; le moteur gère leur mise en page (`size.grow`
  pousse le groupe du bas).
- **Déplacement** : en mode édition, le moteur de régions déplace options et groupes. Une option déjà ouverte suit sa zone
  (`syncOpenToolWindows`).
- **Index** (`indexRails`, publié dans `railIndexStore` par `RailIndexer`) : groupes par côté et groupe de chaque option.
  Lisible hors de l'arbre React (les zones sont dans d'autres racines).
- **Option** : clic droit (mode édition) → « S'ouvre dans » (Automatique, Zone gauche, droite, basse), mode d'ouverture, retour
  aux réglages de l'app. **Groupe** : clic droit sur le groupe, hors d'un bouton → « Le groupe ouvre dans ».
- Plus de « Déplacer vers » ni de glisser-déposer propre aux rails : supprimés (régions).

## 4. Ouverture de zones (O1)

- **Déclaré** : `meta.opening: { zone: 'left' | 'right' | 'bottom', mode?: 'default' | 'separate' }` (contrat : framework
  `esm-extensions`, `TOOL-WINDOWS.md`). Une option qui navigue seulement vers une page n'en déclare pas.
- **Choix de l'utilisateur** : mémorisé (`egen-workbench-zone-opening`, seulement les écarts) ; les groupes sont désignés par l'id
  de leur région. « Tout réinitialiser » l'efface.
- **Ordre de résolution** (`resolveOpening`) : choix pour l'option > choix pour le groupe > `meta.opening` > position (groupe
  `bas` → zone basse, sinon la zone du côté). `ToolWindow.zone`, `zoneSource`, `zoneOverride`, `groupId` l'exposent.
- **Table zone → région** : `ZONE_REGION_IDS` (`page.zone-gauche`, `page.zone-droite`, `page.zone-bas`).
- Le compartiment séparé se décide sur la zone résolue. Mode d'ouverture mémorisé dans `egen-workbench-rail-layout` (version 2 :
  seulement les modes ; placements et ordre des versions antérieures sont ignorés, ils sont ceux des régions).

## 4 bis. Visibilité des options par règle (fait)

- `meta.visibility` (contrat : framework `esm-extensions`) reprend la syntaxe des régions : `rule` (route, rôle… évalués par le moteur),
  `dimensions`, `hidden`, `requiresActiveApp`. `RailOptionElements` la transmet comme **réglage de l'élément** (`RegionItem settings`) :
  c'est le moteur qui masque le bouton, et les couches de configuration (organisation, équipe, utilisateur) peuvent la remplacer
  sans toucher au code de l'app.
- `requiresActiveApp` l'emporte sur `meta.global` (défaut : vrai, sauf `global` et rail droit), comme dans `regions-root`.
- Une option que le moteur ne garde pas dans l'arbre (règle ou dimension non satisfaite, masquage explicite) garde son élément mais
  **n'ouvre plus sa zone** : `ToolWindow.available` (index `present` de `railIndexStore`) ; en mode édition, le moteur la montre
  estompée pour la réafficher.
- Seules les options à règle, dimensions ou `hidden` dépendent de l'arbre ; les autres restent disponibles tant que leur app l'est.

## 4 ter. Zones dans l'arbre de régions (fait, branche `feat/zones-regions`)

- Chaque zone est un **élément** de sa région (`zone.left.frame` dans `page.zone-gauche`, idem droite et bas), posé par
  `ZoneElements` dans le fournisseur de régions. Plus d'hôte ni de racine React propre : `renderWorkbench` et les hôtes
  `page.zone-*` du shell sont supprimés ; règles de visibilité et couches de configuration s'appliquent aux zones.
- Les compartiments sont des **éléments** de la région `<zone>.groupe.compartiments` (`page.zone-gauche.groupe.compartiments`),
  déclarée par le code dans le cadre de la zone (elle s'affiche là tant qu'une couche ne la range pas ailleurs). Écarts et
  poignées entre compartiments sont aussi des éléments du groupe ; les enveloppes d'éléments sont sans boîte
  (`display: contents`) : les hauteurs proportionnelles ne changent pas.
- Cadre de zone, animation, taille et poignées de bord/angle restent ceux de `ToolWindowZone`. Les poignées mesurent la
  région de zone (`closest('[data-region-id]')`).
- À contrôler dans le navigateur avant de fusionner : disposition des zones (hauteur, marges), animation d'ouverture et de
  fermeture, poignées de redimensionnement (bord, angles, entre compartiments), mode édition sur une zone.
## 4 quater. Catalogue des régions (code écrit, non validé ni poussé)

- Onglet **Régions** des Implementer Tools (`esm-implementer-tools-app/src/regions/`) : toutes les régions, groupes (`groupe.*`) et
  éléments de l'arbre, avec leur parent, qui les a placés (déclaration, app, code, couche d'organisation, de dimension ou
  d'utilisateur) et, pour une option de rail, la zone qu'elle ouvre et d'où vient ce choix. Lecture seule, filtre texte, détail
  des contributions par nœud, éléments orphelins, couches actives.
- `catalog.ts` (pur) lit `RegionSystemState` et l'arbre résolu : la dernière contribution qui fixe `parent` est « placé par ».
- Limites : les réglages par écran sont listés (`écran:<nom>`) mais pas évalués ; le brouillon d'édition remplace sa couche ;
  les noms de sources sont ceux que les apps donnent au moteur.

## 5. Reste

- Clic droit sur un groupe : pas encore de test de rendu automatisé (vérifier dans le navigateur, mode édition).

## 6. Pièges

- Ne jamais déduire la zone de la position hors de `resolveOpening` (seul repli de compatibilité).
- Une option du groupe `bas` qui ouvre une zone latérale reste dans le groupe `bas` : son bouton ne bouge pas.
- Le fournisseur de régions du shell doit rester le seul à monter `RailOptionElements` (une seule racine, pas de doublon).
