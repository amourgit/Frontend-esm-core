/**
 * Morphologies : les proportions du buste, en hauteurs de tête (le menton est à y = 0, le sommet du crâne à y = 1).
 *
 * La hauteur de la tête est fixe : une morphologie change les largeurs, le cou, la pente des épaules, jamais
 * l'échelle de la figure. Ainsi chaque état, chaque humeur et le visage se posent sur n'importe laquelle.
 */
export interface Morphology {
  /** Demi-largeur du crâne (0.37 : l'œuf d'origine). */
  headWidth: number;
  /** Demi-profondeur du crâne. */
  headDepth: number;
  /** Œuf : > 0, plus large en haut qu'au menton. */
  headTaper: number;
  /** Mâchoire : > 0 carrée, < 0 effilée. */
  jaw: number;
  /** > 0 carre le crâne (0 : ellipse). */
  headSquare: number;
  /** Demi-largeur du cou. */
  neckWidth: number;
  /** Hauteur où les épaules quittent le cou (plus bas = cou plus long). */
  collar: number;
  /** Demi-largeur des épaules. */
  shoulderWidth: number;
  /** Vitesse d'élargissement de l'épaule : fort = épaule haute et plate, faible = tombante. */
  shoulderSlope: number;
  /** > 0 carre les épaules (0 : ellipse). */
  shoulderSquare: number;
  /** Profondeur du torse. */
  chestDepth: number;
  /** Avancée de la tête devant la colonne. */
  posture: number;
}

export const MORPHOLOGIES = {
  /** La figure d'origine. */
  standard: {
    headWidth: 0.37,
    headDepth: 0.42,
    headTaper: 0.3,
    jaw: 0,
    headSquare: 0,
    neckWidth: 0.16,
    collar: -0.1,
    shoulderWidth: 1,
    shoulderSlope: 1.9,
    shoulderSquare: 0.6,
    chestDepth: 0.14,
    posture: 0.07,
  },
  /** Fine : tête étroite, cou long, épaules étroites. */
  slender: {
    headWidth: 0.33,
    headDepth: 0.4,
    headTaper: 0.34,
    jaw: -0.25,
    headSquare: 0,
    neckWidth: 0.12,
    collar: -0.16,
    shoulderWidth: 0.82,
    shoulderSlope: 1.5,
    shoulderSquare: 0.45,
    chestDepth: 0.1,
    posture: 0.08,
  },
  /** Large : tête large, cou épais, épaules hautes. */
  broad: {
    headWidth: 0.41,
    headDepth: 0.44,
    headTaper: 0.2,
    jaw: 0.25,
    headSquare: 0.2,
    neckWidth: 0.21,
    collar: -0.06,
    shoulderWidth: 1.22,
    shoulderSlope: 2.4,
    shoulderSquare: 0.9,
    chestDepth: 0.2,
    posture: 0.05,
  },
  /** Menue : grosse tête ronde, cou court, petites épaules. */
  compact: {
    headWidth: 0.42,
    headDepth: 0.45,
    headTaper: 0.12,
    jaw: -0.1,
    headSquare: 0,
    neckWidth: 0.13,
    collar: -0.02,
    shoulderWidth: 0.66,
    shoulderSlope: 1.6,
    shoulderSquare: 0.4,
    chestDepth: 0.12,
    posture: 0.06,
  },
  /** Élancée : cou très long, épaules tombantes. */
  elegant: {
    headWidth: 0.335,
    headDepth: 0.38,
    headTaper: 0.3,
    jaw: -0.35,
    headSquare: 0,
    neckWidth: 0.1,
    collar: -0.22,
    shoulderWidth: 0.88,
    shoulderSlope: 1,
    shoulderSquare: 0.3,
    chestDepth: 0.09,
    posture: 0.1,
  },
  /** Robuste : mâchoire carrée, cou de taureau, épaules plates. */
  sturdy: {
    headWidth: 0.4,
    headDepth: 0.44,
    headTaper: 0.15,
    jaw: 0.45,
    headSquare: 0.5,
    neckWidth: 0.24,
    collar: -0.04,
    shoulderWidth: 1.15,
    shoulderSlope: 3.2,
    shoulderSquare: 1.1,
    chestDepth: 0.22,
    posture: 0.04,
  },
  /** Ronde : tête ronde, épaules douces. */
  round: {
    headWidth: 0.43,
    headDepth: 0.45,
    headTaper: 0,
    jaw: -0.05,
    headSquare: 0,
    neckWidth: 0.17,
    collar: -0.08,
    shoulderWidth: 0.9,
    shoulderSlope: 1.7,
    shoulderSquare: 0.2,
    chestDepth: 0.16,
    posture: 0.06,
  },
  /** Anguleuse : facettes, carrures nettes — un automate. */
  angular: {
    headWidth: 0.36,
    headDepth: 0.4,
    headTaper: 0.1,
    jaw: 0.3,
    headSquare: 1.2,
    neckWidth: 0.15,
    collar: -0.12,
    shoulderWidth: 1.05,
    shoulderSlope: 2.6,
    shoulderSquare: 1.3,
    chestDepth: 0.1,
    posture: 0.05,
  },
} satisfies Record<string, Morphology>;

export type MorphologyName = keyof typeof MORPHOLOGIES;

/** Un nom, ou des valeurs (partielles) posées sur `standard`. */
export function resolveMorphology(input?: MorphologyName | Partial<Morphology>): Morphology {
  if (typeof input === 'string') return MORPHOLOGIES[input] ?? MORPHOLOGIES.standard;
  return { ...MORPHOLOGIES.standard, ...input };
}
