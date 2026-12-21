# Montage d'une app : zones et rails

Une app ne monte du contenu que dans les emplacements du shell. L'ancienne sidebar n'existe plus (supprimée du framework, interdite dans les apps par `tools/check-nav-routes.mjs`) : une app ne crée ni sidebar ni navbar propre et ne réserve pas de marge latérale.

| Emplacement **proposé** | Comment l'app y monte du contenu |
| --- | --- |
| Zone principale | `pages[]` de `routes.json` (composant `root`, route `mon-app`) |
| Rail gauche → zone gauche | extension sur `shell-rail-left-slot` (`meta` = `ToolWindowMeta`) ; `meta.global: true` = visible quelle que soit l'app active |
| Rail gauche (groupe bas) → zone basse | extension sur `shell-rail-bottom-slot` |
| Rail droit → zone droite | extension sur `shell-rail-right-slot` |
| Rail droit (groupe bas) → zone basse | `shell-rail-bottom-slot` + `meta.rail: "right"` |

## Quelle zone s'ouvre : `meta.opening`

Le rail qui porte une option et la zone qu'elle ouvre sont indépendants. Sans configuration, la zone suit la position
(tableau ci-dessus). Pour ouvrir une autre zone, quel que soit le rail :
`"meta": { "title": "Annuaire", "opening": { "zone": "right", "mode": "separate" } }`. L'utilisateur le change par clic
droit sur l'option, ou sur son groupe (« S'ouvre dans »). Voir `docs/SUIVI-OUVERTURE-ZONES.md`.

## Groupes du rail : régions `groupe.*`

Les rails sont des régions (`page.rail-gauche`, `page.rail-droite`) et leurs groupes aussi : une région dont l'id contient
`groupe.<nom>`. `haut` et `bas` existent par défaut. `meta.group` range l'option dans un groupe nommé
(`"group": "outils"` → `page.rail-gauche.groupe.outils`, créé s'il n'existe pas). Une app peut déclarer ses propres groupes
dans la clé `regions` de son `routes.json`. Placement et déplacement : moteur de régions (mode édition). Voir
`docs/SUIVI-OUVERTURE-ZONES.md`.

## Zones : régions `page.zone-*`

Une zone est un élément de sa région (`page.zone-gauche`, `page.zone-droite`, `page.zone-bas`) et ses compartiments sont les
éléments de la région `…groupe.compartiments`. Pour l'organisation : règles de visibilité, dimensions et couches de configuration
s'appliquent à ces régions comme au reste de l'ossature. Une app n'a rien à déclarer : elle propose ses fenêtres d'outils (slots, `meta`).

## Visibilité : `meta.visibility`

Une option se montre ou se cache avec la syntaxe des régions : `"visibility": { "rule": { "route": ["/rh/*"] }, "dimensions": ["site"] }`
(`hidden`, `requiresActiveApp` aussi). Le moteur applique la règle à l'élément du rail ; une option non visible n'ouvre plus sa zone.
L'organisation peut la remplacer par ses couches de configuration. Voir `docs/SUIVI-OUVERTURE-ZONES.md` (section 4 bis).

## L'app propose, l'utilisateur dispose

La déclaration d'une option (slot + `meta.rail` + `meta.group` + `meta.order`) est une **proposition** : l'option est un élément de l'arbre de régions, rangé par défaut dans la région de son groupe. À chaud, l'utilisateur la déplace par le **glisser-déposer du moteur de régions** (mode édition), vers un autre groupe ou un autre rail ; l'app n'a rien à faire.

- Sans `meta.opening` ni choix de l'utilisateur, la zone ouverte découle de la **position courante** : groupe haut → zone du même côté, groupe bas → zone basse. Une option ouverte qui change de zone s'y rouvre, selon son mode d'ouverture.
- **Mode d'ouverture** (zones latérales) : dans le compartiment **par défaut** de la zone (une option à la fois) ou dans un compartiment **séparé** (empilé, ouvert indépendamment). `meta.compartment` (`'default'` ou objet de hauteurs) le *propose* ; le menu contextuel (« Ouverture ») le règle pour chaque option, quel que soit son emplacement, et le choix est mémorisé. Séparé sans hauteurs déclarées : hauteurs par défaut. Sans effet dans la zone basse ; le choix est conservé si l'option y passe puis revient sur un côté.
- Le contenu reste rendu par le slot déclaré : l'app n'a rien à modifier. `openToolWindow(ancre, id)` ouvre la zone réelle de l'option ; l'ancre passée n'est qu'un repli.
- Dans une zone latérale, les options en compartiment séparé s'empilent à côté du compartiment par défaut, chacune ouverte indépendamment. Le clic droit sur une option ouvre son menu (zone ouverte, mode d'ouverture, retour aux réglages de l'app), en mode édition.
- Le menu contextuel s'ouvre à la hauteur de l'option, décalé du rail, du côté opposé à celui-ci.
- La visibilité suit la déclaration (rail droit = global ; sinon app active ou `meta.global`), quel que soit l'emplacement choisi.
- Le menu est composé de sections (`rail-menu.ts`, `registerRailMenuSection` pour en ajouter). Seules les surcharges d'ouverture sont mémorisées (`localStorage`, `egen-workbench-rail-layout` pour les modes, `egen-workbench-zone-opening` pour les zones, versionnés) : une nouvelle option apparaît sans réglage.
- Code : `rail-regions.ts` (index de l'arbre), `rail-options.component.tsx` (options = éléments de régions, menus), `rail-layout.ts` (modes d'ouverture), `rail-menu.ts` (sections du menu), `use-tool-windows.ts` (résolution), `zone-opening.ts` (zones ouvertes), `workbench.store.ts` (actions).

Règles :

- Chaque app ajoute ses options à côté de celles des autres : aucune extension d'une autre app n'est retirée ni remplacée.
- Les sous-options d'une option se chargent dans la zone qui correspond à sa position **courante** (rail gauche haut → zone gauche, rail droit haut → zone droite, groupe bas → zone basse).
- Rail gauche : déclarer les sous-options sur `topbar-nav-slot` (`NavEntryMeta`, `section` = identifiant de l'app) et afficher `<SectionNavPanel section="mon-app" />` comme composant de l'option. Un clic navigue vers la route et met à jour la zone principale.
- Les composants d'entrée de navigation ne rendent rien (`getSyncLifecycle(() => null, …)`) : seule leur `meta` est lue.
- `node tools/check-nav-routes.mjs` valide les routes et les `meta` des rails.

Exemples : `esm-annuaire-app` (option globale), `esm-offline-tools-app` (option liée à l'app), `esm-quick-access-app` (rail droit).
