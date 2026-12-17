/**
 * Matières du verre :
 * - `vec2 materialDistort(Cell c, vec2 look)` déplace le point échantillonné derrière la tuile ;
 * - `vec3 materialShade(Cell c, vec2 look, vec2 g, float edge, float boost)` rend (face, bord, reflet).
 *
 * `FACE_SPREAD` règle la netteté de la face, `glassLight` est la lumière complète (source + halos + pointeur).
 */
const FROSTED_SHADE = /* glsl */ `
vec3 materialShade(Cell c, vec2 look, vec2 g, float edge, float boost){
  float L = glassLight(materialDistort(c, look)) * boost;
  float face = glassLight(c.centre + c.basis * (c.q * c.ext) * FACE_SPREAD) * uFrost * boost;
  float rim = L * pow(edge, 1.5) * 3.2 * uRim;
  return vec3(face, rim, pow(edge, 8.0) * 0.08);
}`;

const IDENTITY = 'vec2 materialDistort(Cell c, vec2 look){ return look; }';

export const GLASS_TILES_MATERIALS = {
  frosted: `#define FACE_SPREAD 0.64\n${IDENTITY}${FROSTED_SHADE}`,
  clear: `${IDENTITY}
vec3 materialShade(Cell c, vec2 look, vec2 g, float edge, float boost){
  float L = glassLight(look) * boost;
  float sheen = pow(max(0.0, dot(g, normalize(vec2(-0.6, 0.8)))), 6.0) * pow(edge, 3.0) * 0.5;
  return vec3(L * uFrost * 1.6, L * pow(edge, 2.0) * 2.0 * uRim, sheen + pow(edge, 8.0) * 0.12);
}`,
  reeded: `#define FACE_SPREAD 0.64
vec2 materialDistort(Cell c, vec2 look){ return look + c.basis * vec2(sin(c.q.x * uRibs * 3.14159265) * c.ext.x * 0.5, 0.0); }
vec3 materialShade(Cell c, vec2 look, vec2 g, float edge, float boost){
  float L = glassLight(materialDistort(c, look)) * boost;
  float rib = 0.5 + 0.5 * cos(c.q.x * uRibs * 6.2831853);
  return vec3(L * uFrost * (0.6 + rib), L * pow(edge, 1.5) * 2.2 * uRim, rib * 0.025);
}`,
  hammered: `#define FACE_SPREAD 0.64
vec2 materialDistort(Cell c, vec2 look){
  vec2 u = c.q * 4.0 + c.id * 3.1;
  return look + (vec2(noise(u), noise(u + 9.2)) - 0.5) * c.ext * 0.7;
}${FROSTED_SHADE}`,
  prismatic: `#define FACE_SPREAD 0.64\n#define PRISMATIC\n${IDENTITY}${FROSTED_SHADE}`,
  neon: `${IDENTITY}
vec3 materialShade(Cell c, vec2 look, vec2 g, float edge, float boost){
  float L = glassLight(c.centre) * boost;
  float line = exp(-pow((edge - 0.82) / 0.07, 2.0));
  return vec3(L * uFrost * 0.25, line * (0.18 + L * 1.6) * uRim, 0.0);
}`,
} as const;
