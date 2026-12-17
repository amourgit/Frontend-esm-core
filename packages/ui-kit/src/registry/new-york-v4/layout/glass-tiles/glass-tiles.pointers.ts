/**
 * Réactions au pointeur (et au clic / toucher) :
 * - `float pointerLight(vec2 p)` ajoute de la lumière derrière le verre ;
 * - `void pointerTile(Cell c, inout float gap, inout float bevel, inout float refraction)` déforme les tuiles ;
 * - `float pointerDim(vec2 p)` multiplie la couleur finale.
 */
const POINTER = 'vec2 pointerPos(){ return vec2(uMouse.x * uRes.x / uRes.y, uMouse.y); }';
const NO_LIGHT = 'float pointerLight(vec2 p){ return 0.0; }';
const NO_TILE = 'void pointerTile(Cell c, inout float gap, inout float bevel, inout float refraction){}';
const NO_DIM = 'float pointerDim(vec2 p){ return 1.0; }';
const LAMP = /* glsl */ `
float pointerLight(vec2 p){
  vec2 d = p - pointerPos();
  return exp(-dot(d, d) / (uPointerRadius * uPointerRadius)) * uPointerStrength * uPointer;
}`;
const NEAR =
  'float near(vec2 p){ vec2 d = p - pointerPos(); return exp(-dot(d, d) / (uPointerRadius * uPointerRadius * 4.0)) * uPointer * uPointerStrength; }';

export const GLASS_TILES_POINTERS = {
  lamp: [POINTER, LAMP, NO_TILE, NO_DIM].join('\n'),
  ripple: [
    POINTER,
    `float pointerLight(vec2 p){
  float r = length(p - vec2(uClick.x * uRes.x / uRes.y, uClick.y)) - uClick.z * 0.7;
  vec2 d = p - pointerPos();
  return exp(-pow(r / 0.06, 2.0)) * exp(-uClick.z * 1.2) * 1.6 * uPointerStrength
    + exp(-dot(d, d) / (uPointerRadius * uPointerRadius * 0.4)) * 0.4 * uPointer;
}`,
    NO_TILE,
    NO_DIM,
  ].join('\n'),
  lens: [
    POINTER,
    NO_LIGHT,
    NEAR,
    `void pointerTile(Cell c, inout float gap, inout float bevel, inout float refraction){
  float k = near(c.centre); bevel = mix(bevel, 0.98, min(k, 1.0)); refraction += k * 0.8;
}`,
    NO_DIM,
  ].join('\n'),
  press: [
    POINTER,
    LAMP,
    NEAR,
    'void pointerTile(Cell c, inout float gap, inout float bevel, inout float refraction){ gap += near(c.centre) * 0.16; }',
    NO_DIM,
  ].join('\n'),
  spotlight: [
    POINTER,
    LAMP,
    NO_TILE,
    `float pointerDim(vec2 p){
  vec2 d = p - pointerPos();
  return mix(1.0, 0.2 + 0.8 * exp(-dot(d, d) / (uPointerRadius * uPointerRadius * 8.0)), uPointer);
}`,
  ].join('\n'),
  none: [NO_LIGHT, NO_TILE, NO_DIM].join('\n'),
} as const;
