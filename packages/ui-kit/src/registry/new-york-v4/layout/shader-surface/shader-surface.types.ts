import type React from 'react';

/** Valeur d'un uniform : scalaire, vec2/3/4, ou `Float32Array` pour un tableau de vec3. */
export type ShaderUniformValue =
  | number
  | readonly [number, number]
  | readonly [number, number, number]
  | readonly [number, number, number, number]
  | Float32Array;

export type ShaderUniforms = Record<string, ShaderUniformValue>;

/** Couleurs CSS à résoudre : une couleur → `vec3`, une liste → `vec3[]`. `var(--x)` suit le thème. */
export type ShaderColors = Record<string, string | readonly string[]>;

/** Taille du conteneur en pixels CSS. */
export interface ShaderSize {
  width: number;
  height: number;
}

/** Variante d'un axe : nom d'une variante fournie, ou code GLSL du consommateur. */
export type GlslVariant<Name extends string> = Name | { glsl: string };

export interface ShaderRenderOptions {
  /** Facteur de vitesse de l'animation. */
  speed?: number;
  /** Fige l'image courante. */
  paused?: boolean;
  /** `reduced` impose une image fixe. `full` anime, sauf si le système demande moins de mouvement. */
  motion?: 'full' | 'reduced';
  /** Échelle de rendu (0.25 à 1). Plus bas = moins de GPU. Défaut : 0.85, ou 0.6 sur écran tactile. */
  quality?: number;
  /** Densité de pixels maximale prise en compte. */
  maxDpr?: number;
  /** Images par seconde maximales. Défaut : 60, ou 30 sur écran tactile. */
  maxFps?: number;
  /** Instant de départ de l'animation (s) : choisit la composition de l'image fixe. */
  initialTime?: number;
  /** Zone qui écoute le pointeur : le composant, ou toute la fenêtre (fond de page). */
  pointerScope?: 'surface' | 'window';
  /** Inertie du pointeur, entre 0 (figé) et 1 (immédiat). */
  pointerSmoothing?: number;
  /** Appelé si WebGL est indisponible ou si un shader ne compile pas. */
  onError?: (message: string) => void;
}

/** Props communes à tous les composants bâtis sur `ShaderSurface`. */
export interface ShaderSurfaceBaseProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onError' | 'color'>, ShaderRenderOptions {
  /** Classes du calque de contenu (les `children`). */
  contentClassName?: string;
  children?: React.ReactNode;
}

export interface ShaderSurfaceProps extends ShaderSurfaceBaseProps {
  /** Source du fragment shader (WebGL 1). Recompilé seulement quand la chaîne change. */
  fragment: string;
  uniforms?: ShaderUniforms | ((size: ShaderSize) => ShaderUniforms);
  colors?: ShaderColors;
  /** Fond CSS affiché tant que le canvas n'est pas prêt, ou sans WebGL. */
  fallbackBackground?: string;
}
