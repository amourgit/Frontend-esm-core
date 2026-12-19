import type React from 'react';
import {
  FACE_PRESETS,
  MORPHOLOGIES,
  MOODS,
  PARTICLE_AGENT_PRESETS,
  PARTICLE_AGENT_STATES,
  ParticleAgent,
} from '@egen/ui-kit/components/agent/particle-agent';
import type { UiKitComponentEntry } from '../../../kit/types';

const className = 'h-72 w-full rounded-xl border bg-background';
// Chaque figure tient un contexte WebGL tant qu'elle est à l'écran : une densité réduite garde la vitrine fluide.
const light = { className, density: 0.6 };

const entry: UiKitComponentEntry = {
  name: 'particle-agent',
  description:
    'Figure de particules de l’assistant IA (WebGL, sans dépendance) : 21 états, 16 humeurs, 8 morphologies, 6 visages et 8 figures nommées. Autonome, aux couleurs du thème ; elle se pose aussi dans le fond du système.',
  component: ParticleAgent as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: { className, state: 'idle', preset: 'companion' },
  variants: [
    ...PARTICLE_AGENT_STATES.map(({ id, label }) => ({
      name: `État · ${label}`,
      props: { ...light, state: id, preset: 'companion' },
    })),
    ...Object.keys(MOODS).map((mood) => ({
      name: `Humeur · ${mood}`,
      props: { ...light, mood, morphology: 'standard', face: 'classic' },
    })),
    ...Object.keys(MORPHOLOGIES).map((morphology) => ({
      name: `Morphologie · ${morphology}`,
      props: { ...light, morphology, mood: 'neutral' },
    })),
    ...Object.keys(FACE_PRESETS).map((face) => ({
      name: `Visage · ${face}`,
      props: { ...light, face, mood: 'happy' },
    })),
    ...Object.keys(PARTICLE_AGENT_PRESETS).map((preset) => ({
      name: `Figure · ${preset}`,
      props: { ...light, preset },
    })),
    { name: 'Halo · disque', props: { ...light, state: 'halo', haloStyle: 'disc' } },
    { name: 'Halo · comète', props: { ...light, state: 'halo', haloStyle: 'comet' } },
  ],
  usage: `import { ParticleAgent } from '@egen/ui-kit/components/agent/particle-agent';

// Dans un panneau
<ParticleAgent className="h-[600px]" preset="companion" state="thinking" />

// Piloté par l'application : l'état et l'humeur suivent ce que fait l'assistant
<ParticleAgent state={assistant.state} mood="auto" level={micLevel} ref={agentRef} />
agentRef.current?.ripple(1); // une onde à chaque frappe

// Dans le fond du système : il observe pendant que l'utilisateur travaille
<ParticleAgent className="fixed inset-0" pointerScope="window" state="observing"
  anchor={{ x: 0.85, y: 0.8 }} scale={0.45} followCursor="always" />

// Ou, sans code, dans le routes.json d'une app (région page.fond)
"elements": { "egen-fond-particle-agent": { "parent": "page.fond", "order": 0,
  "props": { "state": "observing", "preset": "oracle", "scale": 0.5 } } }`,
  propsDoc: [
    {
      name: 'state',
      type: PARTICLE_AGENT_STATES.map((s) => s.id).join(' | '),
      description: 'Ce que fait l’agent ; les changements se fondent',
      defaultValue: 'idle',
    },
    {
      name: 'preset',
      type: Object.keys(PARTICLE_AGENT_PRESETS).join(' | '),
      description: 'Figure complète ; toute prop explicite l’emporte',
    },
    {
      name: 'mood',
      type: `none | auto | ${Object.keys(MOODS).join(' | ')}`,
      description: '`none` sans visage, `auto` suit l’état, ou une humeur fixe',
      defaultValue: 'none',
    },
    {
      name: 'expression',
      type: 'Partial<Expression>',
      description: 'Retouche l’humeur trait par trait (yeux, sourcils, bouche, joues, regard)',
    },
    {
      name: 'morphology',
      type: `${Object.keys(MORPHOLOGIES).join(' | ')} | Partial<Morphology>`,
      description: 'Proportions du buste, ou valeurs (largeur du crâne, cou, épaules…)',
      defaultValue: 'standard',
    },
    {
      name: 'face',
      type: `${Object.keys(FACE_PRESETS).join(' | ')} | Partial<FaceStyle>`,
      description: 'Forme des yeux, sourcils, nez, bouche',
      defaultValue: 'classic',
    },
    {
      name: 'haloStyle',
      type: 'band | disc | comet | crown',
      description: 'Anneau de l’état halo',
      defaultValue: 'band',
    },
    { name: 'level', type: 'number', description: 'Volume 0..1 de l’état voice (micro) ; sans lui, une voix inventée' },
    {
      name: 'mouth',
      type: 'RefObject<{ open, wide } | null>',
      description: 'Bouche de l’état speaking pour de vraies paroles',
    },
    {
      name: 'rig',
      type: 'RefObject<ParticleAgentRig | null>',
      description: 'Place, bras, mains, étreinte : lu à chaque image',
    },
    {
      name: 'followCursor',
      type: 'boolean | always',
      description: 'La tête suit le curseur au repos, ou dans tous les états',
      defaultValue: 'true',
    },
    {
      name: 'pointerScope',
      type: 'surface | window',
      description: '`window` pour un fond de page',
      defaultValue: 'surface',
    },
    {
      name: 'scale / anchor',
      type: 'number / { x, y }',
      description: 'Part de la hauteur prise par la figure, et son centre (0 à 1)',
      defaultValue: '0.8 / 0.5, 0.5',
    },
    {
      name: 'ink / accent',
      type: 'string',
      description: 'Couleurs CSS (var(--x) comprise) ; défaut : --foreground et --primary',
    },
    {
      name: 'density / grain / intensity / speed',
      type: 'number',
      description: 'Nombre de particules, taille des grains, éclat, vitesse',
      defaultValue: '1',
    },
    {
      name: 'paused / motion',
      type: 'boolean / full | reduced',
      description: 'Fige la figure ; `reduced` impose des images fixes',
    },
    {
      name: 'label / className / style / onError',
      type: '—',
      description: 'Étiquette d’accessibilité, taille et place, WebGL indisponible',
    },
    {
      name: 'ref',
      type: '{ ripple(strength?), pulse() }',
      description: 'Une onde de lumière, ou un choc qui secoue les particules',
    },
  ],
};

export default entry;
