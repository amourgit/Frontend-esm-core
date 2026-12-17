import type React from 'react';
import { GlassTiles, GLASS_TILES_PRESETS } from '@egen/ui-kit/components/layout/glass-tiles';
import type { UiKitComponentEntry } from '../../../kit/types';

const className = 'h-72 w-full rounded-xl';

const entry: UiKitComponentEntry = {
  name: 'glass-tiles',
  description:
    'Mur de tuiles de verre épais devant une lumière mouvante (WebGL). Dispositions, formes, lumières, matières, pointeur et animations configurables.',
  component: GlassTiles as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { className, preset: 'classic', palette: 'theme' },
  variants: [
    ...Object.keys(GLASS_TILES_PRESETS).map((preset) => ({ name: preset, props: { className, preset } })),
    { name: 'Palette chart', props: { className, palette: 'chart' } },
    { name: 'Couleurs pleines', props: { className, palette: 'chart', presence: 1 } },
    { name: 'Cercles en vagues', props: { className, shape: 'circle', animation: 'wave', light: 'orbs' } },
  ],
  usage: `import { GlassTiles } from '@egen/ui-kit/components/layout/glass-tiles';

<GlassTiles className="h-96" preset="honeycomb" palette="chart" columns={{ 0: 4, 768: 10 }}>
  {children}
</GlassTiles>

// Variante maison : une fonction GLSL remplace n'importe quel axe
<GlassTiles light={{ glsl: 'float sourceLight(vec2 p){ return 0.5 + 0.5 * sin(p.x * 8.0 + uTime); }' }} />`,
  propsDoc: [
    {
      name: 'preset',
      type: 'classic | honeycomb | reeded | cathedral | rain | neon | prism | mosaic | sonar',
      description: 'Point de départ ; toute prop explicite l’emporte',
    },
    {
      name: 'layout',
      type: 'grid | brick | honeycomb | columns | rows | diagonal | mosaic | rings | { glsl }',
      description: 'Disposition des tuiles',
      defaultValue: 'grid',
    },
    {
      name: 'shape',
      type: 'rounded | square | circle | diamond | hexagon | octagon | capsule | arch | { glsl }',
      description: 'Forme des tuiles',
      defaultValue: 'rounded',
    },
    {
      name: 'light',
      type: 'beams | aurora | orbs | rain | pulse | scan | plasma | caustics | none | { glsl }',
      description: 'Lumière derrière le verre',
      defaultValue: 'beams',
    },
    {
      name: 'material',
      type: 'frosted | clear | reeded | hammered | prismatic | neon | { glsl }',
      description: 'Matière du verre',
      defaultValue: 'frosted',
    },
    {
      name: 'pointer',
      type: 'lamp | ripple | lens | press | spotlight | none | { glsl }',
      description: 'Réaction au pointeur et au toucher',
      defaultValue: 'lamp',
    },
    {
      name: 'animation',
      type: 'none | breathe | wave | twinkle | cascade | assemble | { glsl }',
      description: 'Animation des tuiles',
      defaultValue: 'none',
    },
    {
      name: 'palette',
      type: 'theme | accent | chart | duo | mono | { glow, deep, ground, grout, highlight }',
      description: 'Rôles du thème courant ; vos couleurs CSS restent possibles',
      defaultValue: 'theme',
    },
    {
      name: 'presence',
      type: 'number | { light, dark }',
      description: 'Dosage des teintes sur --background (1 = couleurs pleines)',
      defaultValue: '{ light: 0.5, dark: 0.65 }',
    },
    { name: 'columns', type: 'number | Record<largeur, number>', defaultValue: '{ 0: 4, 640: 8 }' },
    { name: 'gap / bevel / roundness / refraction', type: 'number', description: 'Géométrie du verre' },
    { name: 'tileRatio / merge / seed', type: 'number', description: 'Proportions et mosaïque' },
    { name: 'rim / frost / ribs / dispersion / depth', type: 'number', description: 'Réglages de matière' },
    { name: 'beamCount / beamWidth / orbCount / orbIntensity', type: 'number', description: 'Réglages de lumière' },
    { name: 'intensity / grain / vignette', type: 'number', description: 'Finition' },
    { name: 'pointerRadius / pointerStrength / pointerSmoothing', type: 'number', description: 'Pointeur' },
    { name: 'pointerScope', type: 'surface | window', defaultValue: 'surface' },
    { name: 'speed / paused / motion', type: 'number / boolean / full | reduced', description: 'Mouvement' },
    { name: 'quality / maxDpr / maxFps / initialTime', type: 'number', description: 'Performance et image fixe' },
    { name: 'uniforms / colors', type: 'objets', description: 'Entrées de vos variantes GLSL' },
    { name: 'children / className / contentClassName / onError', type: '—', description: 'Intégration' },
  ],
};

export default entry;
