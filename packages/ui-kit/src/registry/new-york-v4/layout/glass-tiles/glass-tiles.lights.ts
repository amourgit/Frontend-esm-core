/** Lumières derrière le verre : `float sourceLight(vec2 p)`, `p` en hauteurs d'écran. */
export const GLASS_TILES_LIGHTS = {
  beams: /* glsl */ `
float sourceLight(vec2 p){
  float t = uTime, v = 0.0;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    if (fi >= uBeamCount) break;
    float y = 0.5 + 0.32 * sin(p.x * (0.9 + fi * 0.35) + t * (0.21 + fi * 0.07) + fi * 2.1) + 0.12 * sin(p.x * 2.7 - t * 0.3 + fi);
    v += exp(-pow((p.y - y) / uBeamWidth, 2.0)) * max(0.3, 1.0 - fi * 0.18);
  }
  return v;
}`,
  aurora: /* glsl */ `
float sourceLight(vec2 p){
  float t = uTime * 0.12;
  float curtain = fbm(vec2(p.x * 3.0 + fbm(vec2(p.y * 1.5, t)) * 1.8, t));
  return smoothstep(0.42, 0.82, curtain) * smoothstep(0.0, 0.7, p.y) * 1.4;
}`,
  orbs: /* glsl */ `
float sourceLight(vec2 p){
  float v = 0.0, aspect = uRes.x / uRes.y;
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    if (fi >= uBeamCount) break;
    vec2 c = vec2(aspect * (0.5 + 0.45 * sin(uTime * (0.17 + fi * 0.03) + fi * 2.4)), 0.5 + 0.4 * cos(uTime * (0.13 + fi * 0.02) + fi * 1.7));
    v += smoothstep(uBeamWidth * 8.0, 0.0, length(p - c));
  }
  return v;
}`,
  rain: /* glsl */ `
float sourceLight(vec2 p){
  float n = uBeamCount * 8.0, x = floor(p.x * n);
  float head = fract(p.y + uTime * (0.18 + hash(vec2(x, 1.0)) * 0.3) + hash(vec2(x, 2.0)));
  return pow(head, 7.0) * smoothstep(0.5, 0.1, abs(fract(p.x * n) - 0.5)) * 1.8;
}`,
  pulse: /* glsl */ `
float sourceLight(vec2 p){
  float r = length(p - vec2(0.5 * uRes.x / uRes.y, 0.5));
  float w = fract(r * uBeamCount - uTime * 0.25);
  return exp(-pow((w - 0.5) / (uBeamWidth * 5.0), 2.0)) * exp(-r * 0.7) * 1.4;
}`,
  scan: /* glsl */ `
float sourceLight(vec2 p){
  float aspect = uRes.x / uRes.y;
  float x = aspect * (0.5 + 0.55 * sin(uTime * 0.35));
  float y = 0.5 + 0.55 * cos(uTime * 0.27);
  return exp(-pow((p.x - x) / (uBeamWidth * 4.0), 2.0)) + 0.6 * exp(-pow((p.y - y) / (uBeamWidth * 2.0), 2.0));
}`,
  plasma: /* glsl */ `
float sourceLight(vec2 p){
  float t = uTime * 0.35;
  float v = sin(p.x * 3.0 + t) + sin(p.y * 4.0 - t * 1.3) + sin((p.x + p.y) * 2.5 + t * 0.7) + sin(length(p - 0.5) * 6.0 - t);
  return smoothstep(0.2, 3.0, v) * 1.4;
}`,
  caustics: /* glsl */ `
float sourceLight(vec2 p){
  vec2 u = p * uBeamCount;
  float t = uTime * 0.18;
  float a = noise(u + vec2(t, -t) + noise(u * 1.7 - t)), b = noise(u * 1.3 - vec2(t) + 5.2);
  return pow(1.0 - abs(a - b), 9.0) * 1.1;
}`,
  none: /* glsl */ `float sourceLight(vec2 p){ return 0.0; }`,
} as const;
