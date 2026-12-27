/** @category RegionLayout */
import React from 'react';
import { RegionLayout } from './region-layout.component';
import type { RegionLayoutProps } from './region-layout.types';
import { threeColumns, type ThreeColumnsZone } from './three-columns';

export interface ThreeColumnsLayoutProps extends Omit<RegionLayoutProps<ThreeColumnsZone>, 'content'> {
  left?: React.ReactNode;
  right?: React.ReactNode;
  /** Colonne principale. */
  children?: React.ReactNode;
}

/**
 * Page à trois colonnes. Chaque côté est facultatif.
 *
 * @example
 * ```tsx
 * <ThreeColumnsLayout id="rh.presence" left={<Filtres />} right={<Statistiques />}>
 *   <Chronologie />
 * </ThreeColumnsLayout>
 * ```
 */
export function ThreeColumnsLayout({ left, right, children, ...props }: ThreeColumnsLayoutProps) {
  return <RegionLayout structure={threeColumns} content={{ left, main: children, right }} {...props} />;
}
