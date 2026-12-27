/** @category RegionLayout */
import type { RegionLayoutScroll, RegionLayoutSettings, RegionStructure } from './region-layout.types';

export type ThreeColumnsZone = 'left' | 'main' | 'right';

/** Hauteur visible de la page : la fenêtre moins la barre haute, le pied et la zone basse du shell. */
const VIEWPORT_HEIGHT =
  'calc(100vh - var(--egen-navbar-height, 0px) - var(--egen-footer-height, 0px) - var(--egen-zone-bottom-height, 0px))';
const COLUMN = { mode: 'flex', direction: 'column', gap: '1rem' } as const;
const STACKED = '0-1023';

function side(name: string, mobileOrder: number) {
  return (scroll: RegionLayoutScroll): RegionLayoutSettings => ({
    name,
    layout: COLUMN,
    size: { width: 'clamp(15rem, 20vw, 18rem)', shrink: 0, ...(scroll === 'page' && { maxHeight: VIEWPORT_HEIGHT }) },
    position: { alignSelf: scroll === 'page' ? 'flex-start' : 'stretch' },
    behavior: { overflow: 'auto', sticky: scroll === 'page' ? 'top' : 'none' },
    responsive: {
      [STACKED]: {
        order: mobileOrder,
        size: { width: '100%', maxHeight: 'none' },
        position: { alignSelf: 'stretch' },
        behavior: { overflow: 'visible', sticky: 'none' },
      },
    },
  });
}

/** Gauche, principale, droite. Sous 1024 px tout s'empile : gauche, principale puis droite. */
export const threeColumns: RegionStructure<ThreeColumnsZone> = {
  root: (scroll) => ({
    name: 'Trois colonnes',
    layout: { mode: 'flex', direction: 'row', align: 'stretch', gap: '1.25rem' },
    size: { width: '100%', ...(scroll === 'columns' && { height: VIEWPORT_HEIGHT, minHeight: '0' }) },
    behavior: { overflow: scroll === 'columns' ? 'hidden' : 'visible' },
    responsive: {
      [STACKED]: {
        layout: { mode: 'flex', direction: 'column', gap: '1.25rem' },
        size: { height: 'auto' },
        behavior: { overflow: 'visible' },
      },
    },
  }),
  zones: {
    left: { segment: 'gauche', settings: side('Colonne gauche', 10) },
    main: {
      segment: 'principale',
      settings: (scroll) => ({
        name: 'Colonne principale',
        layout: COLUMN,
        size: { grow: 1, shrink: 1, basis: '0', minWidth: '0' },
        behavior: { overflow: scroll === 'columns' ? 'auto' : 'visible' },
        // Empilée, la colonne reprend sa hauteur naturelle (sinon `basis: 0` l'écraserait).
        responsive: { [STACKED]: { order: 20, size: { grow: 0, basis: 'auto' }, behavior: { overflow: 'visible' } } },
      }),
    },
    right: { segment: 'droite', settings: side('Colonne droite', 30) },
  },
};
