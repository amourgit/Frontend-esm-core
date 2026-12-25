import React from 'react';
import { SnowCappedLogo, SnowScrim, type SnowCappedLogoProps } from '@egen/ui-kit/components/background/noel-logo';
import { logoDefaultFull, noelBackdropSrc } from '../brand';
import { pickProps } from './pick-props';

const KEYS = [
  'src',
  'alt',
  'className',
  'logoSize',
  'logoX',
  'logoBase',
  'depth',
  'maxDepth',
  'rate',
  'initial',
  'intensity',
  'wind',
  'speed',
  'interactive',
  'ground',
  'groundLight',
  'groundShade',
  'groundSrc',
  'groundBox',
  'snowLight',
  'snowShade',
  'glint',
  'shakeLabel',
] as const;

/**
 * Fond de Noël du système : neige animée sur canvas avec le logo de l'entreprise
 * (`logoDefaultFull`, source unique `esm-branding-app`) enneigé sur ses contours,
 * sur l'image d'environnement `noelBackdropSrc` (branding/shell/). Le logo et
 * l'environnement sont remplaçables par `props.src` / `props.groundSrc` (URL)
 * dans la configuration de la région ; tous les réglages de neige passent par
 * les `props` de l'élément (`SnowCappedLogo`).
 */
export default function NoelLogoBackground(props: Record<string, unknown>) {
  const { src = logoDefaultFull, groundSrc = noelBackdropSrc, ...rest } = pickProps<SnowCappedLogoProps>(props, KEYS);
  return (
    <div
      data-page-background
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <SnowCappedLogo src={src} groundSrc={groundSrc} overlay={<SnowScrim />} {...rest} />
    </div>
  );
}
