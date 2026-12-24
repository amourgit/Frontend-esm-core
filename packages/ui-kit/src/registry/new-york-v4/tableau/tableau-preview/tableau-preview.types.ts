/** @category TableauPreview */
import type React from 'react';

/**
 * Ligne du tableau. Les champs affichés sont ceux des `columns` (ou toutes les
 * clés de l'item, `id`/`image`/`imageAlt` exceptés, quand `columns` est absent).
 */
export interface TableauPreviewItem {
  /** Identifiant stable (clé React). Défaut : index dans `items`. */
  id?: string | number;
  /** Visuel de prévisualisation : image flottante au survol (`table`) ou vignette (`list`, `grid`). */
  image?: string;
  /** Texte alternatif de l'image de prévisualisation. */
  imageAlt?: string;
  /** Toute autre clé est une valeur de cellule, indexée par `columns[].key`. */
  [field: string]: React.ReactNode;
}

/** Colonne affichée. `key` désigne le champ de l'item à rendre. */
export interface TableauPreviewColumn {
  /** Clé du champ dans l'item (`item[key]`). */
  key: string;
  /** En-tête de colonne — affiché dans un `thead` quand au moins une colonne en a un. */
  header?: React.ReactNode;
  /** Largeur CSS (ex. `'20%'`, `'12rem'`). Sans valeur : largeur égale entre colonnes. */
  width?: string;
  align?: 'left' | 'center' | 'right';
  /** Rendu personnalisé de la cellule — reçoit la valeur, l'item et l'index. */
  render?: (value: React.ReactNode, item: TableauPreviewItem, index: number) => React.ReactNode;
}

/** Disposition du composant. */
export type TableauPreviewLayout =
  /** Tableau interactif : survol d'une ligne → image de prévisualisation flottante (pointeur fin). Dégradation automatique en `list` sur pointeur tactile. */
  | 'table'
  /** Liste média : chaque ligne associe ses champs à sa vignette, sans interaction au survol. */
  | 'list'
  /** Grille de cartes : vignette en tête puis champs, responsive. */
  | 'grid';

/** Position horizontale de l'image de prévisualisation (disposition `table`). */
export type TableauPreviewImagePosition = 'left' | 'center' | 'right';

export interface TableauPreviewProps {
  /** Lignes affichées — obligatoire : aucune donnée par défaut. */
  items: TableauPreviewItem[];
  /**
   * Colonnes affichées, dans l'ordre. Sans `columns`, elles sont déduites des
   * clés du premier item (hors `id`/`image`/`imageAlt`), en largeurs égales.
   */
  columns?: TableauPreviewColumn[];
  /** Disposition. Défaut : `'table'`. */
  layout?: TableauPreviewLayout;
  /** Contenu affiché quand `items` est vide. Défaut : rien. */
  emptyContent?: React.ReactNode;
  // ── Apparence ──────────────────────────────────────────────────────────────
  /** Couleur de fond de la surface. Défaut : `'#171717'` (composant pensé pour un fond sombre : survol en `difference`). */
  bgColor?: string;
  /** Couleur du filet de survol. Défaut : `'#ffffff'`. */
  highlightColor?: string;
  /** Couleur du texte de la ligne active. Défaut : `'#000000'`. */
  activeTextColor?: string;
  /** Couleur du texte des lignes inactives. Défaut : `'#ffffff'`. */
  inactiveTextColor?: string;
  /** Mode de fusion de l'image de prévisualisation (`mix-blend-mode`). Défaut : `'difference'`. */
  imageBlendMode?: React.CSSProperties['mixBlendMode'];
  /** Position horizontale de l'image de prévisualisation. Défaut : `'left'`. */
  imagePosition?: TableauPreviewImagePosition;
  /** Échelle de l'image de prévisualisation (0.5 – 2). Défaut : `1`. */
  imageSize?: number;
  /** Classes ajoutées au conteneur racine. */
  className?: string;
  style?: React.CSSProperties;
  // ── Animation (disposition `table`) ────────────────────────────────────────
  /** Durée du révélation/cache de l'image (secondes). Défaut : `0.6`. */
  duration?: number;
  /** Lissage des transitions (filet + texte). Défaut : `0.35`. */
  smoothness?: number;
  /** Suivi du pointeur — plus haut = plus réactif. Défaut : `0.18`. */
  lerp?: number;
  // ── Interactions ───────────────────────────────────────────────────────────
  /** Clic sur une ligne (toutes dispositions). */
  onItemClick?: (item: TableauPreviewItem, index: number, event: React.MouseEvent) => void;
}
