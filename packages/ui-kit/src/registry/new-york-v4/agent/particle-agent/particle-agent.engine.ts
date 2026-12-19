import { BUST_LIFT, fillBust } from './particle-agent.bust';
import {
  buildFaceSeeds,
  eyeBox,
  EXPRESSION_KEYS,
  faceCounts,
  faceGains,
  faceTotal,
  mouthY,
  NEUTRAL,
  placeFace,
  type Expression,
  type FaceSeeds,
  type FaceStyle,
} from './particle-agent.face';
import { clamp } from './particle-agent.math';
import type { Morphology } from './particle-agent.morphologies';
import { FRAGMENT_SHADER, HUG_GAIN, VERTEX_SHADER } from './particle-agent.shader';
import { stateDefinition, STATE_DEFINITIONS, type ParticleAgentState } from './particle-agent.states';
import type { MouthShape, ParticleAgentRig, PointerState } from './particle-agent.types';

/*
 * Le moteur de particules derrière la figure.
 *
 * LA FIGURE NE CESSE JAMAIS D'ÊTRE LE BUSTE. Ce qui change d'un état à l'autre, c'est ce qui se passe SUR lui :
 * où court la lumière, comment la tête se tient, à quel point la surface est agitée.
 *
 * DEUX MOITIÉS :
 *
 *   - LE CPU TIENT LA FORME. Chaque particule est un point au bout d'un ressort, tiré vers sa place sur le buste
 *     (ou sur un trait du visage). C'est ce qui assemble la figure à l'arrivée, lui laisse encaisser un choc
 *     (`pulse`), et fait que changer de morphologie ou d'humeur est un mouvement de poussière.
 *
 *   - LE GPU FAIT TOUT CE QU'ON VOIT. Pose de la tête et du corps, poussée du curseur, lumière de chaque état et tout
 *     l'éclairage, par particule, dans le vertex shader, en un seul appel `gl.POINTS`.
 *
 * LES MEMBRES ET LE GRÉEMENT. La figure a aussi deux bras (`aKind` 3) et, au bout de chacun, une main (`aKind` 4).
 * Contrairement au reste, ils sont placés par un GRÉEMENT : des nombres en pixels CSS qu'une page écrit dans une ref
 * et que le moteur lit à chaque image, comme le pointeur. Sans gréement, les bras pendent le long du corps, effacés
 * dans l'ourlet, et la figure se lit comme toujours. La main peut devenir une LIGNE vers un point, un ANNEAU autour
 * d'un rectangle, ou de la POUSSIÈRE : c'est ainsi que la figure traverse une page sans changer de forme.
 */

export type Rgb = readonly [number, number, number];

export interface EngineOptions {
  /** `prefers-reduced-motion` : images fixes, pas de boucle. */
  reduced: boolean;
  pointer: { readonly current: PointerState };
  /** Volume du micro, 0..1. Lu seulement dans l'état `voice`. */
  level: { readonly current: number };
  mouth?: { readonly current: MouthShape | null };
  rig?: { readonly current: ParticleAgentRig | null };
  density: number;
  morphology: Morphology;
  face: FaceStyle;
  ink: Rgb;
  accent: Rgb;
}

export interface FigureEngine {
  /** Fond vers un état. */
  setState(state: ParticleAgentState): void;
  /** L'expression à dessiner, ou `null` : la figure reste sans visage. */
  setExpression(expression: Expression | null): void;
  /** Change de morphologie et de visage : les particules glissent vers leurs nouvelles places. */
  setLook(morphology: Morphology, face: FaceStyle): void;
  setColors(ink: Rgb, accent: Rgb): void;
  /** Quel anneau dessiner : un indice de `HALO_STYLES`. */
  setHaloStyle(index: number): void;
  setSpeed(speed: number): void;
  setGrain(grain: number, intensity: number): void;
  setPaused(paused: boolean): void;
  /** Envoie un anneau de lumière depuis le visage. `strength` 1 est une frappe de touche. */
  ripple(strength: number): void;
  /** Décolle toutes les particules de la surface ; les ressorts les ramènent. */
  pulse(): void;
  /** Dessine maintenant. Utile avec le mouvement réduit, où il n'y a pas de boucle. */
  refresh(): void;
  /** Où dessiner, en pixels CSS du canvas : sa taille, le point central de la figure, et la largeur d'une unité. */
  setFrame(width: number, height: number, cx: number, cy: number, unit: number): void;
  destroy(): void;
}

/** Anneaux du halo, dans l'ordre de l'indice `uHaloStyle`. */
export const HALO_STYLES = ['band', 'disc', 'comet', 'crown'] as const;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  // Visible dans la console : un shader qui ne compile pas, c'est une figure qui n'apparaît pas.
  console.error('[particle-agent]', gl.getShaderInfoLog(shader));
  return null;
}

/** Renvoie `null` quand WebGL est indisponible : la page tient sans la figure. */
export function createFigure(canvas: HTMLCanvasElement, options: EngineOptions): FigureEngine | null {
  const { reduced, pointer, level, rig, mouth } = options;
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const vert = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const frag = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vert || !frag || !program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('[particle-agent]', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  // GRAIN FIN. La figure doit se lire comme de la poussière, pas comme des points : beaucoup de particules, d'un
  // pixel environ chacune. Moins sur petit écran : la figure y est dessinée plus petite, le même nombre ne ferait
  // qu'empiler les grains.
  const density = clamp(options.density, 0.2, 2.5);
  const surface = Math.round((window.innerWidth < 640 ? 30000 : 70000) * density);
  const counts = faceCounts(density);
  const faceN = faceTotal(counts);
  const rings = Math.round(18000 * density);
  // Par bras : le tube, puis la main. La main a besoin d'assez de grains pour tracer une ligne d'un bout à l'autre d'une page.
  const tube = Math.round(3600 * density);
  const handGrains = Math.round(5000 * density);
  const limbs = 2 * (tube + handGrains);
  const faceStart = surface;
  const ringStart = faceStart + faceN;
  const limbStart = ringStart + rings;
  const count = limbStart + limbs;

  let morphology = options.morphology;
  let faceStyle = options.face;
  let seeds: FaceSeeds = buildFaceSeeds(faceStyle, counts);

  // Un seul jeu de tableaux pour tout : la peau d'abord, puis chaque trait, les anneaux et les membres.
  const target = { pos: new Float32Array(count * 3), nor: new Float32Array(count * 3) };
  const kind = new Float32Array(count);
  kind.set(seeds.kinds, faceStart);
  kind.fill(2, ringStart, limbStart);
  // Les anneaux sont placés entièrement par le shader : leurs particules n'ont besoin que d'un lieu de repos, le
  // milieu du crâne, d'où les anneaux poussent.
  for (let i = ringStart; i < limbStart; i++) {
    target.pos[i * 3 + 1] = BUST_LIFT + 0.86;
    target.nor[i * 3 + 1] = 1;
  }

  // Les membres sont placés entièrement par le shader depuis le gréement ; leur cible est l'origine, donc `aPos`
  // ne porte que l'arrivée. `aArm` dit où est chaque grain sur le membre. Les grains de la main sont répartis
  // régulièrement le long de leur course (pas au hasard) : une ligne ou un anneau sort sans trou.
  const arm = new Float32Array(count * 3);
  for (let side = 0; side < 2; side++) {
    const base = limbStart + side * (tube + handGrains);
    for (let i = 0; i < tube + handGrains; i++) {
      const at = base + i;
      const isHand = i >= tube;
      kind[at] = isHand ? 4 : 3;
      arm[at * 3] = isHand ? (i - tube + Math.random()) / handGrains : Math.random();
      arm[at * 3 + 1] = Math.random();
      arm[at * 3 + 2] = side;
      // De quoi faire partir `pulse` pour les pousser.
      const a = Math.random() * Math.PI * 2;
      target.nor[at * 3] = Math.cos(a);
      target.nor[at * 3 + 1] = Math.sin(a);
    }
  }

  // Corps et visage : la place de chaque particule dépend de la morphologie.
  const shape = () => {
    fillBust(morphology, surface, target.pos.subarray(0, surface * 3), target.nor.subarray(0, surface * 3));
    placeFace(seeds, morphology, faceStyle, current, target.pos, target.nor, faceStart);
  };

  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  /** Raideur de chaque ressort. L'écart est ce qui échelonne les arrivées. */
  const stiff = new Float32Array(count);
  const seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    stiff[i] = 14 + Math.random() * 26;
    for (let k = 0; k < 3; k++) seed[i * 3 + k] = Math.random();
  }

  // L'expression courante, qui glisse vers son but. Sans but : pas de visage.
  const current: Expression = { ...NEUTRAL };
  let goal: Expression | null = null;
  let faceWeight = 0;
  shape();

  if (reduced) {
    pos.set(target.pos);
  } else {
    // ARRIVÉE. On part de poussière qui remplit l'espace et les ressorts assemblent la figure : le seul moment spontané de la page.
    for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 6;
  }

  const attribute = (name: string, data: Float32Array, usage: number, size = 3) => {
    const buffer = gl.createBuffer();
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    return buffer;
  };
  const posBuffer = attribute('aPos', pos, gl.DYNAMIC_DRAW);
  const norBuffer = attribute('aNor', target.nor, gl.DYNAMIC_DRAW);
  attribute('aSeed', seed, gl.STATIC_DRAW);
  attribute('aKind', kind, gl.STATIC_DRAW, 1);
  attribute('aArm', arm, gl.STATIC_DRAW);

  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };
  const armUniforms = ['uArmA0', 'uArmA1', 'uArmB0', 'uArmB1', 'uArmC0', 'uArmC1', 'uRect0', 'uRect1'].map(uniform);
  /** Poids de chaque motif d'état, adouci vers 1 pour l'état actif. */
  const patterns = STATE_DEFINITIONS.flatMap((state) =>
    state.uniform ? [{ id: state.id, location: uniform(state.uniform), weight: 0 }] : [],
  );
  /** Jusqu'où le cadre de l'étreinte a coulé : avancé seulement quand il coule. */
  let hugPhase = 0;

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let state: ParticleAgentState = 'idle';
  let frame = { width: 0, height: 0, cx: 0, cy: 0, unit: 100 };
  let dpr = 1;
  let time = 0;
  let speed = 1;
  let grain = 1;
  let intensity = 1;
  let paused = false;

  // Valeurs adoucies que lit le shader.
  let headYaw = 0;
  let headPitch = 0;
  let headRoll = 0;
  let follow = 1;
  let lookX = 0;
  let lookY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let presence = 0;
  let rippleAge = 100;
  let rippleStrength = 0;
  let loud = 0;

  const uploadLook = () => {
    const [ex, ey, hw, hh] = eyeBox(morphology, faceStyle);
    gl.uniform4f(uniform('uEye'), ex, ey, hw, hh);
    gl.uniform4f(
      uniform('uBodyShape'),
      morphology.headWidth,
      morphology.neckWidth,
      morphology.shoulderWidth,
      morphology.shoulderSlope,
    );
    gl.uniform2f(uniform('uEar'), morphology.headWidth * 0.92, BUST_LIFT + 0.5);
    gl.uniform1f(uniform('uMouthY'), mouthY(faceStyle));
    gl.bindBuffer(gl.ARRAY_BUFFER, norBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, target.nor);
  };
  const setColors = (ink: Rgb, accent: Rgb) => {
    gl.uniform3f(uniform('uInk'), ink[0], ink[1], ink[2]);
    gl.uniform3f(uniform('uAccent'), accent[0], accent[1], accent[2]);
  };
  uploadLook();
  setColors(options.ink, options.accent);
  gl.uniform1f(uniform('uHaloStyle'), 0);

  /** L'expression voulue à cet instant : celle de l'humeur, plus la bouche qui parle quand l'état est `speaking`. */
  const wanted = (): Expression | null => {
    if (!goal) return null;
    if (state !== 'speaking') return goal;
    const lips = mouth?.current;
    const babble = Math.abs(Math.sin(time * 7) * Math.sin(time * 2.3 + 1)) * (0.6 + 0.4 * Math.sin(time * 13));
    return {
      ...goal,
      mouthOpen: lips ? clamp(lips.open, 0, 1) : babble * 0.85,
      mouthWidth: goal.mouthWidth * (lips ? lips.wide : 1),
    };
  };

  /** Rapproche l'expression courante de son but ; renvoie vrai si le visage a bougé et doit être replacé. */
  const easeFace = (dt: number, snap: boolean) => {
    const target = wanted();
    faceWeight += ((target ? 1 : 0) - faceWeight) * (snap ? 1 : Math.min(1, dt * 3));
    if (!target) return false;
    let moved = false;
    for (const key of EXPRESSION_KEYS) {
      // La bouche suit vite (elle parle) ; le reste, doucement.
      const rate = key === 'mouthOpen' || key === 'mouthWidth' ? 16 : 5;
      const next = snap ? target[key] : current[key] + (target[key] - current[key]) * Math.min(1, dt * rate);
      if (Math.abs(next - current[key]) > 1e-4) moved = true;
      current[key] = next;
    }
    return moved;
  };
  const restyle = () => {
    placeFace(seeds, morphology, faceStyle, current, target.pos, target.nor, faceStart);
  };

  const step = (dt: number) => {
    // Ressorts.
    const damp = Math.exp(-dt * 7);
    const tp = target.pos;
    for (let i = 0; i < count; i++) {
      const k = stiff[i] * dt;
      for (let j = i * 3, end = j + 3; j < end; j++) {
        const v = (vel[j] + (tp[j] - pos[j]) * k) * damp;
        vel[j] = v;
        pos[j] += v * dt;
      }
    }

    // Poids des états et pose. Les états se fondent en une demi-seconde environ : un changement n'est jamais une coupure.
    const ease = Math.min(1, dt * 2.6);
    for (const pattern of patterns) pattern.weight += ((state === pattern.id ? 1 : 0) - pattern.weight) * ease;
    const { pose } = stateDefinition(state);
    headYaw += (pose.yaw - headYaw) * ease;
    headPitch += (pose.pitch - headPitch) * ease;
    headRoll += (pose.roll - headRoll) * ease;
    follow += (pose.follow - follow) * ease;

    // Volume : rapide à monter, plus lent à descendre, pour que la parole se lise en pulsations et non en scintillement.
    const heard = state === 'voice' ? clamp(level.current, 0, 1) : 0;
    loud += (heard - loud) * Math.min(1, dt * (heard > loud ? 20 : 6));

    if (easeFace(dt, false)) restyle();

    // Le pointeur, converti des pixels de la fenêtre en unités de forme autour du centre de la figure. Le rect est
    // relu à chaque image : la page peut défiler.
    const { x, y, on } = pointer.current;
    const rect = canvas.getBoundingClientRect();
    const ux = (x - rect.left - frame.cx) / frame.unit;
    const uy = -(y - rect.top - frame.cy) / frame.unit;
    presence += ((on ? 1 : 0) - presence) * Math.min(1, dt * 5);
    if (on) {
      const quick = Math.min(1, dt * 12);
      pointerX += (ux - pointerX) * quick;
      pointerY += (uy - pointerY) * quick;
    }
    // Où regarde la tête : vers le pointeur, paresseusement, et de retour au centre une fois qu'il est parti.
    const lazy = Math.min(1, dt * 3);
    lookX += ((on ? clamp(ux / 3.5, -1, 1) : 0) - lookX) * lazy;
    lookY += ((on ? clamp(-uy / 3, -1, 1) : 0) - lookY) * lazy;

    rippleAge += dt;
  };

  /** Envoie où est la figure et ce que font ses bras. */
  const place = () => {
    const r = rig?.current;
    if (r) {
      frame.cx = r.x;
      frame.cy = r.y;
      frame.unit = Math.max(1, r.u);
    }
    const { width, height, cx, cy, unit } = frame;
    gl.uniform2f(uniform('uCenter'), (cx / width) * 2 - 1, 1 - (cy / height) * 2);
    gl.uniform2f(uniform('uScale'), (unit * 2) / width, (unit * 2) / height);
    gl.uniform1f(uniform('uSize'), Math.max(1, unit * 0.0052 * grain) * dpr);
    gl.uniform1f(uniform('uPx'), 1 / unit);
    gl.uniform1f(uniform('uDpr'), dpr);
    // Dessinée petite, les mêmes grains tombent sur bien moins de pixels et s'entassent en une tache blanche.
    // Sous 150 px de tête, chacun donne proportionnellement moins.
    gl.uniform1f(uniform('uDensity'), clamp((unit / 150) ** 0.9, 0.16, 1) * intensity);

    // Des pixels aux unités de forme : depuis le centre de la figure, y vers le haut.
    const ux = (px: number) => (px - cx) / unit;
    const uy = (py: number) => -(py - cy) / unit;
    if (!r) {
      for (const location of armUniforms) gl.uniform4f(location, 0, 0, 0, 0);
      gl.uniform2f(uniform('uOccOn'), 0, 0);
      gl.uniform3f(uniform('uHugOn'), 0, 0, 0);
      gl.uniform3f(uniform('uHugFlow'), 0, 0, 14 / unit);
      return;
    }
    (['r', 'l'] as const).forEach((prefix, i) => {
      const v = (key: string) => (r as unknown as Record<string, number>)[prefix + key] ?? 0;
      gl.uniform4f(armUniforms[i], ux(v('Hx')), uy(v('Hy')), v('Reach'), v('Bend'));
      gl.uniform4f(armUniforms[2 + i], ux(v('Ex')), uy(v('Ey')), v('Line'), v('Ring'));
      gl.uniform4f(armUniforms[4 + i], v('Dust'), v('Warm'), v('Occlude'), 0);
      gl.uniform4f(armUniforms[6 + i], ux(v('RectL')), uy(v('RectT')), ux(v('RectR')), uy(v('RectB')));
    });
    gl.uniform4f(uniform('uOcc'), ux(r.occL), uy(r.occT), ux(r.occR), uy(r.occB));
    gl.uniform2f(uniform('uOccOn'), r.occOn, r.occInset / unit);
    gl.uniform4f(uniform('uHug'), ux(r.hugL), uy(r.hugT), ux(r.hugR), uy(r.hugB));
    gl.uniform3f(uniform('uHugOn'), r.hug, r.hugScan, uy(r.hugScanY));
    gl.uniform3f(uniform('uHugFlow'), r.hugFlow ?? 0, hugPhase, (r.hugRad ?? 14) / unit);
    gl.uniform1f(uniform('uHugGain'), HUG_GAIN);
  };

  const draw = () => {
    if (!frame.width) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    place();
    gl.uniform1f(uniform('uTime'), time);
    const r = rig?.current;
    // La tête fait presque tout le regard ; les épaules suivent un peu.
    gl.uniform2f(
      uniform('uHead'),
      headYaw + lookX * 0.5 * follow + (r?.yaw ?? 0),
      headPitch + lookY * 0.24 * follow + (r?.pitch ?? 0),
    );
    gl.uniform2f(
      uniform('uBody'),
      lookX * 0.12 * follow + Math.sin(time * 0.4) * 0.05,
      lookY * 0.05 * follow + Math.sin(time * 0.31) * 0.02,
    );
    gl.uniform1f(uniform('uRoll'), headRoll + (r?.roll ?? 0));
    gl.uniform1f(uniform('uLevel'), loud);
    const lips = mouth?.current;
    gl.uniform2f(uniform('uMouth'), lips ? clamp(lips.open, 0, 1) : -1, lips ? lips.wide : 1);
    gl.uniform3f(uniform('uPointer'), pointerX, pointerY, presence);
    gl.uniform2f(uniform('uRipple'), rippleAge, rippleStrength);
    for (const pattern of patterns) gl.uniform1f(pattern.location, pattern.weight);

    // Le visage : son poids, l'ouverture des yeux, le regard (de l'humeur, plus un peu du curseur) et la luminosité des traits.
    gl.uniform1f(uniform('uFaceOn'), faceWeight);
    gl.uniform1f(uniform('uFaceEyes'), faceWeight * current.eyeOpen);
    gl.uniform2f(
      uniform('uGaze'),
      (current.gazeX * 0.025 + lookX * 0.02) * faceWeight,
      (current.gazeY * 0.012 - lookY * 0.012) * faceWeight,
    );
    const gains = faceGains(faceStyle, current);
    gl.uniform4f(uniform('uFaceGain'), gains[0], gains[1], gains[2], gains[3]);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  let raf = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000) * speed;
    last = now;
    time += dt;
    hugPhase += dt * clamp(rig?.current?.hugFlow ?? 0, 0, 1);
    step(dt);
    draw();
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (raf || reduced || paused) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  start();

  /** Sans boucle (mouvement réduit, pause) : saute à l'image fixe de l'état courant. */
  const settle = () => {
    for (const pattern of patterns) pattern.weight = state === pattern.id ? 1 : 0;
    const { pose } = stateDefinition(state);
    headYaw = pose.yaw;
    headPitch = pose.pitch;
    headRoll = pose.roll;
    if (easeFace(0, true)) restyle();
    if (reduced) pos.set(target.pos);
    draw();
  };

  return {
    setState(next) {
      state = next;
      if (reduced) settle();
    },

    setExpression(next) {
      goal = next;
      if (reduced) settle();
    },

    setLook(nextMorphology, nextFace) {
      const reseed = nextFace.eyeShape !== faceStyle.eyeShape || nextFace.noseStyle !== faceStyle.noseStyle;
      morphology = nextMorphology;
      faceStyle = nextFace;
      if (reseed) seeds = buildFaceSeeds(faceStyle, counts);
      shape();
      uploadLook();
      if (reduced) settle();
    },

    setColors(ink, accent) {
      setColors(ink, accent);
      if (reduced || paused) draw();
    },

    setHaloStyle(index) {
      gl.uniform1f(uniform('uHaloStyle'), index);
      if (reduced || paused) draw();
    },

    setSpeed(next) {
      speed = clamp(next, 0, 4);
    },

    setGrain(nextGrain, nextIntensity) {
      grain = clamp(nextGrain, 0.3, 3);
      intensity = clamp(nextIntensity, 0.1, 3);
      if (reduced || paused) draw();
    },

    setPaused(next) {
      paused = next;
      if (paused) stop();
      else start();
    },

    ripple(strength) {
      if (reduced) return;
      rippleAge = 0;
      rippleStrength = strength;
    },

    refresh() {
      draw();
    },

    pulse() {
      if (reduced) return;
      const tn = target.nor;
      for (let i = 0; i < count; i++) {
        const kick = 0.5 + Math.random() * 1.1;
        for (let j = i * 3, end = j + 3; j < end; j++) vel[j] += tn[j] * kick;
      }
    },

    setFrame(width, height, cx, cy, unit) {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      frame = { width, height, cx, cy, unit };
      // Redimensionner efface le canvas ; sans boucle, on redessine à la main.
      if (reduced || paused) draw();
    },

    destroy() {
      stop();
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
