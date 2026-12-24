import React from 'react';
import { DefaultPageBackground, type DefaultBackgroundProps } from '@egen/ui-kit/components/layout/page-background';
import fondImage from '../assets/jeune-afrique-cartoon.jpg';
import { pickProps } from './pick-props';

const KEYS = [
  'imageSrc',
  'imageAlt',
  'imageFit',
  'className',
  'imageClassName',
  'overlayClassName',
  'glowClassName',
  'showAtmosphere',
  'showGlow',
  'showDarkWash',
  'accent',
  'blur',
  'veil',
] as const;

export interface ImageBackgroundProps extends DefaultBackgroundProps {
  /**
   * Flou léger appliqué par-dessus l'image (pixels, via `backdrop-filter`).
   * `0` le désactive. Défaut : `2`.
   */
  blur?: number;
  /**
   * Voile translucide de la couleur de fond du thème (`--background`, suit
   * light/dark) posé sur l'image : atténue son contraste pour la lisibilité
   * des textes. `0`–`1`, `0` le désactive. Défaut : `0.65`.
   */
  veil?: number;
}

/**
 * Fond image plein écran : le visuel par défaut est l'illustration bundlée
 * (`src/assets/`), remplaçable par `props.imageSrc` (URL) dans la configuration
 * de la région. Le voile sombre, le grain et le halo restent ceux de
 * `<DefaultPageBackground>` ; `blur` ajoute une couche de flou très légère
 * par-dessus le tout.
 */
export default function ImageBackground(props: Record<string, unknown>) {
  const { blur = 2, veil = 0.65, ...rest } = pickProps<ImageBackgroundProps>(props, KEYS);
  const { imageSrc = fondImage, ...background } = rest;

  return (
    <DefaultPageBackground imageSrc={imageSrc} {...background}>
      {veil > 0 && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'var(--background)',
            opacity: Math.min(Math.max(veil, 0), 1),
          }}
        />
      )}
      {blur > 0 && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
          }}
        />
      )}
    </DefaultPageBackground>
  );
}
