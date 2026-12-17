import type {
  GlslVariant,
  ShaderColors,
  ShaderSurfaceBaseProps,
  ShaderUniforms,
  ThemePresence,
} from '../shader-surface';
import type { MESH_GRADIENT_MOTIONS, MESH_GRADIENT_POINTERS } from './mesh-gradient.motions';
import type { MESH_GRADIENT_PATTERNS, MESH_GRADIENT_SHAPES } from './mesh-gradient.patterns';
import type { MESH_GRADIENT_PRESETS } from './mesh-gradient.presets';

export type MeshGradientPattern = keyof typeof MESH_GRADIENT_PATTERNS;
export type MeshGradientShape = keyof typeof MESH_GRADIENT_SHAPES;
export type MeshGradientMotion = keyof typeof MESH_GRADIENT_MOTIONS;
export type MeshGradientPointer = keyof typeof MESH_GRADIENT_POINTERS;
export type MeshGradientPreset = keyof typeof MESH_GRADIENT_PRESETS;

/** Réglages qu'un preset peut fixer. Toute prop explicite l'emporte sur le preset. */
export interface MeshGradientSettings {
  /** Motif principal. */
  pattern: GlslVariant<MeshGradientPattern>;
  /** Forme de base du motif `warp`. */
  shape: GlslVariant<MeshGradientShape>;
  /** Mouvement d'ensemble (`motion` reste réservé à l'accessibilité). */
  animation: GlslVariant<MeshGradientMotion>;
  /** Réaction au pointeur. */
  pointer: GlslVariant<MeshGradientPointer>;
  /** 2 à 8 couleurs CSS, `var(--x)` comprises. Prioritaire sur `color1…4`. */
  colors?: string[];
  color1: string;
  color2: string;
  color3: string;
  color4?: string;
  /** Fond dominant (`--background` par défaut). */
  base: string;
  /** Présence des teintes sur le fond, par mode. 1 = couleurs pleines. */
  presence?: ThemePresence;
  distortion: number;
  swirl: number;
  swirlIterations: number;
  softness: number;
  /** Répartition : 0.5 = équilibrée, plus bas favorise les premières couleurs. */
  proportion: number;
  shapeScale: number;
  scale: number;
  /** Degrés. */
  rotation: number;
  offsetX: number;
  offsetY: number;
  /** Nombre de points du motif `mesh`. */
  points: number;
  seed: number;
  pointerRadius: number;
  pointerStrength: number;
  grain: number;
  vignette: number;
  /** Nombre de cannelures verticales (effet verre strié), 0 = aucun. */
  reeded: number;
  /** Taille des pixels en px CSS, 0 = aucun. */
  pixelate: number;
  /** Pas de la trame en px CSS, 0 = aucune. */
  halftone: number;
  /** Densité des lignes de niveau, 0 = aucune. */
  contours: number;
  /** Nombre de niveaux de couleur, 0 = aucun. */
  posterize: number;
  /** Lignes de balayage, 0 à 1. */
  scanlines: number;
}

export interface MeshGradientProps extends ShaderSurfaceBaseProps, Partial<MeshGradientSettings> {
  preset?: MeshGradientPreset;
  /** Uniforms supplémentaires pour vos variantes GLSL. */
  uniforms?: ShaderUniforms;
  /** Couleurs supplémentaires (`vec3`) pour vos variantes GLSL. */
  shaderColors?: ShaderColors;
}
