import React from 'react';
import {
  MESH_GRADIENT_DEFAULTS,
  MeshGradient,
  type MeshGradientProps,
} from '@egen/ui-kit/components/layout/mesh-gradient';
import { pickProps, SURFACE_KEYS } from './pick-props';

const KEYS = ['preset', ...Object.keys(MESH_GRADIENT_DEFAULTS), ...SURFACE_KEYS];

/** Fond dégradé animé, aux couleurs du thème. Tous ses réglages se posent dans les `props` de l'élément. */
export default function MeshGradientBackground(props: Record<string, unknown>) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <MeshGradient pointerScope="window" {...pickProps<MeshGradientProps>(props, KEYS)} />
    </div>
  );
}
