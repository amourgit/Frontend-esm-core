import { BUST_LIFT, frontSurface } from './particle-agent.bust';
import { clamp01, mulberry } from './particle-agent.math';
import type { Morphology } from './particle-agent.morphologies';

/*
 * Le visage : de petits nuages de particules posés sur le devant de la tête, sombres tant qu'aucune
 * humeur ne les appelle. Chaque trait est reconstruit sur le CPU à partir d'une EXPRESSION (des nombres), puis
 * suivi par les ressorts du moteur : un changement d'humeur est un mouvement de poussière, pas un saut.
 *
 * Unités : celles du buste (une hauteur de tête). Les traits sont dessinés de face, et la tête les emporte
 * dans toutes ses rotations.
 */

/* ───────────────────────────── Style du visage ───────────────────────────── */

export type EyeShape = 'almond' | 'round' | 'slit' | 'wide' | 'sleepy' | 'cat';
export type BrowStyle = 'none' | 'thin' | 'soft' | 'bold' | 'angular';
export type NoseStyle = 'none' | 'line' | 'bridge' | 'button' | 'pointed' | 'wide';

/** Ce qui ne change pas d'une humeur à l'autre : la forme des traits. */
export interface FaceStyle {
  eyeShape: EyeShape;
  /** Taille des yeux (1 : normale). */
  eyeSize: number;
  /** Écartement des yeux (1 : normal). */
  eyeSpacing: number;
  /** Décalage vertical des yeux. */
  eyeHeight: number;
  browStyle: BrowStyle;
  /** Décalage vertical des sourcils. */
  browHeight: number;
  noseStyle: NoseStyle;
  /** Longueur du nez (1 : normale). */
  noseLength: number;
  /** Largeur de la bouche (1 : normale). */
  mouthWidth: number;
  /** Décalage vertical de la bouche. */
  mouthHeight: number;
}

const BASE_FACE: FaceStyle = {
  eyeShape: 'almond',
  eyeSize: 1,
  eyeSpacing: 1,
  eyeHeight: 0,
  browStyle: 'thin',
  browHeight: 0,
  noseStyle: 'line',
  noseLength: 1,
  mouthWidth: 1,
  mouthHeight: 0,
};

export const FACE_PRESETS = {
  /** Yeux et bouche seulement : le visage le plus discret. */
  minimal: { ...BASE_FACE, browStyle: 'none', noseStyle: 'none' },
  classic: { ...BASE_FACE },
  /** Yeux ronds, sourcils doux, nez bouton. */
  soft: {
    ...BASE_FACE,
    eyeShape: 'round',
    eyeSize: 1.1,
    browStyle: 'soft',
    noseStyle: 'button',
    noseLength: 0.8,
    mouthWidth: 0.9,
  },
  /** Yeux de chat, sourcils anguleux, nez pointu. */
  sharp: {
    ...BASE_FACE,
    eyeShape: 'cat',
    eyeSpacing: 1.05,
    browStyle: 'angular',
    noseStyle: 'pointed',
    noseLength: 1.15,
  },
  /** Grands yeux, sourcils épais, nez large. */
  bold: { ...BASE_FACE, eyeShape: 'wide', eyeSize: 1.1, browStyle: 'bold', noseStyle: 'wide', mouthWidth: 1.15 },
  /** Paupières lourdes, nez effacé : calme. */
  serene: { ...BASE_FACE, eyeShape: 'sleepy', browStyle: 'thin', noseStyle: 'none', mouthWidth: 0.85 },
} satisfies Record<string, FaceStyle>;

export type FacePresetName = keyof typeof FACE_PRESETS;

export function resolveFace(input?: FacePresetName | Partial<FaceStyle>): FaceStyle {
  if (typeof input === 'string') return FACE_PRESETS[input] ?? FACE_PRESETS.classic;
  return { ...FACE_PRESETS.classic, ...input };
}

/* ───────────────────────────── Expression ───────────────────────────── */

/** Tout ce qu'une humeur règle. Les valeurs neutres sont celles de `NEUTRAL`. */
export interface Expression {
  /** Ouverture des yeux : 0 fermés, 1 normale, plus : écarquillés. */
  eyeOpen: number;
  /** Inclinaison des yeux, en radians : > 0 le coin extérieur monte (malice, colère), < 0 il descend (tristesse). */
  eyeTilt: number;
  /** Courbure des yeux : > 0 en arche (joie), < 0 en creux (fatigue). */
  eyeArch: number;
  /** Hauteur des sourcils. */
  browLift: number;
  /** Inclinaison des sourcils : > 0 le bout intérieur monte (inquiétude), < 0 il descend (colère). */
  browTilt: number;
  /** Courbure des sourcils. */
  browArch: number;
  /** Dissymétrie : > 0 lève le sourcil droit de l'image (scepticisme, curiosité). */
  browAsym: number;
  /** Bouche : > 0 sourire, < 0 moue. */
  mouthCurve: number;
  /** Ouverture de la bouche, 0 à 1. */
  mouthOpen: number;
  /** Largeur de la bouche (1 : normale). */
  mouthWidth: number;
  /** Sourire de travers : > 0 relève le coin droit de l'image. */
  mouthSkew: number;
  /** Joues rosies (lumière sur les joues), 0 à 1. */
  blush: number;
  /** Regard, de -1 à 1 : vers la droite / vers le haut de l'image. */
  gazeX: number;
  gazeY: number;
}

export const NEUTRAL: Expression = {
  eyeOpen: 1,
  eyeTilt: 0,
  eyeArch: 0,
  browLift: 0,
  browTilt: 0,
  browArch: 0,
  browAsym: 0,
  mouthCurve: 0.05,
  mouthOpen: 0,
  mouthWidth: 1,
  mouthSkew: 0,
  blush: 0,
  gazeX: 0,
  gazeY: 0,
};

export const EXPRESSION_KEYS = Object.keys(NEUTRAL) as Array<keyof Expression>;

/** Les humeurs : des écarts au neutre. */
export const MOODS = {
  neutral: {},
  happy: { eyeOpen: 0.85, eyeArch: 0.5, browLift: 0.01, mouthCurve: 0.65, mouthWidth: 1.1, blush: 0.25 },
  joy: {
    eyeOpen: 0.55,
    eyeArch: 1.1,
    browLift: 0.03,
    browArch: 0.3,
    mouthCurve: 1,
    mouthOpen: 0.45,
    mouthWidth: 1.25,
    blush: 0.5,
  },
  amused: { eyeOpen: 0.8, eyeTilt: 0.08, eyeArch: 0.25, browAsym: 0.6, mouthCurve: 0.45, mouthSkew: 0.7 },
  curious: { eyeOpen: 1.15, browLift: 0.03, browTilt: 0.1, browAsym: 0.8, mouthCurve: 0, mouthSkew: 0.3, gazeY: 0.25 },
  attentive: { eyeOpen: 1.15, browLift: 0.03, mouthCurve: 0.12 },
  surprised: { eyeOpen: 1.5, browLift: 0.06, browArch: 0.5, mouthCurve: 0, mouthOpen: 0.7, mouthWidth: 0.65 },
  sad: {
    eyeOpen: 0.75,
    eyeTilt: -0.14,
    browLift: -0.01,
    browTilt: 0.32,
    mouthCurve: -0.6,
    mouthWidth: 0.85,
    gazeY: -0.3,
  },
  worried: {
    eyeOpen: 1.05,
    eyeTilt: -0.1,
    browLift: 0.025,
    browTilt: 0.38,
    mouthCurve: -0.35,
    mouthOpen: 0.1,
    mouthWidth: 0.9,
  },
  angry: { eyeOpen: 0.8, eyeTilt: 0.2, browLift: -0.02, browTilt: -0.4, mouthCurve: -0.45 },
  determined: { eyeOpen: 0.9, eyeTilt: 0.1, browTilt: -0.22, mouthCurve: 0.1, mouthWidth: 0.95 },
  skeptical: { eyeOpen: 0.85, eyeTilt: 0.05, browTilt: -0.1, browAsym: 1, mouthCurve: -0.1, mouthSkew: -0.6 },
  sleepy: { eyeOpen: 0.25, eyeArch: -0.2, browLift: -0.01, mouthCurve: 0.05, mouthWidth: 0.8 },
  shy: {
    eyeOpen: 0.9,
    eyeTilt: -0.05,
    browTilt: 0.15,
    mouthCurve: 0.3,
    mouthWidth: 0.8,
    blush: 1,
    gazeX: -0.4,
    gazeY: -0.3,
  },
  focused: { eyeOpen: 0.75, eyeTilt: 0.06, browTilt: -0.12, mouthCurve: 0, mouthWidth: 0.9 },
  serene: { eyeOpen: 0.35, eyeArch: 0.6, mouthCurve: 0.35, mouthWidth: 0.9, blush: 0.1 },
  smug: { eyeOpen: 0.7, eyeTilt: 0.1, browAsym: 0.5, mouthCurve: 0.5, mouthSkew: 0.8 },
} satisfies Record<string, Partial<Expression>>;

export type MoodName = keyof typeof MOODS;

export const moodExpression = (mood: MoodName): Expression => ({ ...NEUTRAL, ...MOODS[mood] });

/* ───────────────────────────── Particules ───────────────────────────── */

/** `aKind` des particules de chaque trait (les yeux gardent le 1 d'origine ; 2 à 4 : anneaux, bras, mains). */
export const FACE_KIND = { eyes: 1, brows: 5, mouth: 6, nose: 7, cheeks: 8 } as const;

const BASE_COUNTS = { eyes: 2400, brows: 1200, mouth: 1600, nose: 800, cheeks: 1000 };
export type FaceCounts = typeof BASE_COUNTS;

export function faceCounts(density: number): FaceCounts {
  const k = Math.max(0.2, density);
  return {
    eyes: Math.round(BASE_COUNTS.eyes * k),
    brows: Math.round((BASE_COUNTS.brows * k) / 2) * 2,
    mouth: Math.round(BASE_COUNTS.mouth * k),
    nose: Math.round(BASE_COUNTS.nose * k),
    cheeks: Math.round((BASE_COUNTS.cheeks * k) / 2) * 2,
  };
}

export const faceTotal = (c: FaceCounts) => c.eyes + c.brows + c.mouth + c.nose + c.cheeks;

/** Formes d'yeux : exposant de l'amande, rapport hauteur/largeur, inclinaison de base, taille. */
const EYE_GEOM: Record<EyeShape, { exp: number; aspect: number; tilt: number; size: number }> = {
  almond: { exp: 0.7, aspect: 1, tilt: 0, size: 1 },
  round: { exp: 0.5, aspect: 2.3, tilt: 0, size: 0.85 },
  slit: { exp: 0.8, aspect: 0.55, tilt: 0, size: 1.1 },
  wide: { exp: 0.6, aspect: 1.6, tilt: 0, size: 1.12 },
  sleepy: { exp: 0.7, aspect: 0.75, tilt: -0.1, size: 1 },
  cat: { exp: 0.75, aspect: 0.95, tilt: 0.2, size: 1.1 },
};

/** Sourcils : épaisseur, longueur, arche, pointe (sourcil en toit), luminosité. */
const BROWS: Record<BrowStyle, { thick: number; len: number; arch: number; tent: number; gain: number }> = {
  none: { thick: 0, len: 1, arch: 0, tent: 0, gain: 0 },
  thin: { thick: 0.004, len: 1, arch: 0.012, tent: 0, gain: 0.5 },
  soft: { thick: 0.007, len: 1.05, arch: 0.02, tent: 0, gain: 0.45 },
  bold: { thick: 0.012, len: 1.12, arch: 0.008, tent: 0, gain: 0.55 },
  angular: { thick: 0.006, len: 1.12, arch: 0, tent: 0.03, gain: 0.55 },
};

/** Nez : part de grains sur la base, largeur, écart de l'arête, luminosité. */
const NOSES: Record<NoseStyle, { base: number; width: number; spread: number; length: number; gain: number }> = {
  none: { base: 0, width: 0, spread: 0, length: 0, gain: 0 },
  line: { base: 0.22, width: 0.022, spread: 0, length: 1, gain: 0.38 },
  bridge: { base: 0.4, width: 0.034, spread: 0.018, length: 1, gain: 0.38 },
  button: { base: 0.85, width: 0.028, spread: 0, length: 0.45, gain: 0.42 },
  pointed: { base: 0.3, width: 0.03, spread: 0.012, length: 1.1, gain: 0.4 },
  wide: { base: 0.65, width: 0.05, spread: 0, length: 0.7, gain: 0.42 },
};

/** La part de chaque particule qui ne change pas : sa place dans son trait. */
export interface FaceSeeds {
  counts: FaceCounts;
  /** `aKind` de chaque particule du visage. */
  kinds: Float32Array;
  a: Float32Array;
  b: Float32Array;
  /** Œil ou sourcil : +1 / -1. Nez : 1 pour un grain de la base. */
  side: Int8Array;
}

export function buildFaceSeeds(style: FaceStyle, counts: FaceCounts): FaceSeeds {
  const total = faceTotal(counts);
  const kinds = new Float32Array(total);
  const a = new Float32Array(total);
  const b = new Float32Array(total);
  const side = new Int8Array(total);
  const rand = mulberry(83);
  let at = 0;

  const geom = EYE_GEOM[style.eyeShape];
  for (let i = 0; i < counts.eyes; i++, at++) {
    kinds[at] = FACE_KIND.eyes;
    side[at] = i % 2 === 0 ? 1 : -1;
    // Un point dans une amande : pleine hauteur au milieu, fermée en pointe à chaque coin.
    let u = 0;
    let v = 0;
    do {
      u = rand() * 2 - 1;
      v = rand() * 2 - 1;
    } while (Math.abs(v) > (1 - u * u) ** geom.exp);
    a[at] = u;
    b[at] = v;
  }
  for (let i = 0; i < counts.brows; i++, at++) {
    kinds[at] = FACE_KIND.brows;
    side[at] = i % 2 === 0 ? 1 : -1;
    a[at] = rand();
    b[at] = rand() * 2 - 1;
  }
  for (let i = 0; i < counts.mouth; i++, at++) {
    kinds[at] = FACE_KIND.mouth;
    a[at] = rand() * 2 - 1;
    b[at] = rand();
  }
  const nose = NOSES[style.noseStyle];
  for (let i = 0; i < counts.nose; i++, at++) {
    kinds[at] = FACE_KIND.nose;
    side[at] = rand() < nose.base ? 1 : 0;
    a[at] = rand();
    b[at] = rand() * 2 - 1;
  }
  for (let i = 0; i < counts.cheeks; i++, at++) {
    kinds[at] = FACE_KIND.cheeks;
    side[at] = i % 2 === 0 ? 1 : -1;
    // Plus dense au centre de la joue.
    const r = Math.sqrt(-Math.log(1 - 0.92 * rand())) * 0.5;
    const t = rand() * Math.PI * 2;
    a[at] = r * Math.cos(t);
    b[at] = r * Math.sin(t);
  }
  return { counts, kinds, a, b, side };
}

/* ───────────────────────────── Géométrie ───────────────────────────── */

/** Boîte de l'œil de droite (l'autre en est le miroir) : x, y, demi-largeur, demi-hauteur. */
export function eyeBox(m: Morphology, style: FaceStyle): [number, number, number, number] {
  const g = EYE_GEOM[style.eyeShape];
  const size = g.size * style.eyeSize;
  return [
    m.headWidth * 0.405 * style.eyeSpacing,
    BUST_LIFT + 0.47 + style.eyeHeight,
    m.headWidth * 0.178 * size,
    0.02 * g.aspect * size,
  ];
}

/** Hauteur de la bouche. */
export const mouthY = (style: FaceStyle) => BUST_LIFT + 0.3 + style.mouthHeight;

/** Luminosité de chaque trait : sourcils, bouche, nez, joues. */
export function faceGains(style: FaceStyle, e: Expression): [number, number, number, number] {
  return [BROWS[style.browStyle].gain, 0.8, NOSES[style.noseStyle].gain, clamp01(e.blush) * 0.4];
}

/**
 * Place les particules du visage dans `pos` / `nor` (à partir du point `start`), pour une expression donnée.
 * À rappeler à chaque changement d'expression : quelques milliers de points, négligeable.
 */
export function placeFace(
  seeds: FaceSeeds,
  m: Morphology,
  style: FaceStyle,
  e: Expression,
  pos: Float32Array,
  nor: Float32Array,
  start: number,
) {
  const { counts, a, b, side } = seeds;
  const [ex, ey, hw, hh] = eyeBox(m, style);
  const geom = EYE_GEOM[style.eyeShape];
  const brow = BROWS[style.browStyle];
  const nose = NOSES[style.noseStyle];
  const my = mouthY(style);

  const put = (i: number, x: number, y: number, proud: number) => {
    const [p, n] = frontSurface(m, x, y, proud);
    pos.set(p, (start + i) * 3);
    nor.set(n, (start + i) * 3);
  };

  let at = 0;
  for (let k = 0; k < counts.eyes; k++, at++) {
    const u = a[at];
    const x = side[at] * (ex + u * hw);
    // Les coins extérieurs se relèvent un peu, comme sur un vrai visage ; l'expression les incline davantage.
    const y =
      ey + b[at] * hh + 0.012 * u * (hw / 0.066) + u * hw * (geom.tilt + e.eyeTilt) + e.eyeArch * 0.05 * (1 - u * u);
    put(at, x, y, 0.006);
  }

  const browInner = ex - hw * 1.25;
  const browOuter = ex + hw * 1.55 * brow.len;
  for (let k = 0; k < counts.brows; k++, at++) {
    const s = a[at];
    const right = side[at] > 0;
    const x = side[at] * (browInner + s * (browOuter - browInner));
    const lift = e.browLift + (right ? e.browAsym * 0.03 : -e.browAsym * 0.008);
    const arch = (brow.arch + e.browArch * 0.03) * (1 - (2 * s - 1) ** 2);
    const tent = -brow.tent * Math.abs(2 * s - 0.8);
    const y =
      ey +
      0.07 +
      style.browHeight +
      lift +
      (0.5 - s) * (browOuter - browInner) * e.browTilt +
      arch +
      tent +
      b[at] * brow.thick;
    put(at, x, y, 0.005);
  }

  const halfWidth = 0.095 * style.mouthWidth * e.mouthWidth;
  for (let k = 0; k < counts.mouth; k++, at++) {
    const u = a[at];
    const gap = e.mouthOpen * 0.05 * Math.max(0, 1 - u * u) ** 0.8 + 0.004;
    const centre = my + e.mouthCurve * 0.05 * (u * u - 0.45) + e.mouthSkew * 0.022 * u - e.mouthOpen * 0.012;
    put(at, u * halfWidth, centre + gap * (b[at] - 0.5), 0.005);
  }

  const noseTop = ey - 0.005;
  const noseLen = 0.13 * style.noseLength * nose.length;
  const noseBottom = noseTop - noseLen;
  for (let k = 0; k < counts.nose; k++, at++) {
    if (side[at] === 1) {
      // La base : un petit arc, plus large aux narines.
      const x = b[at] * nose.width;
      put(at, x, noseBottom + 0.012 * (x / (nose.width || 1)) ** 2, 0.03);
    } else {
      const u = a[at];
      // L'arête : une ligne, ou deux traits qui s'écartent vers la base.
      const x = Math.sign(b[at] || 1) * nose.spread * u + b[at] * 0.003;
      put(at, x, noseTop - u * noseLen, 0.02 + 0.01 * u);
    }
  }

  const cheekY = ey - 0.09;
  for (let k = 0; k < counts.cheeks; k++, at++) {
    put(at, side[at] * (ex + 0.035) + a[at] * 0.06, cheekY + b[at] * 0.04, 0.004);
  }
}
