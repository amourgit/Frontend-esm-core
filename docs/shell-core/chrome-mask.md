# Masque de chrome — contrôle fin de la coque par page

## Contexte

Le shell (désormais dans le Core : `packages/shell/esm-app-shell`) compose l'écran via l'arbre de régions : la région `page` (rendu `fixed`, conteneur flex) distribue `page.haut` (topbar), `page.corps` (rails, zones redimensionnables, `page.principal` — zone de scroll des apps — et `page.espace-travail` workspaces), `page.zone-bas`, `page.bas` et `page.pied` (footer). Ce plan de travail est imposé à toutes les apps.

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
3. **`display: none` sur la région.** Chaque attribut masque la `<div data-region-id="page.*">` correspondante. `page` et `page.corps` étant des conteneurs flex, l'espace est redistribué automatiquement — aucune variable de grille à redéfinir.
4. **Fusion par union, à référence comptée.** Si plusieurs composants posent un masque (page + sous-composant), les masques se cumulent : une partie est masquée dès qu'un masque actif la demande. Chaque acquéreur libère ses attributs au démontage ; le chrome ne réapparaît que lorsque plus aucun masque ne la demande.
5. **Compatibilité avec l'existant.** l'ancien `data-public-route` (supprimé : le login passe par une règle de route de l'ossature, la 404 par une couche de régions), les media queries mobile/print et `data-egen-fill` continuent de fonctionner ; le masque ne fait que s'ajouter.

## Parties masquables

| Clé `ChromeMask` | Attribut posé | Région masquée |
| --- | --- | --- |
| `railLeft` | `data-egen-hide-rail-left` | `page.rail-gauche` |
| `zoneLeft` | `data-egen-hide-zone-left` | `page.zone-gauche` |
| `zoneBottom` | `data-egen-hide-zone-bottom` | `page.zone-bas` |
| `zoneRight` | `data-egen-hide-zone-right` | `page.zone-droite` |
| `railRight` | `data-egen-hide-rail-right` | `page.rail-droite` |
| `workspaces` | `data-egen-hide-workspaces` | `page.espace-travail` |
| `footer` | `data-egen-hide-footer` | `page.pied` |
| `topNav` | `data-egen-hide-top-nav` | `page.haut` |

## API (côté app)

Dans `@egen/ui-kit`, sous `src/hooks/` (exposition par sous-chemin `@egen/ui-kit/hooks/*`, convention existante) :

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
2. **`packages/shell/esm-app-shell/src/chrome-mask.css`** — les règles de masquage (`display: none` par `data-region-id`).
3. **`packages/shell/esm-app-shell/rspack.config.js`** — concaténer `chrome-mask.css` à la suite de `styleguideCSS` avant hachage : une seule feuille `egen.<hash>.css`, aucun changement de pipeline.
4. **Tests** — `packages/ui-kit` : acquire/release, union de masques, comptage de références, hook (mount/unmount/update).

## Cas limites

- **Zone déjà repliée** : masquer une zone est sans effet visuel si elle est déjà à 0 px — cohérent.
- **Workbench store** : le store continue de publier `--egen-zone-*` ; une région masquée ne s'affiche pas, peu importe la largeur publiée. Un clic sur un bouton de rail masqué n'a aucun effet visible — assumé : la page a choisi de masquer ce chrome.
- **Page nue par une couche de régions (404) ou une règle de route (login) simultanée** : les deux masquent les mêmes régions du chrome, `display:none` des deux côtés. Comportement cohérent (page nue).
- **Mobile/print** : les media queries masquent déjà tout le chrome ; nos attributs ne changent rien.
- **Mesure footer/topnav** (`layout-sync`) : `display:none` → `ResizeObserver` mesure 0 → `--egen-footer-height`/`--egen-navbar-height` tombent à 0.
- **Plusieurs apps montées** : la fusion par union fait que le chrome reste masqué tant qu'une page qui le demande est montée — comportement conservateur et prévisible.

## Hors périmètre

- Pas de persistance du masque (volontaire : c'est un choix de page, pas une préférence utilisateur).
- Pas de masque partiel *dans* une zone (ex. masquer un seul compartiment de zone) — le mécanisme agit au niveau des régions du shell.
- `SectionNavPanel` et les autres éléments déjà migrés ne sont pas concernés.
