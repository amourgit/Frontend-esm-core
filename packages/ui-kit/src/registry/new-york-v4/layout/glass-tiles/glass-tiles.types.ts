import type {
  GlslVariant,
  ShaderSurfaceBaseProps,
  ShaderUniforms,
  ShaderColors,
  ThemePresence,
} from '../shader-surface';
import type { GLASS_TILES_ANIMATIONS } from './glass-tiles.animations';
import type { GLASS_TILES_LAYOUTS } from './glass-tiles.layouts';
import type { GLASS_TILES_LIGHTS } from './glass-tiles.lights';
import type { GLASS_TILES_MATERIALS } from './glass-tiles.materials';
import type { GLASS_TILES_POINTERS } from './glass-tiles.pointers';
import type { GLASS_TILES_SHAPES } from './glass-tiles.shapes';
import type { GLASS_TILES_PALETTES, GLASS_TILES_PRESETS } from './glass-tiles.presets';

export type GlassTilesLayout = keyof typeof GLASS_TILES_LAYOUTS;
export type GlassTilesShape = keyof typeof GLASS_TILES_SHAPES;
export type GlassTilesLight = keyof typeof GLASS_TILES_LIGHTS;
export type GlassTilesMaterial = keyof typeof GLASS_TILES_MATERIALS;
export type GlassTilesPointer = keyof typeof GLASS_TILES_POINTERS;
export type GlassTilesAnimation = keyof typeof GLASS_TILES_ANIMATIONS;
export type GlassTilesPaletteName = keyof typeof GLASS_TILES_PALETTES;
export type GlassTilesPreset = keyof typeof GLASS_TILES_PRESETS;

export interface GlassTilesPalette {
  /** Lumière vive sur les biseaux. */
  glow: string;
  /** Teinte profonde de la face. */
  deep: string;
  /** Fond dominant (`--background` par défaut) : sa luminosité choisit le rendu clair ou sombre. */
  ground: string;
  /** Joints entre les tuiles. */
  grout: string;
  /** Point le plus chaud des reflets. */
  highlight: string;
}

/** Réglages qu'un preset peut fixer. Toute prop explicite l'emporte sur le preset. */
export interface GlassTilesSettings {
  /** Disposition des tuiles. */
  layout: GlslVariant<GlassTilesLayout>;
  /** Forme des tuiles (hexagone par défaut en nid d'abeille). */
  shape?: GlslVariant<GlassTilesShape>;
  /** Lumière derrière le verre. */
  light: GlslVariant<GlassTilesLight>;
  /** Matière du verre. */
  material: GlslVariant<GlassTilesMaterial>;
  /** Réaction au pointeur. */
  pointer: GlslVariant<GlassTilesPointer>;
  /** Animation des tuiles. */
  animation: GlslVariant<GlassTilesAnimation>;
  /** Nom d'une palette, ou couleurs CSS (partielles). */
  palette: GlassTilesPaletteName | Partial<GlassTilesPalette>;
  /** Nombre de tuiles en largeur, ou par largeur minimale : `{ 0: 4, 640: 8, 1280: 12 }`. */
  columns: number | Record<number, number>;
  /** Hauteur / largeur d'une tuile. */
  tileRatio: number;
  /** Part des tuiles doublées (disposition `mosaic`), 0 à 1. */
  merge: number;
  seed: number;
  /** Forme `rounded` : 0 = carré, 1 = cercle. */
  roundness: number;
  /** Largeur du joint, 0 à 0.5. */
  gap: number;
  /** Largeur du biseau, 0.05 à 1. */
  bevel: number;
  /** Force de la réfraction dans le biseau. */
  refraction: number;
  /** Éclat des bords. */
  rim: number;
  /** Lumière diffusée par la face. */
  frost: number;
  /** Nombre de cannelures (matière `reeded`). */
  ribs: number;
  /** Séparation des couleurs (matière `prismatic`). */
  dispersion: number;
  /** Dégradé interne donnant l'épaisseur, 0 à 1. */
  depth: number;
  /** Nombre de faisceaux, halos, anneaux… selon la lumière. */
  beamCount: number;
  beamWidth: number;
  /** Halos d'ambiance ajoutés à toute lumière (0 à 8). */
  orbCount: number;
  orbIntensity: number;
  pointerRadius: number;
  pointerStrength: number;
  intensity: number;
  grain: number;
  vignette: number;
  /** Présence des teintes sur le fond du thème, par mode. 1 = couleurs pleines. */
  presence?: ThemePresence;
}

export interface GlassTilesProps extends ShaderSurfaceBaseProps, Partial<GlassTilesSettings> {
  /** Point de départ nommé. */
  preset?: GlassTilesPreset;
  /** Uniforms supplémentaires pour vos variantes GLSL. */
  uniforms?: ShaderUniforms;
  /** Couleurs supplémentaires (`vec3`) pour vos variantes GLSL. */
  colors?: ShaderColors;
}
