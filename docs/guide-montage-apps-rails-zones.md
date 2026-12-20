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

## Groupes du rail : `meta.group`

Un rail n'a plus que deux groupes imposés : `meta.group` range l'option dans un groupe nommé (`"group": "outils"`), créé dès
qu'une option s'y range. `registerRailGroup({ rail, id, label, anchor, order })` le nomme et choisit sa place dans le rail.
Voir `docs/SUIVI-OUVERTURE-ZONES.md` (section 4).

## L'app propose, l'utilisateur dispose

La déclaration d'une option (slot + `meta.rail` + `meta.order`) n'est plus un emplacement absolu : c'est une **proposition**. À chaud, l'utilisateur déplace l'option par **glisser-déposer** (dans le même rail, haut ↔ bas, ou vers l'autre rail) ou par le **menu contextuel** du bouton (clic droit / Maj+F10 : « Déplacer vers », « Ouverture » (zone par défaut / compartiment séparé), « Position d'origine » (emplacement, rang et mode proposés par l'app), « Tout réinitialiser ». Le menu utilise le panneau « glass » du menu du profil (`StaggeredDropdown` + `Card variant="glass"`)).

- Sans `meta.opening` ni choix de l'utilisateur, la zone ouverte découle de la **position courante** : groupe haut → zone du même côté, groupe bas → zone basse. Une option ouverte qui change de zone s'y rouvre, selon son mode d'ouverture.
- **Mode d'ouverture** (zones latérales) : dans le compartiment **par défaut** de la zone (une option à la fois) ou dans un compartiment **séparé** (empilé, ouvert indépendamment). `meta.compartment` (`'default'` ou objet de hauteurs) le *propose* ; le menu contextuel (« Ouverture ») le règle pour chaque option, quel que soit son emplacement, et le choix est mémorisé. Séparé sans hauteurs déclarées : hauteurs par défaut. Sans effet dans la zone basse ; le choix est conservé si l'option y passe puis revient sur un côté.
- Le contenu reste rendu par le slot déclaré : l'app n'a rien à modifier. `openToolWindow(ancre, id)` ouvre la zone réelle de l'option ; l'ancre passée n'est qu'un repli.
- Dans chaque groupe, les options en zone par défaut sont rangées d'abord, celles en compartiment séparé juste dessous, séparées par une fine ligne qui se trace à l'apparition ; les boutons glissent vers leur nouvelle place en temps réel quand le mode change (pas pendant un glisser-déposer ; désactivé si `prefers-reduced-motion`).
- Le menu contextuel s'ouvre à la hauteur de l'option, décalé du rail, du côté opposé à celui-ci.
- La visibilité suit la déclaration (rail droit = global ; sinon app active ou `meta.global`), quel que soit l'emplacement choisi.
- Le menu est composé de sections (`rail-menu.ts`, `registerRailMenuSection` pour en ajouter). Seules les surcharges (emplacements, modes d'ouverture, ordres) sont mémorisées (`localStorage`, clé `egen-workbench-rail-layout`, versionnée) : une nouvelle app arrive à l'emplacement qu'elle propose, et la place des options d'apps non montées est conservée.
- Code : `rail-layout.ts` (modèle pur + store), `rail-menu.ts` (sections du menu), `use-tool-windows.ts` (résolution), `tool-window-rail.component.tsx` (`@dnd-kit`, un seul contexte pour les deux rails via portails), `workbench.store.ts` (`moveToolWindow`, `setToolWindowOpenMode`, `restoreToolWindowPlacement`).

Règles :

- Chaque app ajoute ses options à côté de celles des autres : aucune extension d'une autre app n'est retirée ni remplacée.
- Les sous-options d'une option se chargent dans la zone qui correspond à sa position **courante** (rail gauche haut → zone gauche, rail droit haut → zone droite, groupe bas → zone basse).
- Rail gauche : déclarer les sous-options sur `topbar-nav-slot` (`NavEntryMeta`, `section` = identifiant de l'app) et afficher `<SectionNavPanel section="mon-app" />` comme composant de l'option. Un clic navigue vers la route et met à jour la zone principale.
- Les composants d'entrée de navigation ne rendent rien (`getSyncLifecycle(() => null, …)`) : seule leur `meta` est lue.
- `node tools/check-nav-routes.mjs` valide les routes et les `meta` des rails.

Exemples : `esm-annuaire-app` (option globale), `esm-offline-tools-app` (option liée à l'app), `esm-quick-access-app` (rail droit).
