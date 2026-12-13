import type { CSSProperties } from 'react';
import type { NodeSettings } from './model';

const SHADOWS = {
  none: 'none',
  sm: '0 1px 3px rgb(0 0 0 / .12)',
  md: '0 4px 12px rgb(0 0 0 / .14)',
  lg: '0 12px 32px rgb(0 0 0 / .2)',
};

/** Traduit les réglages en style React. Seules les clés renseignées sont écrites. */
export function toStyle(s: NodeSettings): CSSProperties {
  const style: Record<string, unknown> = {
    display: s.display,
    flexDirection: s.direction,
    justifyContent: s.justify,
    alignItems: s.align,
    flexWrap: s.wrap,
    gap: s.gap,
    gridTemplateColumns: s.display === 'grid' ? s.columns : undefined,
    width: s.width,
    height: s.height,
    minWidth: s.minWidth,
    minHeight: s.minHeight,
    maxWidth: s.maxWidth,
    maxHeight: s.maxHeight,
    flexGrow: s.grow,
    flexShrink: s.shrink,
    flexBasis: s.basis,
    alignSelf: s.alignSelf,
    padding: s.padding,
    margin: s.margin,
    background: s.background,
    color: s.color,
    border: s.border,
    borderRadius: s.radius,
    boxShadow: s.shadow && SHADOWS[s.shadow],
    opacity: s.opacity,
    overflow: s.overflow,
  };
  Object.keys(style).forEach((k) => (style[k] === undefined || style[k] === '') && delete style[k]);
  return style as CSSProperties;
}
