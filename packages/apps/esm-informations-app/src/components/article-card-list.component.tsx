import React from 'react';
import { SectionGrid, type SectionGridColumns } from '@egen-civitas/esm-framework';
import {
  ArticleCard,
  type ArticleCardItem,
  type ArticleCardOptions,
  type ArticleCardVariant,
} from './article-card.component';
import { cn } from '../utils/cn';

// =============================================================================
//  ARTICLE CARD LIST — Liste de `ArticleCard`
//
//  Reçoit toutes les données en props (`items`) ainsi que la configuration de
//  présentation (`variant`, `cardOptions`, `columns`) et les gestionnaires
//  partagés, puis boucle sur les items pour rendre une carte par élément.
//  L'état par item (favori, lien copié) est fourni via des accesseurs pour
//  rester agnostique de la source de données.
//
//  Sans `columns` : liste verticale simple (fil d'actualités).
//  Avec `columns` : grille responsive `SectionGrid` (sections d'accueil).
// =============================================================================

export type ArticleCardListGap = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ArticleCardListProps<TItem extends ArticleCardItem = ArticleCardItem> {
  /** Données affichées, une carte par item. */
  items: TItem[];
  /** Mode d'affichage passé à chaque carte. @default 'horizontal' */
  variant?: ArticleCardVariant;
  /** Configuration des sections de chaque carte. */
  cardOptions?: ArticleCardOptions;
  /** Colonnes de la grille. Absent : liste verticale simple. */
  columns?: number | SectionGridColumns;
  /** Largeur minimale d'une carte (grille adaptative réelle). */
  minItemWidth?: string;
  /** Espacement de la grille. @default 'md' */
  gap?: ArticleCardListGap;
  /** Indique si un item est en favori. */
  isBookmarked?: (item: TItem) => boolean;
  /** Indique si le lien d'un item vient d'être copié. */
  isCopied?: (item: TItem) => boolean;
  onOpen?: (item: TItem) => void;
  onBookmark?: (item: TItem, e?: React.MouseEvent) => void;
  onShare?: (item: TItem, e?: React.MouseEvent) => void;
  /** Clé React par item. @default item.id */
  getItemKey?: (item: TItem, index: number) => React.Key;
  /** Contenu affiché quand `items` est vide. */
  emptyState?: React.ReactNode;
  className?: string;
  itemClassName?: string;
}

export function ArticleCardList<TItem extends ArticleCardItem = ArticleCardItem>({
  items,
  variant = 'horizontal',
  cardOptions,
  columns,
  minItemWidth,
  gap = 'md',
  isBookmarked,
  isCopied,
  onOpen,
  onBookmark,
  onShare,
  getItemKey,
  emptyState,
  className,
  itemClassName,
}: ArticleCardListProps<TItem>) {
  if (items.length === 0) {
    return <>{emptyState ?? null}</>;
  }

  const cards = items.map((item, index) => (
    <ArticleCard
      key={getItemKey ? getItemKey(item, index) : item.id}
      item={item}
      variant={variant}
      options={cardOptions}
      isBookmarked={isBookmarked?.(item) ?? false}
      isCopied={isCopied?.(item) ?? false}
      onOpen={onOpen}
      onBookmark={onBookmark}
      onShare={onShare}
      className={itemClassName}
    />
  ));

  if (columns !== undefined || minItemWidth !== undefined) {
    return (
      <SectionGrid columns={columns} minItemWidth={minItemWidth} gap={gap} className={className}>
        {cards}
      </SectionGrid>
    );
  }

  return <div className={cn('w-full flex flex-col space-y-5 sm:space-y-6', className)}>{cards}</div>;
}

export default ArticleCardList;
