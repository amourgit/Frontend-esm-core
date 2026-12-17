/** @category Mesh Gradient */
import React, { forwardRef, useMemo } from 'react';
import { mergeOptions, resolvePresence, ShaderSurface, THEME_TOKENS, type GlslVariant } from '../shader-surface';
import { MESH_GRADIENT_MOTIONS, MESH_GRADIENT_POINTERS } from './mesh-gradient.motions';
import { MESH_GRADIENT_PATTERNS, MESH_GRADIENT_SHAPES } from './mesh-gradient.patterns';
import { MESH_GRADIENT_DEFAULTS, MESH_GRADIENT_PATTERN_DEFAULTS, MESH_GRADIENT_PRESETS } from './mesh-gradient.presets';
import { buildMeshGradientShader } from './mesh-gradient.shader';
import type { MeshGradientProps, MeshGradientSettings } from './mesh-gradient.types';

const pick = <T extends string>(registry: Record<T, string>, variant: GlslVariant<T>, fallback: T) =>
  typeof variant === 'string' ? (registry[variant] ?? registry[fallback]) : variant.glsl;

const SETTING_KEYS = Object.keys(MESH_GRADIENT_DEFAULTS) as Array<keyof MeshGradientSettings>;

/**
 * Dégradé animé configurable : motif, forme, mouvement, réaction au pointeur et effets combinables.
 *
 * @example
 * <MeshGradient className="h-96" preset="sunset" pointer="swirl" grain={0.04}>
 *   <h1>Contenu</h1>
 * </MeshGradient>
 */
export const MeshGradient = forwardRef<HTMLDivElement, MeshGradientProps>(function MeshGradient(props, ref) {
  const { preset, uniforms: extraUniforms, shaderColors, ...rest } = props;
  const overrides: Partial<MeshGradientSettings> = {};
  const surface = { ...rest } as Record<string, unknown>;
  for (const key of SETTING_KEYS) {
    if (key in surface) (overrides as Record<string, unknown>)[key] = surface[key];
    delete surface[key];
  }
  const presetSettings: Partial<MeshGradientSettings> = preset ? MESH_GRADIENT_PRESETS[preset] : {};
  // Des `color1…4` explicites doivent l'emporter sur les `colors` d'un preset.
  const hasSingles = overrides.color1 || overrides.color2 || overrides.color3 || overrides.color4;
  const patternName = overrides.pattern ?? presetSettings.pattern ?? MESH_GRADIENT_DEFAULTS.pattern;
  const s = mergeOptions<MeshGradientSettings>(
    MESH_GRADIENT_DEFAULTS,
    typeof patternName === 'string' ? MESH_GRADIENT_PATTERN_DEFAULTS[patternName] : undefined,
    hasSingles ? { ...presetSettings, colors: undefined } : presetSettings,
    overrides,
  );

  let colors = s.colors?.length ? s.colors : [s.color1, s.color2, s.color3, ...(s.color4 ? [s.color4] : [])];
  colors = colors.length === 1 ? [colors[0], colors[0]] : colors.slice(0, 8);

  const pattern = pick(MESH_GRADIENT_PATTERNS, s.pattern, 'warp');
  const shape = pick(MESH_GRADIENT_SHAPES, s.shape, 'edge');
  const motion = pick(MESH_GRADIENT_MOTIONS, s.animation, 'flow');
  const pointer = pick(MESH_GRADIENT_POINTERS, s.pointer, 'none');
  const fragment = useMemo(
    () => buildMeshGradientShader({ pattern, shape, motion, pointer }),
    [pattern, shape, motion, pointer],
  );

  return (
    <ShaderSurface
      {...surface}
      ref={ref}
      fragment={fragment}
      uniforms={{
        uColorCount: colors.length,
        uPresence: resolvePresence(s.presence, 0.35, 0.45),
        uDistortion: s.distortion,
        uSwirl: s.swirl,
        uSwirlIterations: s.swirlIterations,
        uSoftness: s.softness,
        uProportion: s.proportion,
        uShapeScale: s.shapeScale,
        uScale: s.scale,
        uRotation: (s.rotation * Math.PI) / 180,
        uOffset: [s.offsetX, s.offsetY],
        uPoints: s.points,
        uSeed: s.seed,
        uPointerRadius: s.pointerRadius,
        uPointerStrength: s.pointerStrength,
        uGrain: s.grain,
        uVignette: s.vignette,
        uReeded: s.reeded,
        uPixelate: s.pixelate,
        uHalftone: s.halftone,
        uContours: s.contours,
        uPosterize: s.posterize,
        uScanlines: s.scanlines,
        ...extraUniforms,
      }}
      colors={{ uColors: colors, uBase: s.base, uForeground: THEME_TOKENS.foreground, ...shaderColors }}
      fallbackBackground={`linear-gradient(to top right, ${s.base}, color-mix(in oklab, ${colors[colors.length - 1]} 25%, ${s.base}))`}
    />
  );
});

export default MeshGradient;
