import type React from 'react';
import {
  MeshGradient,
  MESH_GRADIENT_PATTERNS,
  MESH_GRADIENT_PRESETS,
} from '@egen/ui-kit/components/layout/mesh-gradient';
import type { UiKitComponentEntry } from '../../../kit/types';

const className = 'h-72 w-full rounded-xl';

const entry: UiKitComponentEntry = {
  name: 'mesh-gradient',
  description:
    'Dégradé animé (WebGL sans dépendance) : motifs, formes, mouvements, réactions au pointeur et effets combinables.',
  component: MeshGradient as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { className, preset: 'theme', pointer: 'swirl' },
  variants: [
    ...Object.keys(MESH_GRADIENT_PRESETS).map((preset) => ({ name: preset, props: { className, preset } })),
    ...Object.keys(MESH_GRADIENT_PATTERNS).map((pattern) => ({
      name: `Motif ${pattern}`,
      props: { className, pattern },
    })),
  ],
  usage: `import { MeshGradient } from '@egen/ui-kit/components/layout/mesh-gradient';

<MeshGradient className="h-96" preset="orbs" pointer="swirl" grain={0.04}>
  {children}
</MeshGradient>

// Fond de page : suit le pointeur sur toute la fenêtre
<MeshGradient className="fixed inset-0 -z-10" colors={['var(--primary)', 'var(--background)']}
  pattern="mesh" pointer="attract" pointerScope="window" />`,
  propsDoc: [
    {
      name: 'preset',
      type: 'theme | silk | orbs | aurora | ink | charts | lava | reeded | topography | retro',
      description: 'Point de départ ; toute prop explicite l’emporte',
    },
    {
      name: 'pattern',
      type: 'warp | mesh | liquid | aurora | conic | rings | bands | cells | { glsl }',
      description: 'Motif principal',
      defaultValue: 'warp',
    },
    {
      name: 'shape',
      type: 'edge | wave | circle | stripes | checks | { glsl }',
      description: 'Forme de base du motif warp',
      defaultValue: 'edge',
    },
    { name: 'animation', type: 'flow | spin | breathe | pan | sway | { glsl }', defaultValue: 'flow' },
    { name: 'pointer', type: 'none | attract | repel | swirl | glow | ripple | { glsl }', defaultValue: 'none' },
    { name: 'colors', type: 'string[] (2 à 8)', description: 'Couleurs CSS, var(--x) comprises' },
    { name: 'base', type: 'string', description: 'Fond dominant', defaultValue: 'var(--background)' },
    {
      name: 'presence',
      type: 'number | { light, dark }',
      description: 'Dosage des teintes sur le fond (1 = couleurs pleines)',
      defaultValue: '{ light: 0.35, dark: 0.45 }',
    },
    { name: 'color1…color4', type: 'string', description: 'Alternative à colors', defaultValue: 'thème' },
    { name: 'distortion / swirl / swirlIterations', type: 'number', description: 'Déformation' },
    { name: 'softness / proportion / shapeScale', type: 'number', description: 'Répartition des couleurs' },
    { name: 'scale / rotation / offsetX / offsetY / points / seed', type: 'number', description: 'Cadrage' },
    {
      name: 'grain / vignette / reeded / pixelate / halftone / contours / posterize / scanlines',
      type: 'number',
      description: 'Effets combinables (0 = aucun)',
    },
    { name: 'pointerRadius / pointerStrength / pointerScope', type: 'number / surface | window' },
    { name: 'speed / paused / motion', type: 'number / boolean / full | reduced', description: 'Mouvement' },
    { name: 'quality / maxDpr / maxFps / initialTime', type: 'number', description: 'Performance et image fixe' },
    { name: 'uniforms / shaderColors', type: 'objets', description: 'Entrées de vos variantes GLSL' },
  ],
};

export default entry;
