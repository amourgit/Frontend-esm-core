/** Animations des tuiles : `void tileAnim(Cell c, inout float gap, inout float boost, inout float bevel)`. */
const anim = (body: string) => `void tileAnim(Cell c, inout float gap, inout float boost, inout float bevel){${body}}`;

export const GLASS_TILES_ANIMATIONS = {
  none: anim(''),
  breathe: anim('gap += (0.5 + 0.5 * sin(uTime * 1.2 + hash(c.id) * 6.28)) * 0.08;'),
  wave: anim(
    'float w = sin(uTime * 1.6 - (c.centre.x + c.centre.y) * 4.0); bevel *= 1.0 + 0.45 * w; boost *= 1.0 + 0.25 * w;',
  ),
  twinkle: anim(
    'float h = hash(c.id + 3.7); boost *= 1.0 + 2.0 * pow(0.5 + 0.5 * sin(uTime * (0.6 + h) + h * 40.0), 12.0);',
  ),
  cascade: anim(
    'float w = fract(c.centre.x * 0.45 - uTime * 0.18); boost *= 0.45 + 1.4 * exp(-pow((w - 0.5) / 0.12, 2.0));',
  ),
  /** Entrée unique : les tuiles apparaissent depuis le centre. */
  assemble: anim(`
  float delay = length(c.centre - vec2(0.5 * uRes.x / uRes.y, 0.5)) * 0.9;
  float k = smoothstep(delay, delay + 0.7, uElapsed);
  gap += 1.0 - k; boost *= k;`),
} as const;
