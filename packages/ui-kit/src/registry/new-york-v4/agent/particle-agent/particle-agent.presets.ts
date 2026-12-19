import type { ParticleAgentSettings } from './particle-agent.types';

/** Réglages par défaut : la figure d'origine, sans visage, qui suit le curseur au repos. */
export const PARTICLE_AGENT_DEFAULTS: ParticleAgentSettings = {
  mood: 'none',
  expression: undefined,
  morphology: 'standard',
  face: 'classic',
  haloStyle: 'band',
  followCursor: true,
  pointerScope: 'surface',
  density: 1,
  grain: 1,
  intensity: 1,
  speed: 1,
  scale: 0.8,
  anchor: { x: 0.5, y: 0.5 },
  ink: undefined,
  accent: undefined,
};

/** Des figures complètes. Chacune se retouche prop par prop. */
export const PARTICLE_AGENT_PRESETS = {
  /** La figure d'origine : sans visage. */
  classic: {},
  /** Une présence douce et ronde, qui réagit par son visage. */
  companion: { morphology: 'compact', face: 'soft', mood: 'auto' },
  /** Large, sérieuse, attentive. */
  sentinel: { morphology: 'broad', face: 'bold', mood: 'auto' },
  /** Élancée et calme, un halo en couronne. */
  oracle: { morphology: 'elegant', face: 'serene', mood: 'auto', haloStyle: 'crown' },
  /** Petite et vive. */
  sprite: { morphology: 'compact', face: 'minimal', mood: 'auto', grain: 0.9 },
  /** Robuste, les traits marqués. */
  atlas: { morphology: 'sturdy', face: 'bold', mood: 'auto' },
  /** Fine et expressive. */
  muse: { morphology: 'slender', face: 'classic', mood: 'auto' },
  /** Anguleuse, un automate : traits nets, humeur à part. */
  automaton: { morphology: 'angular', face: 'sharp', mood: 'auto', haloStyle: 'comet' },
} satisfies Record<string, Partial<ParticleAgentSettings>>;
