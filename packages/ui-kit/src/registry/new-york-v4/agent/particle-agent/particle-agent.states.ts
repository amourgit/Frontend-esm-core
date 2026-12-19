import type { MoodName } from './particle-agent.face';

/*
 * LES ÉTATS. La figure ne cesse jamais d'être le buste : un état est une lumière et un mouvement SUR cette forme.
 * Les états se fondent par leurs poids : n'importe lequel peut interrompre n'importe quel autre.
 *
 * AJOUTER UN ÉTAT : un nom ici (avec son uniforme de poids et sa pose), un motif dans `particle-agent.patterns.ts`
 * qui ajoute à `glow` (et, au besoin, `lift`, `home`, `fade`, `tint`), et c'est tout : le shader, le moteur et la
 * vitrine le prennent depuis ce registre.
 */

export type ParticleAgentState =
  /** Au repos. */
  | 'idle'
  /** Le champ de saisie a le focus : la tête se penche vers lui, le visage s'éclaire. */
  | 'listening'
  /** Au travail : des bandes de lumière font le tour de la tête, des vagues montent dans le corps. */
  | 'thinking'
  /** Mode vocal : le son entre par les deux côtés de la tête. */
  | 'voice'
  /** Recherche : un quadrillage de latitudes et de longitudes tourne lentement. */
  | 'research'
  /** Relecture : un faisceau descend le long du visage et laisse des lignes de texte. */
  | 'review'
  /** Mesure : des colonnes montent et descendent dans le torse. */
  | 'analyse'
  /** Lecture d'un document : deux yeux s'ouvrent et parcourent les lignes. */
  | 'reading'
  /** Réponse à voix haute : une ligne de voix à l'endroit de la bouche. */
  | 'speaking'
  /** Envoi : des particules quittent les deux côtés de la tête. */
  | 'streaming'
  /** Un problème : des tranches de la figure glissent de côté. */
  | 'error'
  /** En veille : tête baissée, lumière presque éteinte, respiration lente. */
  | 'asleep'
  /** Un anneau de lumière au-dessus de la tête (voir `haloStyle`). */
  | 'halo'
  /** Observe en silence pendant que l'utilisateur travaille : un faisceau lent fait le tour de la tête. */
  | 'observing'
  /** Rédige : des lignes s'écrivent sur la poitrine, curseur clignotant. */
  | 'writing'
  /** Code : des colonnes de signes tombent le long du corps. */
  | 'coding'
  /** Charge ou se connecte : un arc de lumière court sur le contour. */
  | 'loading'
  /** Appelle l'attention : des ondes partent de la poitrine, le contour clignote. */
  | 'alert'
  /** Réussite : une onde vive, des étincelles, des grains qui s'élèvent du crâne. */
  | 'success'
  /** Hors ligne : des lignes sautent, la figure s'affaisse et s'éteint. */
  | 'offline'
  /** Respire : une onde lente part du ventre, le buste se soulève à peine. */
  | 'breathing';

/** Tenue de la tête : lacet, tangage, roulis (radians ; un tangage positif regarde vers le bas) et part du suivi du curseur. */
export interface Pose {
  yaw: number;
  pitch: number;
  roll: number;
  follow: number;
}

export interface StateDefinition {
  id: ParticleAgentState;
  label: string;
  /** Ce que l'état montre. */
  note: string;
  /** Uniforme qui porte le poids du motif ; absent si l'état n'a pas de motif propre. */
  uniform?: string;
  /** Où le motif s'insère dans le shader : 1 avant les yeux, 2 après, 3 pour les états ajoutés. */
  stage: 1 | 2 | 3;
  pose: Pose;
  /** Humeur du visage quand `mood="auto"`. */
  mood: MoodName;
  /** La tête suit le curseur dans cet état (avec `followCursor`). */
  follows?: boolean;
}

const REST: Pose = { yaw: 0, pitch: 0, roll: 0, follow: 1 };

export const STATE_DEFINITIONS: readonly StateDefinition[] = [
  {
    id: 'idle',
    label: 'Repos',
    note: 'Regarde le curseur ; les particules s’écartent devant lui.',
    stage: 1,
    pose: REST,
    mood: 'neutral',
    follows: true,
  },
  {
    id: 'listening',
    label: 'Écoute',
    note: 'La tête plonge vers l’avant et le visage s’éclaire.',
    uniform: 'uListen',
    stage: 1,
    pose: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.5 },
    mood: 'attentive',
  },
  {
    id: 'thinking',
    label: 'Réflexion',
    note: 'Regarde en haut et de côté. Des bandes de lumière font le tour de la tête.',
    uniform: 'uThink',
    stage: 1,
    pose: { yaw: 0.34, pitch: -0.16, roll: 0, follow: 0.15 },
    mood: 'focused',
  },
  {
    id: 'voice',
    label: 'Voix',
    note: 'Des ondes partent des deux oreilles, au rythme de la voix (prop `level`).',
    uniform: 'uVoice',
    stage: 1,
    pose: { yaw: 0, pitch: 0.05, roll: 0.12, follow: 0.2 },
    mood: 'attentive',
  },
  {
    id: 'research',
    label: 'Recherche',
    note: 'Un quadrillage de latitudes et de longitudes tourne.',
    uniform: 'uGrid',
    stage: 1,
    pose: REST,
    mood: 'curious',
  },
  {
    id: 'review',
    label: 'Relecture',
    note: 'Un faisceau descend le visage et laisse des lignes de texte.',
    uniform: 'uRows',
    stage: 1,
    pose: REST,
    mood: 'focused',
  },
  {
    id: 'analyse',
    label: 'Analyse',
    note: 'Des colonnes montent et descendent dans la poitrine.',
    uniform: 'uBars',
    stage: 1,
    pose: REST,
    mood: 'focused',
  },
  {
    id: 'reading',
    label: 'Lecture',
    note: 'Deux yeux s’ouvrent, clignent et parcourent une ligne.',
    uniform: 'uEyes',
    stage: 1,
    pose: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.45 },
    mood: 'focused',
  },
  {
    id: 'speaking',
    label: 'Parole',
    note: 'Une ligne de voix devient une forme d’onde, ou une vraie bouche avec une humeur.',
    uniform: 'uSpeak',
    stage: 2,
    pose: REST,
    mood: 'happy',
  },
  {
    id: 'streaming',
    label: 'Diffusion',
    note: 'Des particules quittent sans cesse les deux côtés de la tête.',
    uniform: 'uShed',
    stage: 2,
    pose: { yaw: 0.25, pitch: -0.04, roll: 0, follow: 0.3 },
    mood: 'determined',
  },
  {
    id: 'error',
    label: 'Erreur',
    note: 'Des tranches de la figure glissent de côté et s’embrasent.',
    uniform: 'uGlitch',
    stage: 2,
    pose: { yaw: 0, pitch: 0.04, roll: -0.1, follow: 0.3 },
    mood: 'worried',
  },
  {
    id: 'asleep',
    label: 'Veille',
    note: 'Tête baissée, lumière presque éteinte, respiration lente.',
    uniform: 'uSleep',
    stage: 2,
    pose: { yaw: 0, pitch: 0.34, roll: 0.1, follow: 0 },
    mood: 'sleepy',
  },
  {
    id: 'halo',
    label: 'Halo',
    note: 'Un anneau flotte au-dessus de la tête, caché derrière elle.',
    uniform: 'uHalo',
    stage: 3,
    pose: { yaw: 0, pitch: -0.06, roll: 0, follow: 0.6 },
    mood: 'serene',
  },
  {
    id: 'observing',
    label: 'Observation',
    note: 'Veille sur le travail de l’utilisateur : un faisceau lent tourne autour de la tête.',
    uniform: 'uWatch',
    stage: 3,
    pose: { yaw: 0, pitch: 0.03, roll: 0, follow: 0.9 },
    mood: 'neutral',
    follows: true,
  },
  {
    id: 'writing',
    label: 'Rédaction',
    note: 'Des lignes s’écrivent sur la poitrine, avec un curseur qui clignote.',
    uniform: 'uWrite',
    stage: 3,
    pose: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.2 },
    mood: 'focused',
  },
  {
    id: 'coding',
    label: 'Code',
    note: 'Des colonnes de signes tombent le long du corps.',
    uniform: 'uCode',
    stage: 3,
    pose: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.25 },
    mood: 'focused',
  },
  {
    id: 'loading',
    label: 'Chargement',
    note: 'Un arc de lumière court sur tout le contour de la figure.',
    uniform: 'uLoad',
    stage: 3,
    pose: { yaw: 0, pitch: 0.02, roll: 0, follow: 0.4 },
    mood: 'neutral',
  },
  {
    id: 'alert',
    label: 'Alerte',
    note: 'Des ondes partent de la poitrine et le contour clignote.',
    uniform: 'uAlert',
    stage: 3,
    pose: { yaw: 0, pitch: -0.06, roll: 0, follow: 0.5 },
    mood: 'surprised',
  },
  {
    id: 'success',
    label: 'Réussite',
    note: 'Une onde vive, des étincelles, des grains qui montent du crâne.',
    uniform: 'uWin',
    stage: 3,
    pose: { yaw: 0, pitch: -0.14, roll: 0.04, follow: 0.3 },
    mood: 'joy',
  },
  {
    id: 'offline',
    label: 'Hors ligne',
    note: 'Des lignes sautent, la figure s’affaisse et s’éteint.',
    uniform: 'uOff',
    stage: 3,
    pose: { yaw: 0, pitch: 0.22, roll: -0.08, follow: 0 },
    mood: 'sad',
  },
  {
    id: 'breathing',
    label: 'Respiration',
    note: 'Une onde lente part du ventre ; le buste se soulève à peine.',
    uniform: 'uCalm',
    stage: 3,
    pose: { yaw: 0, pitch: 0.03, roll: 0, follow: 0.4 },
    mood: 'serene',
    follows: true,
  },
];

export const STATE_IDS = STATE_DEFINITIONS.map((state) => state.id);

export function stateDefinition(id: ParticleAgentState): StateDefinition {
  return STATE_DEFINITIONS.find((state) => state.id === id) ?? STATE_DEFINITIONS[0];
}

/** Les états, dans l'ordre d'affichage, avec de quoi les présenter. */
export const PARTICLE_AGENT_STATES = STATE_DEFINITIONS.map(({ id, label, note }) => ({ id, label, note }));
