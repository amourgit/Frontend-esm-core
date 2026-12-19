import React from 'react';
import { GlobalPageBackground, type PageBackgroundLevel } from '@egen/ui-kit/components/layout/page-background';

/**
 * Rend le fond que les apps déclarent EN CODE avec `<PageBackground>`, pour un niveau donné. Le niveau est un
 * élément de la région `page.fond` : sa place (`order`), son existence et son masquage se règlent dans la
 * configuration des régions, comme n'importe quel autre élément.
 */
const level = (which: PageBackgroundLevel): React.FC =>
  function PageBackgroundLevel() {
    return <GlobalPageBackground level={which} fallback="none" />;
  };

export const AppLevelBackground = level('app');
export const PageLevelBackground = level('page');
