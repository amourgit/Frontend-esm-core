import type { Morphology } from './particle-agent.morphologies';
import { mulberry, normalize, smooth, smoothMax, type Vec3 } from './particle-agent.math';

/*
 * Le buste : une tête sans visage, un cou, des épaules, sous forme de nuage de points.
 *
 * Il est modélisé en coupes. À chaque hauteur y, un contour arrondi `rx` de large et `rz` de profondeur : la tête
 * est un œuf, le corps un cou qui s'évase en épaules, fusionnés par un max lissé pour que la mâchoire
 * rejoigne le cou sans pli. Les épaules sont plus carrées que la tête (exposant de superellipse > 2).
 *
 * Les NORMALES FONT LE RENDU : un point est lumineux quand sa normale s'écarte de la caméra (le contour) ou
 * regarde la lumière, et presque noir de face. C'est ce qui donne un solide sombre et brillant cerclé de lumière.
 */
export const BUST_TOP = 1;
export const BUST_BOTTOM = -1.1;
/** Remonte la figure pour que son milieu, et non son menton, soit sur l'origine. */
export const BUST_LIFT = 0.05;

export function section(y: number, m: Morphology) {
  // Tête : un œuf, plus large au-dessus de son milieu, effilé vers le menton.
  const t = (y - 0.5) / 0.5;
  let hx = 0;
  let hz = 0;
  if (Math.abs(t) < 1) {
    const c = Math.sqrt(1 - t * t);
    const jaw = 1 + m.jaw * smooth(0.45, 0, y);
    hx = m.headWidth * c * (1 + m.headTaper * t) * jaw;
    hz = m.headDepth * c * (1 + 0.2 * t);
  }

  // Corps : le cou, puis une pente droite jusqu'à l'épaule.
  let bx = 0;
  let bz = 0;
  if (y < 0.3) {
    const slope = m.neckWidth + (m.collar - y) * m.shoulderSlope;
    bx = -smoothMax(-smoothMax(m.neckWidth, slope, 0.16), -m.shoulderWidth, 0.3);
    bz = m.neckWidth + m.chestDepth * smooth(m.collar, m.collar - 0.5, y);
  }

  return {
    rx: smoothMax(hx, bx, 0.03),
    rz: smoothMax(hz, bz, 0.03),
    // La tête est un peu en avant de la colonne.
    cz: -0.03 + m.posture * smooth(-0.1, 0.25, y),
    // 2 : ellipse ; plus haut, les angles se carrent.
    n: 2 + m.shoulderSquare * smooth(m.collar - 0.05, m.collar - 0.55, y) + m.headSquare * smooth(0.28, 0.42, y),
  };
}

function bustPoint(y: number, theta: number, m: Morphology): Vec3 {
  const { rx, rz, cz, n } = section(y, m);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  return [rx * Math.sign(c) * Math.abs(c) ** e, y, cz + rz * Math.sign(s) * Math.abs(s) ** e];
}

/** Remplit `pos` et `nor` (3 flottants par point) avec `count` points répartis par surface. */
export function fillBust(m: Morphology, count: number, pos: Float32Array, nor: Float32Array, seed = 7) {
  const rand = mulberry(seed);

  // Répartition par aire et non par hauteur : le dessus des épaules est presque horizontal.
  const STEPS = 600;
  const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
  const cdf = new Float32Array(STEPS);
  let total = 0;
  for (let i = 0; i < STEPS; i++) {
    const a = section(BUST_TOP - i * dy, m);
    const b = section(BUST_TOP - (i + 1) * dy, m);
    const girth = a.rx + a.rz + b.rx + b.rz;
    const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
    total += girth * slope;
    cdf[i] = total;
  }

  const EPS = 0.004;
  for (let i = 0; i < count; i++) {
    const pick = rand() * total;
    let lo = 0;
    let hi = STEPS - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const y = BUST_TOP - (lo + rand()) * dy;

    // Angle uniforme le long du contour : un pas régulier de theta s'agglutine aux bouts d'une coupe large
    // et plate (les pointes d'épaule), donc on rejette selon la vitesse du contour.
    const { rx, rz, cz } = section(y, m);
    const big = Math.max(rx, rz) || 1;
    let theta = 0;
    for (let tries = 0; tries < 12; tries++) {
      theta = rand() * Math.PI * 2;
      const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
      if (rand() * big <= speed) break;
    }

    const p = bustPoint(y, theta, m);
    // Normale par deux tangentes, en différences finies.
    const a = bustPoint(y, theta + EPS, m);
    const b = bustPoint(y, theta - EPS, m);
    const c = bustPoint(y + EPS, theta, m);
    const d = bustPoint(y - EPS, theta, m);
    const tu: Vec3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const tv: Vec3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = normalize([tu[1] * tv[2] - tu[2] * tv[1], tu[2] * tv[0] - tu[0] * tv[2], tu[0] * tv[1] - tu[1] * tv[0]]);
    // Vers l'extérieur (et vers le haut sur le crâne et le dessus des épaules).
    const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - cz) * n[2];
    if (out < 0) n = [-n[0], -n[1], -n[2]];

    p[1] += BUST_LIFT;
    pos.set(p, i * 3);
    nor.set(n, i * 3);
  }
}

/**
 * La surface du devant de la tête en (x, y) — y avec la remontée —, pour y poser les traits du visage.
 * Renvoie le point (légèrement en saillie de `proud`) et sa normale.
 */
export function frontSurface(m: Morphology, x: number, y: number, proud = 0.006): [Vec3, Vec3] {
  const { rx, rz, cz, n } = section(y - BUST_LIFT, m);
  const fx = Math.min(0.999, Math.abs(x) / rx);
  const depth = (1 - fx ** n) ** (1 / n);
  const z = cz + rz * depth + proud;
  return [[x, y, z], normalize([x / (rx * rx), 0, (rz * depth) / (rz * rz)])];
}
