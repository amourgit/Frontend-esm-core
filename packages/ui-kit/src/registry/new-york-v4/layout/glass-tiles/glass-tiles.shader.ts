import { SHADER_PREAMBLE } from '../shader-surface/shader-glsl';

const UNIFORMS = /* glsl */ `
uniform float uCols, uTileRatio, uMerge, uSeed, uRoundness, uGap, uBevel, uRefraction, uRim, uFrost, uRibs;
uniform float uBeamCount, uBeamWidth, uOrbCount, uOrbIntensity, uPointerRadius, uPointerStrength;
uniform float uIntensity, uDispersion, uDepth, uGrain, uVignette;
uniform vec2 uPresence;
uniform vec3 uGlow, uDeep, uGround, uGrout, uHighlight;
struct Cell { vec2 id; vec2 centre; vec2 ext; vec2 q; mat2 basis; };
`;

const GLASS_LIGHT = /* glsl */ `
float glassLight(vec2 p){
  float v = sourceLight(p);
  for (int i = 0; i < 8; i++){
    float fi = float(i);
    if (fi >= uOrbCount) break;
    vec2 c = vec2(0.5 * uRes.x / uRes.y + 0.6 * sin(uTime * 0.13 + fi * 2.4), 0.5 + 0.35 * cos(uTime * 0.11 + fi * 1.7));
    v += exp(-dot(p - c, p - c) / 0.05) * uOrbIntensity;
  }
  return (v + pointerLight(p)) * uIntensity;
}`;

const MAIN = /* glsl */ `
void main(){
  vec2 p = gl_FragCoord.xy / uRes.y;
  Cell c = tileCell(p);
  float gap = uGap, boost = 1.0, bevelSize = uBevel, refraction = uRefraction;
  tileAnim(c, gap, boost, bevelSize);
  pointerTile(c, gap, bevelSize, refraction);

  bool isLight = isLightBase(uGround);
  vec3 grout = uGrout;
  float limit = 1.0 - gap;
  float d = tileShape(c.q) - limit;
  // Lissage d'un pixel sur le joint.
  float px = 1.5 / (min(c.ext.x, c.ext.y) * uRes.y);
  float inside = 1.0 - smoothstep(-px, px, d);
  if (inside <= 0.0) { gl_FragColor = vec4(grout, 1.0); return; }

  float edge = clamp(1.0 + d / max(bevelSize, 0.01), 0.0, 1.0);
  // Normale numérique : fonctionne pour toute forme, y compris celles du consommateur.
  vec2 e = vec2(0.01, 0.0);
  vec2 n = vec2(tileShape(c.q + e.xy) - tileShape(c.q - e.xy), tileShape(c.q + e.yx) - tileShape(c.q - e.yx));
  vec2 g = c.basis * normalize(n + 1e-5);
  float bend = pow(edge, 2.2);
  vec2 local = c.basis * (c.q * c.ext);
  float reach = min(c.ext.x, c.ext.y) * 2.0;
  vec2 look = c.centre + local * (1.0 - 0.55 * bend) - g * bend * reach * refraction;

  vec3 s = materialShade(c, look, g, edge, boost);
  float face = s.x, fres = s.z;
  vec3 rim = vec3(s.y);
#ifdef PRISMATIC
  vec2 split = g * reach * uDispersion * bend;
  rim = vec3(materialShade(c, look + split, g, edge, boost).y, s.y, materialShade(c, look - split, g, edge, boost).y);
#endif

  vec3 hot = pow(max(rim - 1.2, 0.0), vec3(2.0)) * 0.35;
  vec3 col;
  if (isLight) {
    // Sur fond clair, additionner blanchirait tout : on mélange vers les teintes.
    col = mix(uGround, uDeep, clamp((face + 0.04) * 0.5, 0.0, 1.0));
    col = mix(col, uGlow, clamp(rim * 0.55 + face * 0.4, 0.0, 1.0));
    col = mix(col, uHighlight, clamp(hot + fres * 0.5, 0.0, 1.0));
  } else {
    col = uGround + uDeep * (face + 0.04) + uGlow * (rim + face * 0.6) + uHighlight * hot + fres;
  }
  // --background domine : les teintes ne s'y ajoutent qu'à hauteur de la présence du mode courant.
  // L'épaisseur module cette présence, sans jamais assombrir le fond du thème.
  float depth = 1.0 - uDepth + uDepth * (0.5 + 0.5 * clamp(c.q.y, -1.0, 1.0));
  col = mix(uGround, clamp(col, 0.0, 1.0), themePresence(uGround, uPresence) * depth);
  col = mix(grout, col, inside);
  col = mix(uGround, col, pointerDim(p));
  vec2 uv = gl_FragCoord.xy / uRes;
  col = mix(col, uGround, uVignette * smoothstep(0.3, 0.75, length(uv - 0.5)));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}`;

export interface GlassTilesShaderParts {
  layout: string;
  shape: string;
  light: string;
  material: string;
  pointer: string;
  animation: string;
}

/** Assemble le shader à partir d'un fragment GLSL par axe de variante. */
export function buildGlassTilesShader(parts: GlassTilesShaderParts): string {
  const material = parts.material.includes('FACE_SPREAD')
    ? parts.material
    : `#define FACE_SPREAD 0.64\n${parts.material}`;
  return [
    SHADER_PREAMBLE,
    UNIFORMS,
    parts.layout,
    parts.shape,
    parts.light,
    parts.pointer,
    GLASS_LIGHT,
    material,
    parts.animation,
    MAIN,
  ].join('\n');
}
