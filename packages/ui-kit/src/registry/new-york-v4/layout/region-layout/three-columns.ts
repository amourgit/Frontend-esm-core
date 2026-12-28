/** @category RegionLayout */
import type { RegionLayoutScroll, RegionLayoutSettings, RegionStructure } from './region-layout.types';

export type ThreeColumnsZone = 'header' | 'left' | 'main' | 'right' | 'footer';

/** Hauteur visible de la page : la fenêtre moins la barre haute, le pied et la zone basse du shell. */
export const VIEWPORT_HEIGHT =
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

/** En-tête, puis gauche / principale / droite, puis pied. Sous 1024 px les colonnes s'empilent dans cet ordre. */
export const threeColumns: RegionStructure<ThreeColumnsZone> = {
  root: (scroll) => ({
    name: 'Trois colonnes',
    layout: { mode: 'flex', direction: 'column', gap: '1.25rem' },
    size: { width: '100%', ...(scroll === 'columns' && { height: VIEWPORT_HEIGHT, minHeight: '0' }) },
    responsive: { [STACKED]: { size: { height: 'auto' } } },
  }),
  groups: {
    columns: {
      segment: 'colonnes',
      settings: (scroll) => ({
        name: 'Colonnes',
        layout: { mode: 'flex', direction: 'row', align: 'stretch', gap: '1.25rem' },
        size: { minWidth: '0', ...(scroll === 'columns' && { grow: 1, minHeight: '0' }) },
        behavior: { overflow: scroll === 'columns' ? 'hidden' : 'visible' },
        responsive: {
          [STACKED]: {
            layout: { mode: 'flex', direction: 'column', gap: '1.25rem' },
            behavior: { overflow: 'visible' },
          },
        },
      }),
    },
  },
  zones: {
    header: { segment: 'entete', settings: () => ({ name: 'En-tête', layout: COLUMN, size: { shrink: 0 } }) },
    left: { segment: 'gauche', group: 'columns', settings: side('Colonne gauche', 10) },
    main: {
      segment: 'principale',
      group: 'columns',
      settings: (scroll) => ({
        name: 'Colonne principale',
        layout: COLUMN,
        size: { grow: 1, shrink: 1, basis: '0', minWidth: '0' },
        behavior: { overflow: scroll === 'columns' ? 'auto' : 'visible' },
        // Empilée, la colonne reprend sa hauteur naturelle (sinon `basis: 0` l'écraserait).
        responsive: { [STACKED]: { order: 20, size: { grow: 0, basis: 'auto' }, behavior: { overflow: 'visible' } } },
      }),
    },
    right: { segment: 'droite', group: 'columns', settings: side('Colonne droite', 30) },
    footer: { segment: 'pied', settings: () => ({ name: 'Pied', layout: COLUMN, size: { shrink: 0 } }) },
  },
};
