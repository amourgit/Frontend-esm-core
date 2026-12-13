# @egen/esm-primary-navigation-app

Rend la topbar principale de l'application EGEN : la barre de navigation
persistante affichée en haut de toutes les pages authentifiées.

## Architecture — les apps déposent, la composition organise

La TopBar est une **pile de niveaux**. Chaque niveau contient des **régions imbriquées à l'infini**, et les régions
contiennent des **options** (extensions d'apps). Aucune région n'est figée dans le code.

| Qui | Ce qu'il décide |
|-----|-----------------|
| Développeur d'app | Que l'option existe, et le niveau qu'il **propose**. Seul lui peut la retirer. |
| Déploiement | La composition de base (`topbar.layout`), et si elle est modifiable (`topbar.customizable`). |
| Utilisateur | Tout le reste : régions, disposition, tailles, apparence, ordre, masquage. Jamais de suppression d'option. |

**Un seul slot** : `topbar-slot`.

```json
{ "name": "ma-banniere", "slot": "topbar-slot", "component": "banner",
  "meta": { "global": true, "topbar": { "level": "promo", "rank": 40, "order": 10 } } }
```

| Champ `meta.topbar` | Rôle |
|---------------------|------|
| `level` | Niveau proposé (obligatoire ; minuscules, chiffres, tirets). Créé s'il n'existe pas. |
| `rank` | Position proposée du niveau dans la pile (plus petit = plus haut). |
| `order` | Ordre proposé dans la région par défaut. |
| `persistent` | Reste visible quand la recherche occupe la rangée en mobile. |
| `background` | Décor rendu dans le calque d'arrière-plan du niveau. |

`region`, `before` et `after` sont désormais ignorés.

### Personnaliser (interface)

**Clic droit** sur une option, une région ou un niveau (ou **Alt+Maj+T**) ouvre la boîte à outils, placée sous la barre.
Chaque changement est appliqué immédiatement, enregistré dans le navigateur et répercuté dans les autres onglets.

- Structure : ajouter, encapsuler, dupliquer, retirer une région (son contenu remonte), déplacer vers une autre région
  ou un autre niveau, créer et ordonner des niveaux.
- Disposition : modèles prêts à l'emploi, flex ou grille, sens, répartition, alignement, retour à la ligne, espacement,
  région par défaut.
- Taille : largeur, hauteur, minimum, maximum, base (toutes les unités CSS, `auto`, `fit-content`, `calc()`, `clamp()`),
  grow, shrink, marges. Par défaut un niveau fait 100 % de large et `fit-content` de haut.
- Apparence : fond, texte, bordure, arrondi, ombre, opacité, séparateurs, débordement.
- Visibilité : masquer, masquer par appareil, replier une région en menu « ⋯ », afficher son nom.
- Sélection multiple (cases dans « Calques », ou Maj/Ctrl + clic en mode édition) puis « Regrouper ».
- **Déplacer** : maintenir **Ctrl gauche + Alt gauche**, la barre s'anime, puis glisser un niveau (pour réordonner la
  pile), une région ou une option. Échap ou relâcher annule. Sans clavier (tactile), le mode édition l'active.
- Mode édition (contours, sélection, poignée de redimensionnement), annuler / rétablir, réinitialiser, importer / exporter en JSON.

La première rangée ne peut pas être masquée : c'est l'accès garanti à la boîte à outils.

### Raccourcis clavier

La TopBar **déclare** ses actions (`kit/shortcuts/topbar-actions.ts`) et les publie dans le store global
`egen-shortcuts`. Priorité d'un raccourci : utilisateur (boîte à outils → « Raccourcis clavier ») > configuration
(`topbar.shortcuts`) > proposition de l'app. Une liste vide désactive.

| Action | Déclenchement | Proposition |
|--------|---------------|-------------|
| `topbar.drag` | maintenir | Ctrl gauche + Alt gauche |
| `topbar.toolbox` | frapper | Alt + Maj + T |
| `topbar.edit-mode`, `topbar.undo`, `topbar.redo` | frapper | aucune |

Les identifiants sont un contrat. `useShortcuts` exécute aujourd'hui les actions de la TopBar ; un moteur central
pourra le remplacer en lisant le même registre, sans changer les déclarations.

### Composition (modèle)

Trois collections à plat, sur le principe des Dimensions : `levels`, `regions`, `items`. `parent` vaut l'id d'une région
ou `@<niveau>`. Les couches `topbar.layout` puis utilisateur fusionnent clé par clé. La disposition d'usine est dans
`src/default-composition.json` ; une configuration qui définit `topbar.layout` la remplace. Pour appliquer votre
organisation à tous : « Exporter », puis coller le document dans `topbar.layout`.

Le stockage passe par un port (`CompositionPort`, `kit/composition/system.ts`). Seul le navigateur est branché : la
composition est **par navigateur**, pas encore par compte.

### Niveau éphémère (annonce, bandeau)

Une app qui veut une annonce limitée dans le temps ouvre un **niveau éphémère** (`openTopBarLevel`, voir
`kit/transient-store.ts`) : il se place sous la pile, avec début différé (`startsAt`), fin (`expiresAt` / `ttl`) et
animation. Il ne dépend d'aucun nom de niveau existant.

## Autres points d'extension (hors régions)

| Slot                     | Rendu par                          | Alimenté aujourd'hui par                          |
|--------------------------|-------------------------------------|----------------------------------------------------|
| `app-menu-slot`          | Grille du panneau "Applications" (lue par `esm-launcher-app`) | `esm-offline-tools-app` |
| `notifications-nav-menu-slot` | Zone droite « Notifications » (rail droit, rendu par `esm-notifications-app`) | — (ouvert, libre) |
| `user-panel-slot`        | Panneau utilisateur (haut)          | `esm-user-profile-app` (identité), cette app (langue), `esm-login-app`, `esm-offline-tools-app` |
| `user-panel-bottom-slot` | Panneau utilisateur (bas)           | `esm-login-app`                                    |
| `topbar-nav-start-slot`  | Juste avant la navigation (lu par `esm-navigation-app`) | — (ouvert, libre)                    |
| `top-nav-breadcrumb-slot`| Fil d'Ariane par extensions (lu par `esm-navigation-app`, voir ci-dessous) | `breadcrumb-item` |

### Déclarer le contenu de barre d'outils d'une app

```json
{
  "extensions": [
    {
      "name": "mon-app-toolbar",
      "slot": "topbar-slot",
      "component": "appToolbar",
      "meta": { "topbar": { "level": "navigation", "rank": 20, "order": 0 } }
    }
  ]
}
```

L'extension reçoit l'état de slot (`isActivePanel`, `togglePanel`, `hidePanel`, `level`). Elle doit être un
widget compact (hauteur 32 px, `rounded-lg`, survol `hover:bg-white/10`) ; voir
`esm-home-app/src/topbar/home-app-toolbar.extension.tsx` comme référence.

### Fil d'Ariane par extensions

`top-nav-breadcrumb-slot` : entièrement invisible (hauteur 0) tant qu'aucune
extension n'y est assignée. Utiliser le composant générique `breadcrumb-item`
(fourni par `@egen/esm-navigation-app`, aucun code à écrire) :

```json
{
  "extensions": [
    {
      "name": "ma-page-breadcrumb-racine",
      "slot": "top-nav-breadcrumb-slot",
      "component": "breadcrumbItem",
      "order": 0,
      "config": { "title": "Mon Application", "target": "${egenSpaBase}/mon-app" }
    },
    {
      "name": "ma-page-breadcrumb-actif",
      "slot": "top-nav-breadcrumb-slot",
      "component": "breadcrumbItem",
      "order": 1,
      "config": { "title": "Détail" }
    }
  ]
}
```

`target` omis → item non cliquable (page active). Le séparateur `›` entre
deux items et le style "actif" du dernier sont gérés automatiquement.

## Composants génériques réutilisables (enregistrés sans slot fixe)

Ces composants (fournis par `@egen/esm-navigation-app`) ne sont attachés à aucun slot par cette app — n'importe quelle
autre app les utilise depuis son propre `routes.json` en les pointant vers le
slot de son choix :

- **`link`** (`GenericLink`) — un lien simple, config `{ title, target }`.
- **`breadcrumb-item`** (`BreadcrumbItem`) — voir ci-dessus.

## Configuration de l'app

| Clé                  | Défaut                       | Description                                              |
|-----------------------|------------------------------|------------------------------------------------------------|
| `logo.src/alt/name/link` | —                          | Personnalisation du logo (voir `config-schema.ts`)        |

La recherche n'est plus dans cette app : voir `@egen/esm-search-app` (config `search.path`).

## Règles de la pile

**Pile des niveaux** (règles uniques, `kit/levels.ts`) :
1. Ordre : d'abord les niveaux listés dans `topbar.levels.order` (dans cet ordre), puis les niveaux classés par `rank`
   croissant, puis ceux sans rang par nom. L'ordre choisi par l'utilisateur prime.
2. Un niveau est masqué par la composition, par `topbar.levels.hidden`, ou par `levels.hide` d'une app active. Le premier niveau de la pile
   n'est jamais masqué. `topbar.levels.keep` (ou `levels.keep` d'une app active) force le rendu d'un niveau même vide.
3. Au plus `topbar.levels.max` niveaux (défaut 8) sont rendus.
4. Le contenu d'un niveau non rendu (masqué, ou au-delà du max) s'affiche sur le niveau rendu **précédent** de la pile,
   dans sa **région par défaut**. Rien n'est perdu en silence.

**Personnaliser depuis une app montée** — store global `egen-topbar-layout` (aucune dépendance de code), valable tant que
l'app propriétaire est active. Règles d'options par niveau *déclaré* : `items.<niveau>` avec `hidden`, `only`, `hide`, `hideGlobal`
(`name` d'extension). Règles de niveaux : `keep`, `hide` (noms de niveaux), `background`.

```ts
import { getGlobalStore } from '@egen-civitas/esm-framework';

const store = getGlobalStore('egen-topbar-layout', { claims: {} });
// Page « détail d'un collaborateur » : le niveau `main` réduit à ses propres boutons (retour) + recherche
store.setState((s) => ({
  claims: {
    ...s.claims,
    '@egen/esm-annuaire-app': {
      items: { main: { only: ['brand-logo', 'search'] } },
      levels: { keep: ['promo'], hide: ['navigation'] },
    },
  },
}));
// Au démontage de la page : retirer la clé de l'app dans `claims`.
```

« Implementer tools » n'est plus dans la TopBar : option du rail droit (bas).

**Dimensions : jamais dans la TopBar.** Les sélecteurs viennent de `@egen/esm-dimensions-app` (extension du slot
`topbar-slot`). La navigation ne filtre rien : le framework ne livre que les entrées visibles dans le contexte actif ; elle LIT
le store `egen-dimension-context` pour le fil d'Ariane.

**Navigation : jamais dans la TopBar.** Le menu déroulant, le fil d'Ariane, la lecture des entrées `topbar-nav-slot` et de
le contexte actif viennent de `@egen/esm-navigation-app`. Les apps fournissent leurs propres maillons de fil d'Ariane : voir son
README (store `egen-breadcrumb-context`).

**Panneau latéral : jamais dans la TopBar.** Le bouton et le panneau (`staggered-menu-slot`) viennent de `@egen/esm-side-panel-app`.

**Lanceur d'applications : jamais dans la TopBar.** Le bouton, le panneau, le séparateur et les liens externes (`externalRefLinks`) viennent de `@egen/esm-launcher-app` ; il lit le slot `app-menu-slot`. Il n'existe plus de panneau « Raccourcis » dans la TopBar : l'app `quick-access` passe par le rail droit.

**Recherche : jamais dans la TopBar.** Le champ animé et sa destination (`search.path`) viennent de `@egen/esm-search-app`.

**Identité et session : jamais dans la TopBar.** Le menu utilisateur, le garde d'authentification et la redirection de la
racine viennent de `@egen/esm-user-profile-app`.

**Identité d'entreprise : jamais dans la TopBar.** Le logo (et le nom, le slogan) est injecté par l'app
`@egen/esm-branding-app` comme extension du slot neutre `topbar-slot` (niveau proposé : `main`).

### Hauteur de la TopBar et contenu des apps

Le shell mesure en direct le conteneur de la TopBar (`#egen-top-nav-app-container`, hauteur automatique) et publie
`--egen-navbar-height` (idem `--egen-footer-height` pour le footer). Le nombre de niveaux n'y change rien : la hauteur est
celle de ce qui est réellement rendu. Le contenu des apps doit s'appuyer sur ces variables, jamais sur une
hauteur codée en dur :

```css
height: calc(100dvh - var(--egen-navbar-height, 0px) - var(--egen-footer-height, 0px));
```

`--egen-topbar-levels` indique en plus le nombre de rangées rendues.

### Fond des niveaux

Transparent par défaut. Deux façons de le surcharger, depuis n'importe quelle app :
- **valeur CSS** : `levels.background: { <niveau>: '<valeur de background>' }` dans le layout (store `egen-topbar-layout`) ;
- **composant** : extension du slot `topbar-slot` avec `meta.topbar.background: true` (calque derrière le contenu du niveau, sans capter la souris).

### Niveaux éphémères (bandeaux, défilants, notifications)

Une app ajoute un niveau **sans connaître le nombre de niveaux** : il se place sous le dernier niveau de la pile ; plusieurs s'empilent dans l'ordre d'ouverture. Entrée et sortie animées (hauteur + fondu, la hauteur du
contenu des apps suit car le shell mesure la TopBar en direct ; `prefers-reduced-motion` respecté). N'importe quelle app peut
en ouvrir un (annonces, notifications, alertes) : le contrat est le store global, sans dépendance de code.

```jsonc
// routes.json de l'app : le composant du bandeau (reçoit ses props + levelId + close())
{ "name": "flash-info", "slot": "topbar-transient-slot", "component": "flashInfo" }
```

```ts
import { getGlobalStore } from '@egen-civitas/esm-framework';

const store = getGlobalStore('egen-topbar-transient', { levels: [] });
store.setState((s) => ({
  levels: [
    ...s.levels,
    {
      id: 'flash-1', extension: 'flash-info', props: { text: '…' }, background: '#7f1d1d',
      openedAt: Date.now(),
      startsAt: '2026-11-06T09:00:00+01:00',  // début programmé (facultatif) : invisible jusque-là
      expiresAt: '2026-11-06T17:00:00+01:00', // fin (facultatif) ; `null`/absent = illimitée
      closing: false,
    },
  ],
}));
// Fermer : closing: true sur l'entrée (ou close() depuis le composant) ; la sortie animée suit puis le niveau est retiré.
// Annuler un niveau programmé avant son début : closing: true — il est retiré sans jamais s'afficher.
```

Dans cette app : `openTopBarLevel({ extension, props, startsAt, ttl, expiresAt, background })` / `closeTopBarLevel(id)`
(`kit/transient-store.ts`).

**Fenêtre d'affichage.**
- Sans `startsAt` : affichage immédiat. Avec un `startsAt` futur : le niveau n'est pas rendu (aucune hauteur) et apparaît à
  l'heure dite avec l'animation d'entrée (un seul minuteur, armé sur le prochain début, réévalué au retour d'onglet).
- Fin : `expiresAt` (date/heure précise) et/ou `ttl` (ms, **compté à partir du début d'affichage**, pas de l'ouverture) ;
  si les deux sont donnés, la plus proche gagne. Illimitée par défaut.
- Un niveau dont la fin est déjà passée avant son affichage est retiré sans animation. Une fin ≤ au début programmé, ou une
  date invalide, n'ouvre rien (`openTopBarLevel` retourne `null`) ; une entrée invalide écrite directement dans le store est
  retirée avec un avertissement console.
- Les niveaux ne sont pas persistés : ils vivent le temps de la session (une annonce programmée doit être rouverte à chaque
  chargement par l'app qui la diffuse).

**Dates : ISO 8601 avec heure ET décalage.** `startsAt` / `expiresAt` acceptent un nombre (epoch ms), une `Date`, ou une chaîne
`AAAA-MM-JJTHH:MM[:SS[.mmm]]` suivie de `Z` ou `±HH:MM` (ex. `2026-11-06T09:00:00+01:00` pour Libreville). Une chaîne sans
décalage est ambiguë (heure de quel fuseau ?) et est **refusée par défaut**. Une date seule (sans heure), un séparateur espace
ou une date impossible (30 février, 24:00) sont toujours refusés. Configuration (`topbar.announcements`) :

| Clé | Défaut | Rôle |
| --- | --- | --- |
| `requireOffset` | `true` | `false` : une chaîne sans décalage est acceptée et lue dans `defaultOffset` |
| `defaultOffset` | `+01:00` | décalage appliqué aux chaînes sans décalage (`Z` ou `±HH:MM`), seulement si `requireOffset` est `false` |
