import type React from 'react';
import type { ParticleAgentMood } from './particle-agent.expression';
import type { Expression, FacePresetName, FaceStyle } from './particle-agent.face';
import type { MorphologyName, Morphology } from './particle-agent.morphologies';
import type { PARTICLE_AGENT_PRESETS } from './particle-agent.presets';
import type { ParticleAgentState } from './particle-agent.states';

export type { ParticleAgentState } from './particle-agent.states';
export type { ParticleAgentMood } from './particle-agent.expression';

export type ParticleAgentPreset = keyof typeof PARTICLE_AGENT_PRESETS;
/** Quel anneau l'état `halo` dessine. */
export type ParticleAgentHaloStyle = 'band' | 'disc' | 'comet' | 'crown';

/** Où est le pointeur, en pixels de la fenêtre, et s'il compte. */
export interface PointerState {
  x: number;
  y: number;
  on: boolean;
}

/** La forme de la bouche quand la page dit de vraies paroles : ouverture 0..1, largeur (1 neutre, moins pour o/u, plus pour e/i). */
export interface MouthShape {
  open: number;
  wide: number;
}

/**
 * Où la figure se tient, quelle taille elle a, et ce que font ses bras.
 *
 * TOUTES LES POSITIONS SONT EN PIXELS CSS DU CANVAS. Le moteur les convertit à chaque image : une page peut viser une
 * main sur un élément en le mesurant. Les poids vont de 0 à 1 et sont à adoucir par la page : le moteur dessine
 * exactement ce qu'on lui donne. Les bras portent le nom du côté de l'écran où ils sont : `r` à droite du
 * spectateur, `l` à gauche.
 *
 * Champs par bras (préfixe `r` ou `l`) :
 *   Reach    0 pendant le long du corps, 1 main en (Hx, Hy)
 *   Bend     de combien le coude s'écarte, en fraction de la longueur du bras
 *   Line     0..1 : les grains de la main s'étirent en ligne jusqu'à (Ex, Ey)
 *   Ring     0..1 : ils entourent le rectangle Rect{L,T,R,B}, depuis le milieu de son côté gauche
 *   Dust     0..1 : certains s'échappent de la main et s'effacent
 *   Warm     0..1 : les grains de la main passent de l'encre à l'accent
 *   Occlude  0..1 : le bras est aussi caché derrière le rectangle `occ`
 */
export interface ParticleAgentRig {
  /** Le centre de la figure, et la taille d'une unité (une tête) en pixels. */
  x: number;
  y: number;
  u: number;
  /** Rotation supplémentaire de la tête, en radians, en plus de la pose de l'état. */
  yaw: number;
  pitch: number;
  roll: number;
  /** Un rectangle DERRIÈRE lequel se tient la figure : le buste n'y est pas dessiné tant que `occOn` vaut 1. */
  occL: number;
  occT: number;
  occR: number;
  occB: number;
  occOn: number;
  occInset: number;
  /**
   * L'ÉTREINTE. À `hug` 1, le torse s'est versé autour du rectangle `hug{L,T,R,B}` en cadre de poussière, qui pousse
   * depuis le milieu du haut ; posez la ligne de coupe de la figure (`HUG_CUT` unités sous son centre) sur le bord
   * haut du rectangle et elle repose sur ce qu'elle tient. `hugScan` trace une ligne à `hugScanY` ; `hugFlow` 0 fige
   * le cadre, 1 le fait couler ; `hugRad` est le rayon de ses coins, en pixels.
   */
  hug: number;
  hugL: number;
  hugT: number;
  hugR: number;
  hugB: number;
  hugScan: number;
  hugScanY: number;
  hugFlow: number;
  hugRad: number;
  rReach: number;
  rHx: number;
  rHy: number;
  rBend: number;
  rEx: number;
  rEy: number;
  rLine: number;
  rRing: number;
  rRectL: number;
  rRectT: number;
  rRectR: number;
  rRectB: number;
  rDust: number;
  rWarm: number;
  rOcclude: number;
  lReach: number;
  lHx: number;
  lHy: number;
  lBend: number;
  lEx: number;
  lEy: number;
  lLine: number;
  lRing: number;
  lRectL: number;
  lRectT: number;
  lRectR: number;
  lRectB: number;
  lDust: number;
  lWarm: number;
  lOcclude: number;
}

/** Ce qu'un preset peut fixer. Toute prop explicite l'emporte sur le preset. */
export interface ParticleAgentSettings {
  /** Humeur du visage : `none` (sans visage, comme à l'origine), `auto` (suit l'état) ou une humeur fixe. */
  mood: ParticleAgentMood;
  /** Retouche l'humeur, trait par trait. */
  expression?: Partial<Expression>;
  /** Proportions du buste : un nom, ou des valeurs posées sur `standard`. */
  morphology: MorphologyName | Partial<Morphology>;
  /** Forme des traits du visage : un nom, ou des valeurs. */
  face: FacePresetName | Partial<FaceStyle>;
  /** Anneau de l'état `halo`. */
  haloStyle: ParticleAgentHaloStyle;
  /** La tête suit le curseur : au repos seulement (`true`), dans tous les états (`'always'`), jamais. */
  followCursor: boolean | 'always';
  /** Zone qui écoute le pointeur : le composant, ou toute la fenêtre (figure dans un fond de page). */
  pointerScope: 'surface' | 'window';
  /** Nombre de particules : 1 normal, moins pour les petits écrans, plus pour une grande figure. */
  density: number;
  /** Taille des grains (1 : normale). */
  grain: number;
  /** Éclat général (1 : normal). */
  intensity: number;
  /** Vitesse de l'animation (1 : normale). */
  speed: number;
  /** Part de la hauteur du composant que prend la figure. */
  scale: number;
  /** Où se tient le centre de la figure dans le composant, de 0 à 1 (0.5, 0.5 : au milieu). */
  anchor: { x: number; y: number };
  /** Couleur des grains : toute couleur CSS, `var(--x)` comprise. Défaut : `--foreground`. */
  ink?: string;
  /** Couleur d'accent (mains, alertes, réussite). Défaut : `--primary`. */
  accent?: string;
}

export interface ParticleAgentProps extends Partial<ParticleAgentSettings> {
  /** Ce que fait l'agent. Un changement se fond dans le précédent. Défaut `idle`. */
  state?: ParticleAgentState;
  /** Point de départ nommé : une figure complète (morphologie, visage, humeur…). */
  preset?: ParticleAgentPreset;
  /** Volume 0..1 pour l'état `voice` (un micro, par exemple). Sans lui, l'état joue une voix inventée. */
  level?: number;
  /** La bouche de l'état `speaking` quand la page dit de vraies paroles. Lue à chaque image. */
  mouth?: { readonly current: MouthShape | null };
  /** Où la figure se tient et ce que font ses bras. Remplace `scale` et `anchor` ; lu à chaque image. */
  rig?: { readonly current: ParticleAgentRig | null };
  /** Fige l'image courante. */
  paused?: boolean;
  /** `reduced` impose des images fixes. `full` anime, sauf si le système demande moins de mouvement. */
  motion?: 'full' | 'reduced';
  /** Étiquette lue par les lecteurs d'écran. Sans elle, la figure est décorative. */
  label?: string;
  /** Appelé si WebGL est indisponible. */
  onError?: (message: string) => void;
  /** Taille et place : « h-[600px] w-full », « fixed inset-0 »… La figure prend `scale` de sa hauteur. */
  className?: string;
  style?: React.CSSProperties;
}

/** Ce que la figure laisse piloter de l'extérieur, par `ref`. */
export interface ParticleAgentHandle {
  /** Envoie un anneau de lumière depuis le visage. `strength` 1 est une frappe de touche. */
  ripple(strength?: number): void;
  /** Décolle toutes les particules de la surface ; les ressorts les ramènent. */
  pulse(): void;
}
