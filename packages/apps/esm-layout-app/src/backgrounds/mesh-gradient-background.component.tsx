import React from 'react';
import { MeshGradient, type MeshGradientProps } from '@egen/ui-kit/components/layout/mesh-gradient';

/** Réglages reçus des `props` de l'élément (routes.json, organisation ou utilisateur). Le reste de l'état
 *  d'extension (props single-spa) n'est volontairement pas transmis au DOM. */
type Settings = Pick<MeshGradientProps, 'preset' | 'pattern' | 'presence' | 'colors' | 'speed'>;

export default function MeshGradientBackground({ preset, pattern, presence, colors, speed }: Settings) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <MeshGradient
        pointerScope="window"
        {...(preset !== undefined && { preset })}
        {...(pattern !== undefined && { pattern })}
        {...(presence !== undefined && { presence })}
        {...(colors !== undefined && { colors })}
        {...(speed !== undefined && { speed })}
      />
    </div>
  );
}
