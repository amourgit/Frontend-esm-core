/** @category RegionLayout */
import React from 'react';
import { RegionLayout } from './region-layout.component';
import type { RegionLayoutProps } from './region-layout.types';
import { threeColumns, type ThreeColumnsZone } from './three-columns';

export interface ThreeColumnsLayoutProps extends Omit<RegionLayoutProps<ThreeColumnsZone>, 'content'> {
  header?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  /** Colonne principale. */
  children?: React.ReactNode;
}

/**
 * Page à trois colonnes, avec en-tête et pied. Chaque zone est facultative.
 *
 * @example
 * ```tsx
 * <ThreeColumnsLayout id="rh.presence" header={<Titre />} left={<Filtres />} right={<Statistiques />}>
 *   <Chronologie />
 * </ThreeColumnsLayout>
 * ```
 */
export function ThreeColumnsLayout({ header, left, right, footer, children, ...props }: ThreeColumnsLayoutProps) {
  return <RegionLayout structure={threeColumns} content={{ header, left, main: children, right, footer }} {...props} />;
}
