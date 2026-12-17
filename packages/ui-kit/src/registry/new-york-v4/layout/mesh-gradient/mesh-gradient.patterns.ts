/**
 * Motifs : `vec3 meshPattern(vec2 p)`, `p` centré (hauteur = 1). `ramp(v)` parcourt les couleurs
 * de la première (0) à la dernière (1), avec `softness` et `proportion`.
 */
export const MESH_GRADIENT_PATTERNS = {
  /** Champs de couleur tordus, sur une forme de base (`shape`). */
  warp: /* glsl */ `
vec3 meshPattern(vec2 p){ return ramp(meshShape(p / max(uShapeScale, 0.01) * 0.6)); }`,
  /** Points de couleur dérivants, mélangés par distance. */
  mesh: /* glsl */ `
vec3 meshPattern(vec2 p){
  vec3 sum = vec3(0.0); float total = 0.0;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    if (fi >= max(uPoints, 2.0)) break;
    vec2 c = 0.6 * vec2(sin(uTime * (0.21 + 0.037 * fi) + fi * 2.4 + uSeed), cos(uTime * (0.17 + 0.041 * fi) + fi * 1.9 + uSeed * 1.3));
    float w = 1.0 / pow(length(p - c) + 0.02, mix(9.0, 2.5, clamp(uSoftness, 0.0, 1.0)));
    sum += colorAt(mod(fi, uColorCount)) * w; total += w;
  }
  return sum / total;
}`,
  /** Déformation de domaine : encre, fumée, marbre. */
  liquid: /* glsl */ `
vec3 meshPattern(vec2 p){
  float t = uTime * 0.08;
  vec2 q = vec2(fbm(p * 1.6 + t + uSeed), fbm(p * 1.6 - t + 5.2));
  vec2 r = vec2(fbm(p * 1.6 + q * 2.0 + vec2(1.7, 9.2) + t), fbm(p * 1.6 + q * 2.0 + vec2(8.3, 2.8) - t));
  return ramp(smoothstep(0.25, 0.75, fbm(p * 1.6 + r * 1.8)));
}`,
  /** Voiles verticaux. */
  aurora: /* glsl */ `
vec3 meshPattern(vec2 p){
  float t = uTime * 0.1;
  float x = p.x * 2.2 + fbm(vec2(p.y * 1.2, t)) * 1.6;
  float curtain = fbm(vec2(x + uSeed, t)) * smoothstep(-0.75, 0.35, p.y + 0.25 * fbm(vec2(x * 1.5, t + 4.0)));
  return ramp(smoothstep(0.1, 0.7, curtain));
}`,
  /** Balayage angulaire. */
  conic: /* glsl */ `
vec3 meshPattern(vec2 p){
  float a = atan(p.y, p.x) / 6.2831853 + uTime * 0.04 + length(p) * uSwirl * 0.4;
  return ramp(abs(fract(a) * 2.0 - 1.0));
}`,
  /** Ondes concentriques. */
  rings: /* glsl */ `
vec3 meshPattern(vec2 p){
  return ramp(0.5 + 0.5 * sin(length(p) / max(uShapeScale, 0.01) * 4.0 - uTime * 0.8));
}`,
  /** Bandes ondulantes empilées. */
  bands: /* glsl */ `
vec3 meshPattern(vec2 p){
  float wave = 0.12 * sin(p.x * 3.0 + uTime * 0.6) + 0.07 * sin(p.x * 7.0 - uTime * 0.4 + uSeed);
  float v = clamp((p.y + wave) / max(uShapeScale * 2.0, 0.01) + 0.5, 0.0, 1.0);
  return ramp(v);
}`,
  /** Cellules de Voronoï mouvantes. */
  cells: /* glsl */ `
vec3 meshPattern(vec2 p){
  vec2 u = p / max(uShapeScale * 0.5, 0.02), i = floor(u), f = fract(u);
  float best = 8.0, tone = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)), id = i + g;
    vec2 o = 0.5 + 0.4 * sin(uTime * 0.4 + 6.2831853 * vec2(hash(id + uSeed), hash(id + 7.3)));
    float d = length(g + o - f);
    float w = step(d, best);
    best = mix(best, d, w); tone = mix(tone, hash(id + 2.1), w);
  }
  return ramp(clamp(tone + (best - 0.5) * uSoftness * 0.5, 0.0, 1.0));
}`,
} as const;

/** Formes de base du motif `warp` : `float meshShape(vec2 p)` rend 0..1. */
export const MESH_GRADIENT_SHAPES = {
  edge: /* glsl */ `float meshShape(vec2 p){ return smoothstep(-0.7, 0.7, p.y + 0.15 * sin(p.x * 2.0 + uTime * 0.3)); }`,
  wave: /* glsl */ `float meshShape(vec2 p){ return 0.5 + 0.5 * sin(p.y * 4.0 + 1.4 * sin(p.x * 3.0 + uTime * 0.4)); }`,
  circle: /* glsl */ `float meshShape(vec2 p){ return smoothstep(0.1, 1.0, length(p)); }`,
  stripes: /* glsl */ `float meshShape(vec2 p){ return 0.5 + 0.5 * sin(p.x * 7.0); }`,
  checks: /* glsl */ `float meshShape(vec2 p){ return 0.5 + 0.5 * sin(p.x * 5.0) * sin(p.y * 5.0); }`,
} as const;
