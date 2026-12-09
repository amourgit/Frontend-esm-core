import { useEffect } from 'react';

/**
 * Masque de chrome du shell : permet à une page (ou un composant) de masquer
 * finement les éléments de coque — rails, zones, workspaces, footer, topbar —
 * tout en conservant le reste. Le masquage est appliqué par la feuille CSS
 * globale du shell (`egen.css`) via les attributs `data-egen-hide-*` posés sur
 * `<html>` ; ce module ne connaît rien du shell, seulement le DOM.
 *
 * Sémantique : union des masques actifs. Une partie est masquée tant qu'au
 * moins un masque acquis la demande ; chaque `acquireChromeMask` retourne une
 * fonction de libération (référence comptée).
 *
 * @see docs/shell-core/chrome-mask.md
 */
export interface ChromeMask {
  /** Masque le rail gauche (`#egen-rail-left-container`). */
  railLeft?: boolean;
  /** Masque le rail droit (`#egen-rail-right-container`). */
  railRight?: boolean;
  /** Masque la zone gauche (`#egen-zone-left-container`). */
  zoneLeft?: boolean;
  /** Masque la zone droite (`#egen-zone-right-container`). */
  zoneRight?: boolean;
  /** Masque la zone basse (`#egen-zone-bottom-container`). */
  zoneBottom?: boolean;
  /** Masque la colonne workspaces (`#egen-workspaces-container`). */
  workspaces?: boolean;
  /** Masque le footer (`#egen-footer-app-container`). */
  footer?: boolean;
  /** Masque la topbar (`#egen-top-nav-app-container`). */
  topNav?: boolean;
}

/** Attribut `data-egen-chrome-mask` posé sur `<html>` dès qu'au moins une partie est masquée. */
export const CHROME_MASK_MARKER = 'data-egen-chrome-mask';

const MASK_ATTRIBUTES: ReadonlyArray<readonly [keyof ChromeMask, string]> = [
  ['railLeft', 'data-egen-hide-rail-left'],
  ['railRight', 'data-egen-hide-rail-right'],
  ['zoneLeft', 'data-egen-hide-zone-left'],
  ['zoneRight', 'data-egen-hide-zone-right'],
  ['zoneBottom', 'data-egen-hide-zone-bottom'],
  ['workspaces', 'data-egen-hide-workspaces'],
  ['footer', 'data-egen-hide-footer'],
  ['topNav', 'data-egen-hide-top-nav'],
];

const refCounts = new Map<string, number>();

function root(): HTMLElement | null {
  return typeof document === 'undefined' ? null : document.documentElement;
}

function syncMarker(el: HTMLElement): void {
  if (refCounts.size > 0) {
    el.setAttribute(CHROME_MASK_MARKER, '');
  } else {
    el.removeAttribute(CHROME_MASK_MARKER);
  }
}

/**
 * Acquiert un masque de chrome : pose les attributs `data-egen-hide-*` des
 * parties demandées et retourne la fonction de libération (idempotente).
 * Les masques se cumulent : une partie reste masquée tant qu'un acquéreur
 * actif la demande.
 */
export function acquireChromeMask(mask: ChromeMask): () => void {
  const el = root();
  const acquired: string[] = [];
  for (const [key, attribute] of MASK_ATTRIBUTES) {
    if (!mask[key]) continue;
    const count = (refCounts.get(attribute) ?? 0) + 1;
    refCounts.set(attribute, count);
    if (count === 1) el?.setAttribute(attribute, '');
    acquired.push(attribute);
  }
  if (el) syncMarker(el);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    const el = root();
    for (const attribute of acquired) {
      const count = (refCounts.get(attribute) ?? 1) - 1;
      if (count <= 0) {
        refCounts.delete(attribute);
        el?.removeAttribute(attribute);
      } else {
        refCounts.set(attribute, count);
      }
    }
    if (el) syncMarker(el);
  };
}

/** Retire tous les masques actifs (secours / tests). */
export function releaseAllChromeMasks(): void {
  refCounts.clear();
  const el = root();
  if (!el) return;
  for (const [, attribute] of MASK_ATTRIBUTES) el.removeAttribute(attribute);
  el.removeAttribute(CHROME_MASK_MARKER);
}

/** Signature stable du masque (ordre des clés normalisé) pour les dépendances d'effet. */
function maskSignature(mask: ChromeMask): string {
  return MASK_ATTRIBUTES.map(([key]) => (mask[key] ? '1' : '0')).join('');
}

/**
 * Pose `mask` au montage du composant et le retire à son démontage ; suit les
 * changements de `mask`. `null`/`undefined` = aucun masque.
 *
 * @example
 * useChromeMask({ railLeft: true, railRight: true, workspaces: true });
 */
export function useChromeMask(mask: ChromeMask | null | undefined): void {
  const signature = mask ? maskSignature(mask) : '';
  useEffect(() => {
    if (!mask) return undefined;
    return acquireChromeMask(mask);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
}
