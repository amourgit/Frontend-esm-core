/** Mouvement d'ensemble : `vec2 meshMotion(vec2 p)`. Le motif garde sa propre animation. */
export const MESH_GRADIENT_MOTIONS = {
  flow: 'vec2 meshMotion(vec2 p){ return p; }',
  spin: 'vec2 meshMotion(vec2 p){ return rot(uTime * 0.08) * p; }',
  breathe: 'vec2 meshMotion(vec2 p){ return p * (1.0 + 0.12 * sin(uTime * 0.6)); }',
  pan: 'vec2 meshMotion(vec2 p){ return p + vec2(uTime * 0.04, sin(uTime * 0.2) * 0.1); }',
  sway: 'vec2 meshMotion(vec2 p){ return rot(0.25 * sin(uTime * 0.35)) * p; }',
} as const;

/**
 * Réactions au pointeur : `vec2 meshPointer(vec2 p, vec2 m, float k)` déforme le motif (`m` = pointeur,
 * `k` = force locale), `float meshGlow(vec2 p, vec2 m, float k)` l'éclaircit.
 */
const reaction = (warp: string, glow = '0.0') =>
  `vec2 meshPointer(vec2 p, vec2 m, float k){ return ${warp}; }\nfloat meshGlow(vec2 p, vec2 m, float k){ return ${glow}; }`;

export const MESH_GRADIENT_POINTERS = {
  none: reaction('p'),
  attract: reaction('p + (p - m) * k * 0.7'),
  repel: reaction('p - (p - m) * k * 0.6'),
  swirl: reaction('m + rot(k * 3.0) * (p - m)'),
  glow: reaction('p', 'k * 0.35'),
  ripple: reaction(
    'p + normalize(p - vec2((uClick.x - 0.5) * uRes.x / uRes.y, uClick.y - 0.5) + 1e-4) * sin((length(p - vec2((uClick.x - 0.5) * uRes.x / uRes.y, uClick.y - 0.5)) - uClick.z * 0.7) * 30.0) * exp(-uClick.z * 2.0) * 0.05',
  ),
} as const;
