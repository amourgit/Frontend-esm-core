/** Préambule commun : précision, uniforms fournis par le moteur et fonctions de bruit. */
export const SHADER_PREAMBLE = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;       // taille du canvas (px)
uniform float uTime;     // temps d'animation (s), multiplié par speed
uniform float uElapsed;  // secondes depuis le montage (effets d'entrée)
uniform float uPixelRatio;
uniform vec2 uMouse;     // pointeur, 0..1, origine en bas à gauche
uniform float uPointer;  // présence du pointeur, 0..1
uniform vec3 uClick;     // dernier clic : x, y (0..1), âge (s)

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
// Le mode se lit sur la luminance de --background : aucun drapeau clair/sombre à transmettre.
bool isLightBase(vec3 base){ return dot(base, vec3(0.299, 0.587, 0.114)) > 0.5; }
float themePresence(vec3 base, vec2 presence){ return isLightBase(base) ? presence.x : presence.y; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
`;
