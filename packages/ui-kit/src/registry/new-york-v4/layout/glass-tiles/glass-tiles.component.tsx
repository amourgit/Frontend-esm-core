/** @category Glass Tiles */
import React, { forwardRef, useMemo } from 'react';
import { mergeOptions, resolvePresence, ShaderSurface, type GlslVariant, type ShaderSize } from '../shader-surface';
import { GLASS_TILES_ANIMATIONS } from './glass-tiles.animations';
import { GLASS_TILES_LAYOUTS } from './glass-tiles.layouts';
import { GLASS_TILES_LIGHTS } from './glass-tiles.lights';
import { GLASS_TILES_MATERIALS } from './glass-tiles.materials';
import { GLASS_TILES_POINTERS } from './glass-tiles.pointers';
import { GLASS_TILES_DEFAULTS, GLASS_TILES_PALETTES, GLASS_TILES_PRESETS } from './glass-tiles.presets';
import { buildGlassTilesShader } from './glass-tiles.shader';
import { GLASS_TILES_SHAPES } from './glass-tiles.shapes';
import type { GlassTilesProps, GlassTilesSettings } from './glass-tiles.types';

const pick = <T extends string>(registry: Record<T, string>, variant: GlslVariant<T>, fallback: T) =>
  typeof variant === 'string' ? (registry[variant] ?? registry[fallback]) : variant.glsl;

function columnsFor(columns: GlassTilesSettings['columns'], width: number) {
  if (typeof columns === 'number') return columns;
  const steps = Object.keys(columns)
    .map(Number)
    .sort((a, b) => a - b);
  const step = steps.filter((min) => width >= min).pop() ?? steps[0];
  return columns[step] ?? 8;
}

const SETTING_KEYS = Object.keys(GLASS_TILES_DEFAULTS).concat('shape', 'presence') as Array<keyof GlassTilesSettings>;

/**
 * Mur de tuiles de verre épais devant une lumière mouvante : chaque biseau réfracte la lumière et
 * la retient sur le bord intérieur de la tuile.
 *
 * @example
 * <GlassTiles className="h-96" preset="honeycomb" palette="lagoon">
 *   <h1>Contenu</h1>
 * </GlassTiles>
 */
export const GlassTiles = forwardRef<HTMLDivElement, GlassTilesProps>(function GlassTiles(props, ref) {
  const { preset, uniforms: extraUniforms, colors: extraColors, ...rest } = props;
  const overrides: Partial<GlassTilesSettings> = {};
  const surface = { ...rest } as Record<string, unknown>;
  for (const key of SETTING_KEYS) {
    if (key in surface) (overrides as Record<string, unknown>)[key] = surface[key];
    delete surface[key];
  }
  const s = mergeOptions<GlassTilesSettings>(GLASS_TILES_DEFAULTS, preset && GLASS_TILES_PRESETS[preset], overrides);
  const palette = {
    ...GLASS_TILES_PALETTES.theme,
    ...(typeof s.palette === 'string' ? GLASS_TILES_PALETTES[s.palette] : s.palette),
  };

  const layout = pick(GLASS_TILES_LAYOUTS, s.layout, 'grid');
  const shape = pick(GLASS_TILES_SHAPES, s.shape ?? (s.layout === 'honeycomb' ? 'hexagon' : 'rounded'), 'rounded');
  const light = pick(GLASS_TILES_LIGHTS, s.light, 'beams');
  const material = pick(GLASS_TILES_MATERIALS, s.material, 'frosted');
  const pointer = pick(GLASS_TILES_POINTERS, s.pointer, 'lamp');
  const animation = pick(GLASS_TILES_ANIMATIONS, s.animation, 'none');
  const fragment = useMemo(
    () => buildGlassTilesShader({ layout, shape, light, material, pointer, animation }),
    [layout, shape, light, material, pointer, animation],
  );

  const uniforms = (size: ShaderSize) => ({
    uCols: columnsFor(s.columns, size.width),
    uTileRatio: s.tileRatio,
    uMerge: s.merge,
    uSeed: s.seed,
    uRoundness: s.roundness,
    uGap: s.gap,
    uBevel: s.bevel,
    uRefraction: s.refraction,
    uRim: s.rim,
    uFrost: s.frost,
    uRibs: s.ribs,
    uDispersion: s.dispersion,
    uDepth: s.depth,
    uBeamCount: s.beamCount,
    uBeamWidth: s.beamWidth,
    uOrbCount: s.orbCount,
    uOrbIntensity: s.orbIntensity,
    uPointerRadius: s.pointerRadius,
    uPointerStrength: s.pointerStrength,
    uIntensity: s.intensity,
    uGrain: s.grain,
    uVignette: s.vignette,
    uPresence: resolvePresence(s.presence, 0.5, 0.65),
    ...extraUniforms,
  });

  return (
    <ShaderSurface
      {...surface}
      ref={ref}
      fragment={fragment}
      uniforms={uniforms}
      colors={{
        uGlow: palette.glow,
        uDeep: palette.deep,
        uGround: palette.ground,
        uGrout: palette.grout,
        uHighlight: palette.highlight,
        ...extraColors,
      }}
      fallbackBackground={`radial-gradient(120% 80% at 50% 40%, color-mix(in oklab, ${palette.deep} 18%, ${palette.ground}), ${palette.ground} 70%)`}
    />
  );
});

export default GlassTiles;
