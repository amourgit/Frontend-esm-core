import React from 'react';
import { ParticleAgent, type ParticleAgentProps } from '@egen/ui-kit/components/agent/particle-agent';

/** Réglages reçus des `props` de l'élément (routes.json, organisation ou utilisateur). Le reste de l'état
 *  d'extension (props single-spa) n'est volontairement pas transmis au DOM. */
type Settings = Pick<
  ParticleAgentProps,
  'state' | 'preset' | 'mood' | 'morphology' | 'face' | 'haloStyle' | 'scale' | 'anchor' | 'density' | 'followCursor'
>;

/** L'assistant posé dans le fond de la page : il observe, veille ou converse pendant que l'utilisateur travaille. */
export default function ParticleAgentBackground({
  state = 'observing',
  preset,
  mood,
  morphology,
  face,
  haloStyle,
  scale,
  anchor,
  density,
  followCursor,
}: Settings) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <ParticleAgent
        className="absolute inset-0"
        style={{ position: 'absolute', inset: 0 }}
        pointerScope="window"
        state={state}
        {...(preset !== undefined && { preset })}
        {...(mood !== undefined && { mood })}
        {...(morphology !== undefined && { morphology })}
        {...(face !== undefined && { face })}
        {...(haloStyle !== undefined && { haloStyle })}
        {...(scale !== undefined && { scale })}
        {...(anchor !== undefined && { anchor })}
        {...(density !== undefined && { density })}
        {...(followCursor !== undefined && { followCursor })}
      />
    </div>
  );
}
