import type * as React from 'react';

export type SnowCappedLogoApi = {
  shake: () => void;
  clear: () => void;
  fill: (amount?: number) => void;
};

export type SnowCappedLogoProps = Omit<React.ComponentProps<'div'>, 'children' | 'ref'> & {
  /** Image du logo sur laquelle la neige s'accumule. Optionnelle : sans `src`, seule la neige et l'environnement sont rendus. */
  src?: string;
  alt?: string;
  logoSize?: number;
  logoX?: number;
  logoBase?: number;
  depth?: number;
  maxDepth?: number;
  rate?: number;
  initial?: number;
  intensity?: number;
  wind?: number;
  speed?: number;
  interactive?: boolean;
  ground?: boolean;
  groundLight?: string;
  groundShade?: string;
  groundSrc?: string;
  groundBox?: number[];
  snowLight?: string;
  snowShade?: string;
  glint?: boolean;
  shakeLabel?: string;
  apiRef?: { current: SnowCappedLogoApi | null };
  onShake?: () => void;
  onFull?: () => void;
  /** Contenu React rendu par-dessus la scène (voile, légende…) — ex. `<SnowScrim />`. */
  overlay?: React.ReactNode;
  ref?: React.MutableRefObject<HTMLDivElement | null> | React.RefCallback<HTMLDivElement>;
};
