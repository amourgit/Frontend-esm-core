/** Formes des tuiles : `float tileShape(vec2 q)` vaut 1 sur le bord de la tuile. */
export const GLASS_TILES_SHAPES = {
  rounded: /* glsl */ `
float tileShape(vec2 q){
  float n = mix(24.0, 2.0, uRoundness);
  vec2 a = abs(q) + 1e-4;
  return pow(pow(a.x, n) + pow(a.y, n), 1.0 / n);
}`,
  square: /* glsl */ `float tileShape(vec2 q){ return max(abs(q.x), abs(q.y)); }`,
  circle: /* glsl */ `float tileShape(vec2 q){ return length(q); }`,
  diamond: /* glsl */ `float tileShape(vec2 q){ return (abs(q.x) + abs(q.y)) * 0.8; }`,
  hexagon: /* glsl */ `float tileShape(vec2 q){ vec2 a = abs(q); return max(a.x, a.x * 0.5 + a.y * 0.8660254); }`,
  octagon: /* glsl */ `float tileShape(vec2 q){ vec2 a = abs(q); return max(max(a.x, a.y), (a.x + a.y) * 0.7071068); }`,
  capsule: /* glsl */ `float tileShape(vec2 q){ vec2 a = abs(q); return max(a.x, length(vec2(a.x, max(a.y - 0.5, 0.0) * 2.0))); }`,
  arch: /* glsl */ `float tileShape(vec2 q){ return q.y > 0.0 ? length(q) : max(abs(q.x), -q.y); }`,
} as const;
