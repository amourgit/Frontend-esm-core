import React from 'react';
import {
  PARTICLE_AGENT_DEFAULTS,
  ParticleAgent,
  type ParticleAgentProps,
} from '@egen/ui-kit/components/agent/particle-agent';
import { pickProps } from './pick-props';

const KEYS = ['state', 'preset', 'paused', 'motion', ...Object.keys(PARTICLE_AGENT_DEFAULTS)];

/** L'agent posé dans le fond de la page : il observe, veille ou converse pendant que l'utilisateur travaille. */
export default function ParticleAgentBackground(props: Record<string, unknown>) {
  return (
    <div data-page-background style={{ position: 'fixed', inset: 0 }}>
      <ParticleAgent
        state="observing"
        pointerScope="window"
        followCursor="always"
        {...pickProps<ParticleAgentProps>(props, KEYS)}
        className="absolute inset-0"
        style={{ position: 'absolute', inset: 0 }}
      />
    </div>
  );
}
