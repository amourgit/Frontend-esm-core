import { THEME_TOKENS as T } from '../shader-surface/theme-tokens';
import type { MeshGradientSettings } from './mesh-gradient.types';

export const MESH_GRADIENT_DEFAULTS: MeshGradientSettings = {
  pattern: 'warp',
  shape: 'edge',
  animation: 'flow',
  pointer: 'none',
  colors: undefined,
  color1: T.background,
  color2: T.accent,
  color3: T.primary,
  color4: undefined,
  base: T.background,
  presence: undefined,
  distortion: 1,
  swirl: 0.57,
  swirlIterations: 7.4,
  softness: 1,
  proportion: 0.5,
  shapeScale: 0.59,
  scale: 1.45,
  rotation: 120,
  offsetX: 0,
  offsetY: 0,
  points: 4,
  seed: 1,
  pointerRadius: 0.3,
  pointerStrength: 1,
  grain: 0,
  vignette: 0,
  reeded: 0,
  pixelate: 0,
  halftone: 0,
  contours: 0,
  posterize: 0,
  scanlines: 0,
};

/**
 * Valeurs adaptées à chaque motif. Les défauts généraux (torsion forte, rotation) sont ceux de `warp` :
 * appliqués aux autres motifs, ils les rendraient tous semblables.
 */
const CALM = { rotation: 0, scale: 1, distortion: 0.15, swirl: 0.12, proportion: 0.5 };
export const MESH_GRADIENT_PATTERN_DEFAULTS: Record<string, Partial<MeshGradientSettings>> = {
  warp: {},
  mesh: { ...CALM, distortion: 0.35, swirl: 0.25 },
  liquid: { ...CALM },
  aurora: { ...CALM },
  conic: { ...CALM },
  rings: { ...CALM, shapeScale: 0.7, softness: 0.8 },
  bands: { ...CALM, distortion: 0.08, swirl: 0, softness: 0.5 },
  cells: { ...CALM, distortion: 0.08, swirl: 0, softness: 0.6 },
};

/** Aucune couleur propre : chaque preset combine des rôles du thème courant, du fond vers l'accent. */
export const MESH_GRADIENT_PRESETS = {
  theme: {},
  silk: { colors: [T.background, T.muted, T.ring, T.primary], softness: 1 },
  orbs: { pattern: 'mesh', colors: [T.background, T.primary, T.background, T.chart2], points: 5 },
  aurora: { pattern: 'aurora', colors: [T.background, T.accent, T.ring, T.primary], distortion: 0.3 },
  ink: { pattern: 'liquid', colors: [T.background, T.mutedForeground, T.foreground], distortion: 0.2, swirl: 0.3 },
  charts: { pattern: 'mesh', colors: [T.background, T.chart1, T.chart2, T.chart5], points: 6 },
  lava: {
    pattern: 'warp',
    shape: 'circle',
    animation: 'breathe',
    colors: [T.background, T.accent, T.primary],
    proportion: 0.5,
  },
  reeded: { reeded: 18, shape: 'wave', proportion: 0.5, rotation: 0 },
  topography: { pattern: 'liquid', contours: 9, distortion: 0.2, swirl: 0.2 },
  retro: { pattern: 'conic', animation: 'sway', posterize: 5, halftone: 7, proportion: 0.5 },
} satisfies Record<string, Partial<MeshGradientSettings>>;
