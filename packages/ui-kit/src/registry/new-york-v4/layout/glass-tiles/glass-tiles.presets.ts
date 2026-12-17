import { THEME_TOKENS as T } from '../shader-surface/theme-tokens';
import type { GlassTilesPalette, GlassTilesSettings } from './glass-tiles.types';

const surface = { ground: T.background, grout: T.background };

/** Toutes les palettes sont des rôles du thème courant : elles changent avec lui. */
export const GLASS_TILES_PALETTES = {
  theme: { ...surface, glow: T.primary, deep: T.mutedForeground, highlight: T.primary },
  accent: { ...surface, glow: T.ring, deep: T.accent, highlight: T.primary },
  chart: { ...surface, glow: T.chart1, deep: T.chart2, highlight: T.chart1 },
  duo: { ...surface, glow: T.chart2, deep: T.primary, highlight: T.chart2 },
  mono: { ...surface, glow: T.foreground, deep: T.mutedForeground, highlight: T.foreground },
} satisfies Record<string, GlassTilesPalette>;

export const GLASS_TILES_DEFAULTS: GlassTilesSettings = {
  layout: 'grid',
  light: 'beams',
  material: 'frosted',
  pointer: 'lamp',
  animation: 'none',
  palette: 'theme',
  columns: { 0: 4, 640: 8 },
  tileRatio: 1,
  merge: 0.35,
  seed: 1,
  roundness: 0.68,
  gap: 0.045,
  bevel: 0.55,
  refraction: 0.9,
  rim: 1,
  frost: 0.3,
  ribs: 3,
  dispersion: 0.12,
  depth: 0.15,
  beamCount: 3,
  beamWidth: 0.02,
  orbCount: 3,
  orbIntensity: 0.35,
  pointerRadius: 0.11,
  pointerStrength: 1.2,
  intensity: 1,
  grain: 0,
  vignette: 0,
};

export const GLASS_TILES_PRESETS = {
  classic: {},
  honeycomb: {
    layout: 'honeycomb',
    light: 'plasma',
    intensity: 0.65,
    animation: 'breathe',
    columns: { 0: 5, 640: 11 },
    gap: 0.06,
  },
  reeded: {
    layout: 'columns',
    material: 'reeded',
    light: 'orbs',
    columns: { 0: 6, 640: 14 },
    gap: 0.01,
    bevel: 0.35,
    beamWidth: 0.05,
    beamCount: 5,
  },
  cathedral: {
    layout: 'brick',
    shape: 'arch',
    light: 'aurora',
    material: 'hammered',
    tileRatio: 1.4,
    columns: { 0: 4, 640: 9 },
  },
  rain: {
    layout: 'grid',
    light: 'rain',
    material: 'clear',
    pointer: 'ripple',
    tileRatio: 1.6,
    columns: { 0: 6, 640: 12 },
    orbCount: 0,
  },
  neon: { material: 'neon', light: 'scan', pointer: 'spotlight', animation: 'twinkle', beamWidth: 0.05, gap: 0.08 },
  prism: { layout: 'diagonal', material: 'prismatic', light: 'beams', beamWidth: 0.035, columns: { 0: 4, 640: 7 } },
  mosaic: { layout: 'mosaic', light: 'caustics', animation: 'assemble', pointer: 'press', columns: { 0: 6, 640: 12 } },
  sonar: {
    layout: 'rings',
    light: 'pulse',
    animation: 'wave',
    pointer: 'lens',
    columns: { 0: 8, 640: 14 },
    orbCount: 0,
  },
} satisfies Record<string, Partial<GlassTilesSettings>>;
