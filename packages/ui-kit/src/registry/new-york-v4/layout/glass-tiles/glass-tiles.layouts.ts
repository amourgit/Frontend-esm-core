/**
 * Dispositions des tuiles. Chaque entrée définit `Cell tileCell(vec2 p)`, `p` étant en hauteurs
 * d'écran (y de 0 à 1, x de 0 à `aspect`) :
 * id (graine de la tuile), centre et demi-taille à l'écran, q (-1..1 dans la tuile), basis (tuile → écran).
 */
export const GLASS_TILES_LAYOUTS = {
  grid: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 s = vec2(uRes.x / uRes.y / uCols); s.y *= uTileRatio;
  vec2 id = floor(p / s), c = (id + 0.5) * s;
  return Cell(id, c, s * 0.5, (p - c) / (s * 0.5), mat2(1.0, 0.0, 0.0, 1.0));
}`,
  brick: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 s = vec2(uRes.x / uRes.y / uCols); s.y *= uTileRatio;
  float row = floor(p.y / s.y), shift = mod(row, 2.0) * 0.5;
  vec2 id = vec2(floor(p.x / s.x + shift), row);
  vec2 c = vec2((id.x + 0.5 - shift) * s.x, (row + 0.5) * s.y);
  return Cell(id, c, s * 0.5, (p - c) / (s * 0.5), mat2(1.0, 0.0, 0.0, 1.0));
}`,
  honeycomb: /* glsl */ `
Cell tileCell(vec2 p){
  float w = uRes.x / uRes.y / uCols;
  vec2 r = vec2(1.0, 1.7320508), h = r * 0.5, u = p / w;
  vec2 a = mod(u, r) - h, b = mod(u - h, r) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 c = (u - g) * w;
  return Cell(floor((u - g) * 2.0 + 0.5), c, vec2(w * 0.5), g * 2.0, mat2(1.0, 0.0, 0.0, 1.0));
}`,
  columns: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 s = vec2(uRes.x / uRes.y / uCols, 1.0);
  vec2 id = vec2(floor(p.x / s.x), 0.0), c = (id + 0.5) * s;
  return Cell(id, c, s * 0.5, (p - c) / (s * 0.5), mat2(1.0, 0.0, 0.0, 1.0));
}`,
  rows: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 s = vec2(uRes.x / uRes.y, 1.0 / uCols);
  vec2 id = vec2(0.0, floor(p.y / s.y)), c = (id + 0.5) * s;
  return Cell(id, c, s * 0.5, (p - c) / (s * 0.5), mat2(1.0, 0.0, 0.0, 1.0));
}`,
  diagonal: /* glsl */ `
Cell tileCell(vec2 p){
  mat2 m = rot(0.7853982);
  vec2 s = vec2(uRes.x / uRes.y / uCols), u = p * m; // p * m : rotation inverse
  s.y *= uTileRatio;
  vec2 id = floor(u / s), c = (id + 0.5) * s;
  return Cell(id, m * c, s * 0.5, (u - c) / (s * 0.5), m);
}`,
  mosaic: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 s = vec2(uRes.x / uRes.y / uCols);
  vec2 big = floor(p / (s * 2.0));
  float merged = step(hash(big + uSeed), uMerge);
  s *= 1.0 + merged;
  vec2 id = floor(p / s), c = (id + 0.5) * s;
  return Cell(id + merged * 37.0, c, s * 0.5, (p - c) / (s * 0.5), mat2(1.0, 0.0, 0.0, 1.0));
}`,
  rings: /* glsl */ `
Cell tileCell(vec2 p){
  vec2 o = vec2(0.5 * uRes.x / uRes.y, 0.5), v = p - o;
  float s = uRes.x / uRes.y / uCols;
  float ring = floor(length(v) / s), radius = (ring + 0.5) * s;
  float n = max(1.0, floor(6.2831853 * (ring + 0.5)));
  float arc = 6.2831853 / n;
  float k = floor(atan(v.y, v.x) / arc), a = (k + 0.5) * arc;
  vec2 dir = vec2(cos(a), sin(a)), c = o + dir * radius;
  mat2 m = mat2(dir.y, -dir.x, dir.x, dir.y);
  vec2 ext_ = vec2(radius * arc * 0.5, s * 0.5);
  return Cell(vec2(k, ring), c, ext_, ((p - c) * m) / ext_, m);
}`,
} as const;
