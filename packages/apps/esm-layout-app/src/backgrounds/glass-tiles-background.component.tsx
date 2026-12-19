import React from 'react';
import { GLASS_TILES_DEFAULTS, GlassTiles, type GlassTilesProps } from '@egen/ui-kit/components/layout/glass-tiles';
import { pickProps, SURFACE_KEYS } from './pick-props';

const KEYS = ['preset', 'shape', 'presence', ...Object.keys(GLASS_TILES_DEFAULTS), ...SURFACE_KEYS];

/** Fond de tuiles de verre, aux couleurs du thème. Tous ses réglages se posent dans les `props` de l'élément. */
export default function GlassTilesBackground(props: Record<string, unknown>) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <GlassTiles pointerScope="window" {...pickProps<GlassTilesProps>(props, KEYS)} />
    </div>
  );
}
