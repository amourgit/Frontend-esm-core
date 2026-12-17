import React from 'react';
import { GlassTiles, type GlassTilesProps } from '@egen/ui-kit/components/layout/glass-tiles';

/** Réglages reçus des `props` de l'élément (routes.json, organisation ou utilisateur). Le reste de l'état
 *  d'extension (props single-spa) n'est volontairement pas transmis au DOM. */
type Settings = Pick<GlassTilesProps, 'preset' | 'layout' | 'presence' | 'palette' | 'speed'>;

export default function GlassTilesBackground({ preset, layout, presence, palette, speed }: Settings) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <GlassTiles
        pointerScope="window"
        {...(preset !== undefined && { preset })}
        {...(layout !== undefined && { layout })}
        {...(presence !== undefined && { presence })}
        {...(palette !== undefined && { palette })}
        {...(speed !== undefined && { speed })}
      />
    </div>
  );
}
