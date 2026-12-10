# Masque de chrome — contrôle fin de la coque par page

## Contexte

Le shell (désormais dans le Core : `packages/shell/esm-app-shell`) compose l'écran en une grille CSS fixe : topbar, rails (gauche/droite), zones redimensionnables (gauche/droite/basse), zone de scroll des apps, workspaces et footer. Ce plan de travail est imposé à toutes les apps.

Or certaines pages ont besoin d'un affichage « à l'ancienne » : occuper toute la zone de scroll, ou masquer un seul rail, ou tout masquer sauf la topbar. Aujourd'hui, le seul mécanisme existant est `html[data-public-route="true"]` (utilisé par `esm-login-app` et `esm-not-found-app`) — mais il est **tout ou rien** : il cache topbar, footer, workspaces, rails et zones d'un coup. Il n'existe aucun moyen de masquer une seule partie (ex. le rail droit) en conservant le reste.

## Objectif

Donner à **chaque page** (pas à chaque app entière) un contrôle fin et volontaire sur les éléments de chrome du shell, avec toutes les combinaisons possibles :

- masquer le rail gauche **ou** le rail droit (ou les deux, ou aucun) ;
- masquer la zone gauche **ou** droite **ou** basse ;
- masquer les workspaces ;
- masquer le footer **ou** la topbar ;
- toute combinaison de ces choix, activable au montage de la page et retirée à son démontage.

Le mécanisme ne doit jamais s'imposer : une app qui ne l'utilise pas voit exactement le même shell qu'avant.

## Principes

1. **Déclencheur côté app, effet côté shell.** L'app ne connaît que des attributs `data-*` sur `<html>` ; le shell (via la feuille CSS `egen.css`) applique le masquage. Aucun couplage direct : l'app n'importe rien du shell.
2. **Attributs auto-descriptifs.** Chaque partie masquée pose `data-egen-hide-<partie>` sur `document.documentElement`. La présence du marqueur `data-egen-chrome-mask` indique qu'au moins une partie est masquée.
3. **Grille pilotée par variables CSS.** Le `grid-template-columns/rows` de `body` est redéfini une seule fois sous `html[data-egen-chrome-mask]`, en lisant des variables `--egen-l-*` dont la valeur par défaut retombe sur les variables existantes (`--egen-rail-width`, `--egen-zone-*-width/height`, `--egen-footer-height`). Masquer une partie = `display: none` sur son conteneur + `--egen-l-<partie>: 0px` (ou `0` pour la colonne workspaces, `auto`→`0px` pour la topbar).
4. **Fusion par union, à référence comptée.** Si plusieurs composants posent un masque (page + sous-composant), les masques se cumulent : une partie est masquée dès qu'un masque actif la demande. Chaque acquéreur libère ses attributs au démontage ; le chrome ne réapparaît que lorsque plus aucun masque ne la demande.
5. **Compatibilité avec l'existant.** `data-public-route`, les media queries mobile/print et `data-egen-fill` continuent de fonctionner ; le masque ne fait que s'ajouter.

## Parties masquables

| Clé `ChromeMask` | Attribut posé | Conteneur masqué | Colonne/ligne de grille |
| --- | --- | --- | --- |
| `railLeft` | `data-egen-hide-rail-left` | `#egen-rail-left-container` | colonne 1 (`--egen-l-rail-left`) |
| `zoneLeft` | `data-egen-hide-zone-left` | `#egen-zone-left-container` | colonne 2 (`--egen-l-zone-left`) |
| `zoneBottom` | `data-egen-hide-zone-bottom` | `#egen-zone-bottom-container` | ligne 3 (`--egen-l-zone-bottom`) |
| `zoneRight` | `data-egen-hide-zone-right` | `#egen-zone-right-container` | colonne 4 (`--egen-l-zone-right`) |
| `railRight` | `data-egen-hide-rail-right` | `#egen-rail-right-container` | colonne 5 (`--egen-l-rail-right`) |
| `workspaces` | `data-egen-hide-workspaces` | `#egen-workspaces-container` | colonne 6 (`--egen-l-workspaces`) |
| `footer` | `data-egen-hide-footer` | `#egen-footer-app-container` | ligne 4 (`--egen-l-footer`) |
| `topNav` | `data-egen-hide-top-nav` | `#egen-top-nav-app-container` | ligne 1 (`--egen-l-top-nav`) |

## API (côté app)

Dans `@egen-civitas/ui-kit`, sous `src/hooks/` (exposition par sous-chemin `@egen-civitas/ui-kit/hooks/*`, convention existante) :

```ts
export interface ChromeMask {
  railLeft?: boolean;
  railRight?: boolean;
  zoneLeft?: boolean;
  zoneRight?: boolean;
  zoneBottom?: boolean;
  workspaces?: boolean;
  footer?: boolean;
  topNav?: boolean;
}

// Impératif (hors React) :
export function acquireChromeMask(mask: ChromeMask): () => void; // retourne la fonction de libération
export function releaseAllChromeMasks(): void;                  // test/secours

// React : pose le masque au montage, le retire au démontage, suit les changements.
export function useChromeMask(mask: ChromeMask | null | undefined): void;
```

Usage type dans une page :

```tsx
function FullWidthPage() {
  useChromeMask({ railLeft: true, railRight: true, zoneLeft: true, zoneRight: true, zoneBottom: true, workspaces: true });
  return <div data-egen-fill>…</div>;
}
```

Si une app ne veut masquer que le rail droit : `useChromeMask({ railRight: true })` — tout le reste reste en place.

## Implémentation

1. **`packages/ui-kit/src/registry/new-york-v4/hooks/chrome-mask.ts`** — types `ChromeMask`, registre à référence comptée par attribut, `acquireChromeMask` / `releaseAllChromeMasks`, et le hook `useChromeMask` (effet → acquire, cleanup → release). Aucune dépendance au shell : uniquement `document.documentElement`.
2. **`packages/shell/esm-app-shell/src/chrome-mask.css`** — les règles de masquage (display:none par conteneur, variables `--egen-l-*` à 0, et le `grid-template-*` complet sous `html[data-egen-chrome-mask]`).
3. **`packages/shell/esm-app-shell/rspack.config.js`** — concaténer `chrome-mask.css` à la suite de `styleguideCSS` avant hachage : une seule feuille `egen.<hash>.css`, aucun changement de pipeline.
4. **Tests** — `packages/ui-kit` : acquire/release, union de masques, comptage de références, hook (mount/unmount/update). Shell : vérification que le CSS généré contient les sélecteurs (test outillé ou snapshot du `egen.css`).

## Cas limites

- **Zone déjà repliée** : masquer une zone est sans effet visuel si elle est déjà à 0 px — cohérent.
- **Workbench store** : le store continue de publier `--egen-zone-*` ; le masque prime via `--egen-l-*` (la colonne lit la variable de masque en priorité). Un clic sur un bouton de rail masqué n'a aucun effet visible — assumé : la page a choisi de masquer ce chrome.
- **`data-public-route` simultané** : les deux masquent ; la règle `public-route` et la nôtre visent les mêmes conteneurs. Notre feuille est concaténée APRÈS le CSS styleguide → à spécificité égale, nos `grid-template-*` gagnent ; les `display:none` sont identiques des deux côtés. Comportement cohérent (page nue).
- **Mobile/print** : les media queries masquent déjà tout le chrome ; nos attributs ne changent rien.
- **Mesure footer/topnav** (`layout-sync`) : `display:none` → `ResizeObserver` mesure 0 → `--egen-footer-height`/`--egen-navbar-height` tombent à 0 ; nos variables `--egen-l-*` couvrent le cas où la mesure tarderait.
- **Plusieurs apps montées** : la fusion par union fait que le chrome reste masqué tant qu'une page qui le demande est montée — comportement conservateur et prévisible.

## Hors périmètre

- Pas de persistance du masque (volontaire : c'est un choix de page, pas une préférence utilisateur).
- Pas de masque partiel *dans* une zone (ex. masquer un seul compartiment de zone) — le mécanisme agit au niveau des conteneurs du shell.
- `SectionNavPanel` et les autres éléments déjà migrés ne sont pas concernés.
