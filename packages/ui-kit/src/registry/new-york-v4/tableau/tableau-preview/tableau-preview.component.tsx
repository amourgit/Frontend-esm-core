import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { gsap } from 'gsap';
import type {
  TableauPreviewColumn,
  TableauPreviewImagePosition,
  TableauPreviewItem,
  TableauPreviewLayout,
  TableauPreviewProps,
} from './tableau-preview.types';

// ============================================================================
//  TableauPreview — liste de données interactive avec prévisualisation image.
//
//  Trois dispositions :
//   · `table` — lignes de tableau ; le survol révèle une image flottante
//     (pointeur fin, animations GSAP, dégradé automatique en `list` au tactile) ;
//   · `list`  — lignes média : champs à gauche, vignette à droite ;
//   · `grid`  — grille responsive de cartes (vignette en tête).
//
//  Aucune donnée en dur : items, colonnes, couleurs, images et interactions
//  viennent entièrement des props.
// ============================================================================

const IMAGE_Z_INDEX = 10;
const BASE_IMAGE_WIDTH_REM = 19.5;
const BASE_IMAGE_HEIGHT_REM = 22.5;
const IMAGE_OFFSET_MULTIPLIER = 20;
const IMAGE_HIDDEN_CLIP_PATH = 'inset(50%)';
const IMAGE_VISIBLE_CLIP_PATH = 'inset(0%)';
const IMAGE_VISIBILITY_HIDDEN = 'hidden';
const IMAGE_VISIBILITY_VISIBLE = 'visible';

const DEFAULT_DURATION = 0.6;
const DEFAULT_SMOOTHNESS = 0.35;
const DEFAULT_LERP = 0.18;
const DEFAULT_BG_COLOR = '#171717';
const DEFAULT_HIGHLIGHT_COLOR = '#ffffff';
const DEFAULT_ACTIVE_TEXT_COLOR = '#000000';
const DEFAULT_INACTIVE_TEXT_COLOR = '#ffffff';

/** Champs réservés de `TableauPreviewItem` — jamais rendus comme colonnes automatiques. */
const RESERVED_FIELDS = new Set(['id', 'image', 'imageAlt']);

const IMAGE_POSITION_STYLES: Record<TableauPreviewImagePosition, { left: string; transform?: string }> = {
  left: { left: '30%' },
  center: { left: '50%', transform: 'translateX(-50%)' },
  right: { left: '75%', transform: 'translateX(-100%)' },
};

function clampNumber(value: number, min: number, max: number, fallback: number) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

function itemKey(item: TableauPreviewItem, index: number) {
  return item.id ?? index;
}

export function TableauPreview({
  items,
  columns,
  layout = 'table',
  emptyContent,
  bgColor = DEFAULT_BG_COLOR,
  highlightColor = DEFAULT_HIGHLIGHT_COLOR,
  activeTextColor = DEFAULT_ACTIVE_TEXT_COLOR,
  inactiveTextColor = DEFAULT_INACTIVE_TEXT_COLOR,
  imageBlendMode = 'difference',
  imagePosition = 'left',
  imageSize = 1,
  className = '',
  style,
  duration = DEFAULT_DURATION,
  smoothness = DEFAULT_SMOOTHNESS,
  lerp = DEFAULT_LERP,
  onItemClick,
}: TableauPreviewProps) {
  const imageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imageContainerRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({});
  const pendingLeaveRef = useRef<Record<number, boolean>>({});
  const tweenGenerationRef = useRef<Record<number, number>>({});
  const activeIndexRef = useRef<number | null>(null);
  const zIndexRef = useRef(IMAGE_Z_INDEX);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const initializedCountRef = useRef(0);
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const reduceMotionRef = useRef(
    typeof window !== 'undefined' && (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false),
  );

  const safeImageSize = clampNumber(imageSize, 0.5, 2, 1);
  const safeDuration = clampNumber(duration, 0.1, 2, DEFAULT_DURATION);
  const safeSmoothness = clampNumber(smoothness, 0.05, 1.5, DEFAULT_SMOOTHNESS);
  const safeLerp = clampNumber(lerp, 0.02, 1, DEFAULT_LERP);

  /** Colonnes résolues : prop `columns` ou déduction depuis les clés du premier item. */
  const resolvedColumns = useMemo<TableauPreviewColumn[]>(() => {
    if (columns && columns.length > 0) return columns;
    const first = items.find((item) => item && typeof item === 'object');
    if (!first) return [];
    return Object.keys(first)
      .filter((key) => !RESERVED_FIELDS.has(key))
      .map((key) => ({ key }));
  }, [columns, items]);

  const hasHeader = resolvedColumns.some((column) => column.header !== undefined && column.header !== null);
  const colWidth = resolvedColumns.length > 0 ? `${100 / resolvedColumns.length}%` : undefined;

  /** `list`/`grid` : sans effet — les vignettes sont toujours visibles. */
  const effectiveLayout: TableauPreviewLayout = layout === 'table' && isCoarsePointer ? 'list' : layout;

  // ── Accessibilité / média ──────────────────────────────────────────────────

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;

    const onChange = (event: MediaQueryListEvent) => {
      reduceMotionRef.current = event.matches;
      if (event.matches && imageContainerRef.current) {
        gsap.killTweensOf(imageContainerRef.current);
        gsap.set(imageContainerRef.current, { x: 0, y: 0 });
        pointerTargetRef.current = { x: 0, y: 0 };
        pointerCurrentRef.current = { x: 0, y: 0 };
      }
    };

    reduceMotionRef.current = mq.matches;
    if (mq.matches && imageContainerRef.current) {
      gsap.set(imageContainerRef.current, { x: 0, y: 0 });
      pointerTargetRef.current = { x: 0, y: 0 };
      pointerCurrentRef.current = { x: 0, y: 0 };
    }
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsCoarsePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // ── Boucle de suivi du pointeur (parallaxe des images, disposition `table`) ──

  useEffect(() => {
    let frameId: number;

    const tick = () => {
      const imageContainer = imageContainerRef.current;

      if (imageContainer && !reduceMotionRef.current) {
        const current = pointerCurrentRef.current;
        const target = pointerTargetRef.current;

        current.x += (target.x - current.x) * safeLerp;
        current.y += (target.y - current.y) * safeLerp;

        gsap.set(imageContainer, { x: current.x, y: current.y });
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [safeLerp]);

  // ── Initialisation des images de prévisualisation ──────────────────────────

  const initializeImage = (index: number) => {
    const imageElement = imageRefs.current[index];
    if (!imageElement) return;

    if (reduceMotionRef.current) {
      // Reduced-motion : opacité seule — clip complet, départ masqué.
      gsap.set(imageElement, {
        clipPath: IMAGE_VISIBLE_CLIP_PATH,
        opacity: 0,
        visibility: IMAGE_VISIBILITY_HIDDEN,
      });
    } else {
      gsap.set(imageElement, {
        clipPath: IMAGE_HIDDEN_CLIP_PATH,
        visibility: IMAGE_VISIBILITY_HIDDEN,
      });
    }
  };

  useEffect(() => {
    imageRefs.current.forEach((_, index) => initializeImage(index));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Items ajoutés après le montage : leurs images doivent partir masquées aussi.
  useEffect(() => {
    const from = Math.min(initializedCountRef.current, items.length);
    initializedCountRef.current = items.length;
    for (let index = from; index < items.length; index += 1) initializeImage(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  // ── Helpers d'animation (disposition `table`) ──────────────────────────────

  const getNextTweenGeneration = (index: number) => {
    tweenGenerationRef.current[index] = (tweenGenerationRef.current[index] || 0) + 1;
    return tweenGenerationRef.current[index];
  };

  const setImageRef = (index: number, element: HTMLDivElement | null) => {
    imageRefs.current[index] = element;
  };

  const setRowTextColor = (index: number, color: string) => {
    const rowElement = rowRefs.current[index];
    if (!rowElement) return;

    gsap.to(rowElement.querySelectorAll('td'), {
      color,
      duration: safeSmoothness,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const moveHighlightToRow = (rowElement: HTMLTableRowElement | null) => {
    const tableElement = tableRef.current;
    const highlightElement = highlightRef.current;
    if (!tableElement || !highlightElement || !rowElement) return;

    const tableBounds = tableElement.getBoundingClientRect();
    const rowBounds = rowElement.getBoundingClientRect();

    gsap.to(highlightElement, {
      y: rowBounds.top - tableBounds.top,
      height: rowBounds.height,
      opacity: 1,
      duration: safeSmoothness,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const animateImageOut = (index: number) => {
    const imageElement = imageRefs.current[index];
    if (!imageElement) return;

    const tweenGeneration = getNextTweenGeneration(index);
    const reduceMotion = reduceMotionRef.current;

    gsap.killTweensOf(imageElement);

    gsap.to(imageElement, {
      ...(reduceMotion ? { opacity: 0 } : { clipPath: IMAGE_HIDDEN_CLIP_PATH, opacity: 0 }),
      duration: reduceMotion ? Math.min(safeSmoothness, 0.35) : safeDuration,
      ease: reduceMotion ? 'power2.out' : 'power3.inOut',
      onComplete: () => {
        if (tweenGenerationRef.current[index] !== tweenGeneration) return;
        gsap.set(imageElement, { visibility: IMAGE_VISIBILITY_HIDDEN });
      },
    });
  };

  const onRowEnter = (rowElement: HTMLTableRowElement, index: number) => {
    const imageElement = imageRefs.current[index];
    if (!imageElement) return;

    const reduceMotion = reduceMotionRef.current;
    const previousIndex = activeIndexRef.current;

    pendingLeaveRef.current[index] = false;
    rowRefs.current[index] = rowElement;

    // Reduced-motion : une seule image à la fois — on sort la précédente d'abord.
    if (reduceMotion && previousIndex !== null && previousIndex !== index) {
      pendingLeaveRef.current[previousIndex] = false;
      animateImageOut(previousIndex);
    }

    zIndexRef.current += 1;

    const tweenGeneration = getNextTweenGeneration(index);

    gsap.killTweensOf(imageElement);

    if (reduceMotion) {
      gsap.set(imageElement, {
        zIndex: zIndexRef.current,
        visibility: IMAGE_VISIBILITY_VISIBLE,
        clipPath: IMAGE_VISIBLE_CLIP_PATH,
        opacity: 0,
      });

      gsap.to(imageElement, {
        opacity: 1,
        duration: Math.min(safeSmoothness, 0.35),
        ease: 'power2.out',
        onComplete: () => {
          if (tweenGenerationRef.current[index] !== tweenGeneration) return;
          if (!pendingLeaveRef.current[index]) return;
          pendingLeaveRef.current[index] = false;
          animateImageOut(index);
        },
      });
    } else {
      gsap.set(imageElement, {
        zIndex: zIndexRef.current,
        visibility: IMAGE_VISIBILITY_VISIBLE,
        clipPath: IMAGE_HIDDEN_CLIP_PATH,
        opacity: 1,
      });

      gsap.to(imageElement, {
        clipPath: IMAGE_VISIBLE_CLIP_PATH,
        opacity: 1,
        duration: safeDuration,
        ease: 'power2.inOut',
        onComplete: () => {
          if (tweenGenerationRef.current[index] !== tweenGeneration) return;
          if (!pendingLeaveRef.current[index]) return;
          pendingLeaveRef.current[index] = false;
          animateImageOut(index);
        },
      });
    }

    if (previousIndex !== null && previousIndex !== index) {
      setRowTextColor(previousIndex, inactiveTextColor);
    }

    activeIndexRef.current = index;

    setRowTextColor(index, activeTextColor);
    moveHighlightToRow(rowElement);
  };

  const onRowLeave = (index: number) => {
    const imageElement = imageRefs.current[index];
    if (!imageElement) return;

    if (gsap.isTweening(imageElement)) {
      pendingLeaveRef.current[index] = true;
      return;
    }

    animateImageOut(index);
  };

  const onTableLeave = () => {
    if (activeIndexRef.current !== null) {
      setRowTextColor(activeIndexRef.current, inactiveTextColor);
      activeIndexRef.current = null;
    }

    if (highlightRef.current) {
      gsap.to(highlightRef.current, {
        opacity: 0,
        duration: safeSmoothness,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }

    pointerTargetRef.current = { x: 0, y: 0 };
  };

  const onMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Reduced-motion : pas de parallaxe curseur sur les images.
    if (reduceMotionRef.current) return;
    if (!imageContainerRef.current) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;

    pointerTargetRef.current = {
      x: x * IMAGE_OFFSET_MULTIPLIER,
      y: y * IMAGE_OFFSET_MULTIPLIER,
    };
  };

  // ── Rendu des cellules ─────────────────────────────────────────────────────

  const renderCell = (column: TableauPreviewColumn, item: TableauPreviewItem, index: number) => {
    const value = item[column.key];
    return column.render ? column.render(value, item, index) : value;
  };

  const alignClass = (align?: TableauPreviewColumn['align']) =>
    align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left';

  const imageAlt = (item: TableauPreviewItem) => (typeof item.imageAlt === 'string' ? item.imageAlt : '');

  const rootClassName = `relative w-full overflow-hidden font-mono text-white ${className}`;
  const rootStyle: React.CSSProperties = { backgroundColor: bgColor, color: inactiveTextColor, ...style };

  // ── Disposition `grid` ─────────────────────────────────────────────────────

  if (effectiveLayout === 'grid') {
    return (
      <div className={`w-full font-mono ${className}`} style={rootStyle}>
        {items.length === 0 ? (
          emptyContent
        ) : (
          <div
            className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-3"
            style={{ backgroundColor: highlightColor, opacity: 0.15 }}
          >
            {items.map((item, index) => (
              <article
                key={itemKey(item, index)}
                onClick={onItemClick ? (event) => onItemClick(item, index, event) : undefined}
                className={`flex flex-col ${onItemClick ? 'cursor-pointer' : ''}`}
                style={{ backgroundColor: bgColor }}
              >
                {typeof item.image === 'string' && item.image !== '' && (
                  <img src={item.image} alt={imageAlt(item)} className="aspect-[4/3] w-full object-cover" />
                )}
                <div className="flex flex-col gap-1 p-4">
                  {resolvedColumns.map((column) => (
                    <div key={column.key} className={alignClass(column.align)}>
                      {column.header !== undefined && column.header !== null && (
                        <span
                          className="mr-1 text-[10px] uppercase tracking-widest"
                          style={{ color: highlightColor, opacity: 0.6 }}
                        >
                          {column.header}
                        </span>
                      )}
                      <span className="text-xs uppercase tracking-widest">{renderCell(column, item, index)}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Disposition `list` ─────────────────────────────────────────────────────

  if (effectiveLayout === 'list') {
    return (
      <div className={`w-full font-mono ${className}`} style={rootStyle}>
        {items.length === 0
          ? emptyContent
          : items.map((item, index) => (
              <div
                key={itemKey(item, index)}
                onClick={onItemClick ? (event) => onItemClick(item, index, event) : undefined}
                className={`flex border-b ${onItemClick ? 'cursor-pointer' : ''}`}
                style={{ borderColor: `${highlightColor}1a` }}
              >
                <div className="flex w-1/2 flex-col justify-center gap-1 p-4">
                  {resolvedColumns.map((column, columnIndex) => (
                    <p
                      key={column.key}
                      className={`${columnIndex === 0 ? 'font-bold' : ''} uppercase tracking-widest max-md:text-sm ${alignClass(column.align)}`}
                    >
                      {column.header !== undefined && column.header !== null && (
                        <span className="mr-1 text-[10px]" style={{ color: highlightColor, opacity: 0.6 }}>
                          {column.header}
                        </span>
                      )}
                      <span className={columnIndex === 0 ? 'text-sm' : 'text-white/60 max-md:text-xs'}>
                        {renderCell(column, item, index)}
                      </span>
                    </p>
                  ))}
                </div>

                {typeof item.image === 'string' && item.image !== '' && (
                  <div className="relative aspect-3/4 h-full w-1/2 max-[1025px]:h-[30vh]">
                    <img
                      src={item.image}
                      alt={imageAlt(item)}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            ))}
      </div>
    );
  }

  // ── Disposition `table` ────────────────────────────────────────────────────

  const imageAnchorStyle = IMAGE_POSITION_STYLES[imagePosition];

  return (
    <div className={rootClassName} style={rootStyle} onMouseMove={onMouseMove}>
      <div
        ref={highlightRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-10"
        style={{ backgroundColor: highlightColor }}
      />

      <div
        ref={imageContainerRef}
        className="pointer-events-none absolute inset-0 z-20"
        style={{ mixBlendMode: imageBlendMode }}
      >
        {items.map((item, index) =>
          typeof item.image === 'string' && item.image !== '' ? (
            <div
              key={itemKey(item, index)}
              ref={(element) => setImageRef(index, element)}
              className="invisible absolute top-1/2 h-90 w-78 -translate-y-1/2"
              style={{
                ...imageAnchorStyle,
                width: `${BASE_IMAGE_WIDTH_REM * safeImageSize}rem`,
                height: `${BASE_IMAGE_HEIGHT_REM * safeImageSize}rem`,
                willChange: 'clip-path, opacity',
                zIndex: IMAGE_Z_INDEX,
              }}
            >
              <img src={item.image} alt={imageAlt(item)} className="absolute inset-0 h-full w-full object-cover" />
            </div>
          ) : null,
        )}
      </div>

      <div className="relative w-full" onMouseLeave={onTableLeave}>
        <table className="relative z-30 w-full table-fixed border-collapse">
          <colgroup>
            {resolvedColumns.map((column) => (
              <col key={column.key} style={{ width: column.width ?? colWidth }} />
            ))}
          </colgroup>

          {hasHeader && (
            <thead>
              <tr>
                {resolvedColumns.map((column) => (
                  <th
                    key={column.key}
                    className={`whitespace-nowrap px-6 py-3 text-xs uppercase tracking-widest ${alignClass(column.align)}`}
                    style={{ color: highlightColor, opacity: 0.6, fontWeight: 400 }}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
          )}

          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={Math.max(resolvedColumns.length, 1)} className="px-6 py-6 text-center">
                  {emptyContent}
                </td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr
                  key={itemKey(item, index)}
                  onMouseEnter={(event) => onRowEnter(event.currentTarget, index)}
                  onMouseLeave={() => onRowLeave(index)}
                  onClick={onItemClick ? (event) => onItemClick(item, index, event) : undefined}
                  className={onItemClick ? 'cursor-pointer' : undefined}
                >
                  {resolvedColumns.map((column) => (
                    <td
                      key={column.key}
                      className={`whitespace-nowrap px-6 py-3 text-xs uppercase tracking-widest ${alignClass(column.align)}`}
                    >
                      {renderCell(column, item, index)}
                    </td>
                  ))}
                </tr>
              ))
            )}

            <tr>
              <td colSpan={Math.max(resolvedColumns.length, 1)} className="p-0" />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
