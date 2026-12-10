import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Bookmark, Share2, Check, ArrowRight, Eye, Heart, Tag, Sparkles } from 'lucide-react';
import { playXboxSound } from '@egen-civitas/ui-kit/internal';
import { AudienceBadge } from '../audience/audience-badge.component';
import { type Audience } from '../audience/audience';
import { cn } from '../utils/cn';

// =============================================================================
//  ARTICLE CARD — Carte d'article multimode, neutre et configurable
//
//  Deux variantes de présentation, choisies explicitement via la prop `variant` :
//    - 'horizontal' : visuel à gauche (vignette fixe), contenu textuel à droite.
//    - 'cover'      : visuel pleine largeur en haut de la carte, contenu en dessous.
//
//  Chaque section affichée (auteur, tags, stats, actions…) peut être activée ou
//  désactivée via `options`. Les gestionnaires (`onOpen`, `onBookmark`,
//  `onShare`) sont optionnels : une action sans handler n'est pas rendue.
// =============================================================================

/** Données minimales d'un article affichable par `ArticleCard`. */
export interface ArticleCardItem {
  id: string;
  image: string;
  title: string;
  /** Texte d'accroche (résumé). `description` est accepté en alias. */
  summary?: string;
  description?: string;
  category?: string;
  author?: string;
  authorRole?: string;
  authorAvatar?: string;
  date?: string;
  readTime?: string;
  tags?: string[];
  viewsCount?: number;
  likesCount?: number;
  featured?: boolean;
  /** Paragraphes du corps de l'article (lecture complète). */
  content?: string[];
  /** À qui l'article est destiné (interne par défaut). */
  audience?: Audience;
}

/** Compatibilité avec l'ancien nom utilisé par le flux News & Publications. */
export type NewsArticle = ArticleCardItem;

export type ArticleCardVariant = 'horizontal' | 'cover';

/** Sections et libellés configurables de la carte. */
export interface ArticleCardOptions {
  /** Badge catégorie + badge audience sur le visuel. @default true */
  showMediaBadges?: boolean;
  /** Badge « À la une » quand `item.featured`. @default true */
  showFeaturedBadge?: boolean;
  /** Bouton favori sur le visuel. @default true */
  showBookmarkButton?: boolean;
  /** Ligne auteur / date / temps de lecture. @default true */
  showMeta?: boolean;
  /** Titre de l'article. @default true */
  showTitle?: boolean;
  /** Résumé / description. @default true */
  showSummary?: boolean;
  /** Nuage de tags. @default true */
  showTags?: boolean;
  /** Compteurs vues / likes. @default true */
  showStats?: boolean;
  /** Bouton « Partager ». @default true */
  showShareButton?: boolean;
  /** Bouton d'ouverture (« Consulter »). @default true */
  showOpenButton?: boolean;
  /** Libellé du bouton d'ouverture. @default 'Consulter' */
  openLabel?: string;
  /** Longueur max du résumé avant troncature. @default 150 */
  summaryMaxLength?: number;
}

const DEFAULT_OPTIONS: Required<ArticleCardOptions> = {
  showMediaBadges: true,
  showFeaturedBadge: true,
  showBookmarkButton: true,
  showMeta: true,
  showTitle: true,
  showSummary: true,
  showTags: true,
  showStats: true,
  showShareButton: true,
  showOpenButton: true,
  openLabel: 'Consulter',
  summaryMaxLength: 150,
};

export interface ArticleCardProps<TItem extends ArticleCardItem = ArticleCardItem> {
  item: TItem;
  /** Mode d'affichage. @default 'horizontal' */
  variant?: ArticleCardVariant;
  /** Sections affichées et libellés. */
  options?: ArticleCardOptions;
  isBookmarked?: boolean;
  /** Vrai quand le lien de cet article vient d'être copié. */
  isCopied?: boolean;
  onOpen?: (item: TItem) => void;
  onBookmark?: (item: TItem, e?: React.MouseEvent) => void;
  onShare?: (item: TItem, e?: React.MouseEvent) => void;
  className?: string;
}

export function ArticleCard<TItem extends ArticleCardItem = ArticleCardItem>({
  item,
  variant = 'horizontal',
  options,
  isBookmarked = false,
  isCopied = false,
  onOpen,
  onBookmark,
  onShare,
  className,
}: ArticleCardProps<TItem>) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const isHorizontal = variant === 'horizontal';
  const summary = item.summary ?? item.description ?? '';
  const formattedSummary =
    summary.length > opts.summaryMaxLength ? summary.slice(0, opts.summaryMaxLength).trim() + '...' : summary;
  const authorInitials = item.author
    ?.split(' ')
    .map((n) => n[0])
    .join('');

  const handleOpen = () => {
    playXboxSound('select');
    onOpen?.(item);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onClick={onOpen ? () => onOpen(item) : undefined}
      className={cn(
        'group w-full transition-all duration-300 cursor-pointer relative',
        isHorizontal ? 'py-4 flex flex-col md:flex-row gap-5 md:gap-6 items-stretch' : 'flex flex-col gap-4',
        className,
      )}
    >
      {/* Visuel : vignette à gauche (horizontal) ou couverture pleine largeur (cover) */}
      <div
        className={cn(
          'relative rounded-2xl overflow-hidden shrink-0 bg-(--overlay) border border-border shadow-lg',
          isHorizontal ? 'w-full md:w-72 lg:w-80 min-h-[180px] md:min-h-0 md:self-stretch' : 'w-full aspect-[16/10]',
        )}
      >
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-background/20 pointer-events-none" />

        {/* Category & Audience Badges */}
        {opts.showMediaBadges && (
          <div className="absolute top-3 left-3 z-10 flex flex-col items-start">
            {item.category && (
              <span className="px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide uppercase bg-success-500/90 text-foreground border border-success-500/25 shadow-md flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-success-500" />
                {item.category}
              </span>
            )}
            <AudienceBadge audience={item.audience} className="mt-1.5" />
          </div>
        )}

        {/* Quick Bookmark Button on Thumbnail */}
        {opts.showBookmarkButton && onBookmark && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onBookmark(item, e);
            }}
            title={isBookmarked ? 'Retirer des favoris' : "Enregistrer l'article"}
            className={`absolute top-3 right-3 z-10 p-2 rounded-xl transition-all duration-200 shadow-lg ${
              isBookmarked
                ? 'bg-success-500 text-foreground scale-100'
                : 'bg-(--overlay) text-foreground hover:text-foreground border border-border opacity-90 group-hover:opacity-100 hover:bg-accent'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        )}

        {/* Featured Indicator */}
        {opts.showFeaturedBadge && item.featured && (
          <div className="absolute bottom-3 left-3 z-10">
            <span className="px-2 py-0.5 rounded bg-warning-500 text-(--warning-foreground,var(--primary-foreground)) text-[10px] font-extrabold uppercase tracking-wider shadow">
              À la une
            </span>
          </div>
        )}
      </div>

      {/* Contenu : à droite du visuel (horizontal) ou en dessous (cover) */}
      <div className={cn('min-w-0 flex flex-col', isHorizontal ? 'flex-1 justify-between space-y-3' : 'gap-3')}>
        <div className="space-y-2">
          {/* Metadata Header line: Author & Date */}
          {opts.showMeta && item.author && (
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-muted-foreground font-medium">
              <div className="flex items-center gap-2 truncate">
                <div className="w-5 h-5 rounded-full bg-success-500/20 text-success-500 border border-success-500/25 flex items-center justify-center font-bold text-[9px] shrink-0">
                  {item.authorAvatar ? (
                    <img
                      src={item.authorAvatar}
                      alt={item.author}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    authorInitials
                  )}
                </div>
                <span className="text-foreground font-semibold group-hover:text-success-500 transition-colors truncate">
                  {item.author}
                </span>
                {item.authorRole && (
                  <>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-muted-foreground text-[11px] hidden sm:inline truncate">
                      {item.authorRole}
                    </span>
                  </>
                )}
              </div>

              {(item.date || item.readTime) && (
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground shrink-0">
                  {item.date && <span>{item.date}</span>}
                  {item.date && item.readTime && <span className="text-muted-foreground">•</span>}
                  {item.readTime && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      {item.readTime}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Title */}
          {opts.showTitle && (
            <h3 className="text-base sm:text-lg md:text-xl font-bold text-foreground tracking-tight leading-snug group-hover:text-success-500 transition-colors">
              {item.title}
            </h3>
          )}

          {/* Summary / Description */}
          {opts.showSummary && formattedSummary && (
            <p className="text-xs sm:text-sm text-foreground leading-relaxed font-light line-clamp-2 sm:line-clamp-3">
              {formattedSummary}
            </p>
          )}

          {/* Tags list */}
          {opts.showTags && item.tags && item.tags.length > 0 && (
            <div className="flex items-center flex-wrap gap-1.5 pt-1">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-muted text-foreground border border-border flex items-center gap-1 shrink-0"
                >
                  <Tag className="w-2.5 h-2.5 text-success-500" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions & Stats Bar */}
        {(opts.showStats || opts.showShareButton || opts.showOpenButton) && (
          <div className="pt-2.5 border-t border-border flex items-center justify-between gap-3 text-xs shrink-0">
            {/* Stats */}
            {opts.showStats ? (
              <div className="flex items-center gap-3.5 text-muted-foreground text-[11px]">
                {item.viewsCount !== undefined && (
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                    {item.viewsCount} vues
                  </span>
                )}
                {item.likesCount !== undefined && (
                  <span className="flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-destructive" />
                    {item.likesCount}
                  </span>
                )}
              </div>
            ) : (
              <span />
            )}

            {/* Buttons */}
            <div className="flex items-center gap-2">
              {opts.showShareButton && onShare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare(item, e);
                  }}
                  className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-muted hover:bg-accent border border-border text-foreground hover:text-foreground transition-colors flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  title="Partager le lien"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success-500" />
                      <span className="text-success-500 text-[11px] hidden sm:inline">Copié</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Partager</span>
                    </>
                  )}
                </button>
              )}

              {opts.showOpenButton && onOpen && (
                <button
                  type="button"
                  onClick={handleOpen}
                  className="px-3 py-1.5 rounded-lg bg-success-500 hover:bg-success-500/90 text-(--success-foreground,var(--primary-foreground)) font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <span>{opts.openLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.article>
  );
}

export default ArticleCard;
