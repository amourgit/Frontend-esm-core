import { SHADER_PREAMBLE } from '../shader-surface/shader-glsl';

const HEAD = /* glsl */ `
uniform vec3 uColors[8];
uniform float uColorCount, uDistortion, uSwirl, uSwirlIterations, uSoftness, uProportion, uShapeScale;
uniform float uScale, uRotation, uPoints, uSeed, uPointerRadius, uPointerStrength;
uniform float uGrain, uVignette, uReeded, uPixelate, uHalftone, uContours, uPosterize, uScanlines;
uniform vec2 uOffset, uPresence;
uniform vec3 uBase, uForeground;

vec3 colorAt(float index){
  vec3 c = uColors[0];
  for (int i = 1; i < 8; i++) if (abs(float(i) - index) < 0.5) c = uColors[i];
  return c;
}
vec3 ramp(float v){
  v = pow(clamp(v, 0.0, 1.0), exp((0.5 - uProportion) * 0.7));
  // Paliers appliqués à la position, pas à la couleur : chaque aplat reste une teinte du thème.
  if (uPosterize >= 2.0) v = min(floor(v * uPosterize), uPosterize - 1.0) / (uPosterize - 1.0);
  float x = v * (uColorCount - 1.0), i = floor(x), f = x - i;
  float s = clamp(uSoftness, 0.0, 1.0) * 0.5 + 0.005;
  f = smoothstep(0.5 - s, 0.5 + s, f);
  return mix(colorAt(i), colorAt(min(i + 1.0, uColorCount - 1.0)), f);
}
`;

const MAIN = /* glsl */ `
void main(){
  vec2 frag = gl_FragCoord.xy;
  float cell = uPixelate * uPixelRatio;
  if (cell >= 1.0) frag = (floor(frag / cell) + 0.5) * cell;
  vec2 uv = frag / uRes;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  if (uReeded > 0.0){
    float rib = fract(uv.x * uReeded) - 0.5;
    p.x += rib * uRes.x / uRes.y / uReeded * 0.9;
  }
  vec2 screen = p;
  p = meshMotion(rot(uRotation) * p) / max(uScale, 0.05) - uOffset;

  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float k = exp(-dot(screen - m, screen - m) / (uPointerRadius * uPointerRadius)) * uPointer * uPointerStrength;
  p = meshPointer(p, meshMotion(rot(uRotation) * m) / max(uScale, 0.05) - uOffset, k);

  float t = uTime * 0.15;
  p += (vec2(noise(p * 2.0 + t + uSeed), noise(p * 2.0 - t + 4.7)) - 0.5) * uDistortion * 0.45;
  for (int i = 1; i <= 20; i++){
    float fi = float(i);
    if (fi > uSwirlIterations) break;
    p.x += uSwirl * 0.35 / fi * cos(fi * 1.7 * p.y + t * 2.0);
    p.y += uSwirl * 0.35 / fi * cos(fi * 1.3 * p.x - t * 1.6);
  }

  vec3 col = meshPattern(p);
  col = mix(col, colorAt(uColorCount - 1.0), clamp(meshGlow(screen, m, k), 0.0, 1.0));
  if (uContours > 0.0){
    float l = dot(col, vec3(0.299, 0.587, 0.114)) * uContours;
    col = mix(col, uForeground, 0.35 * (1.0 - smoothstep(0.02, 0.12, abs(fract(l) - 0.5))));
  }
  if (uReeded > 0.0) col = mix(uBase, col, 0.7 + 0.3 * sin(fract(uv.x * uReeded) * 3.14159265));
  if (uHalftone > 0.0){
    vec2 g = fract(rot(0.5) * gl_FragCoord.xy / (uHalftone * uPixelRatio)) - 0.5;
    col = mix(col, uBase, 0.75 * smoothstep(0.22, 0.46, length(g)));
  }
  if (uScanlines > 0.0) col = mix(col, uBase, uScanlines * 0.5 * step(0.5, fract(gl_FragCoord.y / (3.0 * uPixelRatio))));
  col = mix(col, uBase, uVignette * smoothstep(0.25, 0.8, length(uv - 0.5)));
  // --background domine toujours : borne finale, après tous les effets.
  col = mix(uBase, col, themePresence(uBase, uPresence));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * uGrain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export interface MeshGradientShaderParts {
  pattern: string;
  shape: string;
  motion: string;
  pointer: string;
}

export function buildMeshGradientShader(parts: MeshGradientShaderParts): string {
  return [SHADER_PREAMBLE, HEAD, parts.shape, parts.pattern, parts.motion, parts.pointer, MAIN].join('\n');
}
