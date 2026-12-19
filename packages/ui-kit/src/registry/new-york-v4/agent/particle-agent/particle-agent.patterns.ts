import type { ParticleAgentState } from './particle-agent.states';

/**
 * Le motif de lumière de chaque état, en GLSL, inséré dans `main()` du vertex shader.
 *
 * Variables disponibles : `aPos` (place de la particule), `n0` (sa normale), `hy` (hauteur au-dessus du menton),
 * `head` (1 sur la tête, 0 sur le corps), `front` (1 côté face), `around` (angle autour de la colonne), `surface`
 * (1 pour la peau), `reach` (distance au milieu du visage), `pageHalf` (demi-largeur du buste à cette hauteur) et
 * `uTime`. Un motif ajoute à `glow` (lumière) ; il peut aussi ajouter à `lift` (décoller de la peau), déplacer
 * `home` (position), multiplier `fade` (opacité) ou relever `tint` (teinte d'accent, 0 à 1). Chaque motif
 * préfixe ses variables : tous vivent dans le même `main()`.
 */
export const STATE_PATTERNS: Partial<Record<ParticleAgentState, string>> = {
  listening: /* glsl */ `
  // ÉCOUTE : le visage se réchauffe un peu.
  glow += uListen * head * front * 0.16;`,

  thinking: /* glsl */ `
  // RÉFLEXION : la tête est découpée en bandes qui portent chacune des traînées de lumière autour d'elle, à leur
  // vitesse et dans les deux sens ; sous le menton, des vagues montent dans le corps vers la tête.
  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.55, streak * 1.1, head);
  lift += uThink * head * streak * 0.035 * (0.5 + aSeed.z);`,

  research: /* glsl */ `
  // RECHERCHE : latitudes et longitudes, qui tournent lentement.
  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.9;`,

  review: /* glsl */ `
  // RELECTURE : un faisceau descend le long du devant ; derrière lui, des lignes de texte. 14 lignes par hauteur
  // de tête, chacune encrée sur ses 30 % du haut : lignes fines, bien espacées.
  float row = floor(aPos.y * 14.0);
  float inked = step(fract(aPos.y * 14.0), 0.3) * step(0.12, hash(row + 3.0));
  // 0 à la marge gauche, 1 à la droite ; chaque ligne s'arrête à sa longueur. Sur le corps la page est plane ;
  // sur la tête elle ENVELOPPE le crâne (mesurée par l'angle), donc quand la tête tourne le côté qui apparaît
  // est déjà écrit.
  float across = mix(aPos.x / (pageHalf * 1.8), around / 3.7, head) + 0.5;
  float text = inked * step(0.0, across) * step(across, 0.7 + 0.3 * hash(row));
  float page = mix(front, smoothstep(-0.45, 0.0, n0.z), head);
  // Une passe dure environ 3,5 s : le faisceau va du crâne au-dessous de la base en 60 % du temps, puis la page
  // écrite tient le reste avant de s'effacer.
  float pass = min(fract(uTime * 0.28) / 0.6, 1.0);
  float beamY = 1.15 - pass * 2.4;
  float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
  // Le corps est plus plat face au spectateur et se trouve dans l'ourlet sombre : ses lignes sont plus claires.
  float ink = mix(0.62, 0.34, head);
  glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * ink + beam * 0.5);`,

  analyse: /* glsl */ `
  // ANALYSE : des colonnes qui montent et descendent, chacune avec un chapeau lumineux.
  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);`,

  voice: /* glsl */ `
  // VOIX : le son entre des deux côtés de la tête : un point lumineux à l'endroit de chaque oreille, et des
  // anneaux qui s'en écartent, se rejoignent sur le visage et descendent dans les épaules. Ils sont toujours
  // faiblement là ; le volume les éclaire et les décolle de la peau.
  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(uEar.x, uEar.y, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
  lift += uVoice * spread * uLevel * 0.08;`,

  speaking: /* glsl */ `
  // PAROLE : une ligne de voix là où serait la bouche : fine au repos, elle s'ouvre en forme d'onde à chaque
  // syllabe d'une voix inventée.
  //
  // DEUX FAÇONS DE LA PILOTER. Seule (uMouth.x < 0, comme dans la vitrine) elle babille. Quand la page dit de
  // vraies paroles elle passe la forme de bouche de chaque lettre dans uMouth et la ligne devient une BOUCHE :
  // une fente courte et discrète aux coins pointus. Avec un visage (humeur), c'est la bouche du visage qui parle
  // et cette ligne s'efface.
  float spoken = step(0.0, uMouth.x);
  float babble = abs(sin(uTime * 7.0) * sin(uTime * 2.3 + 1.0)) * (0.6 + 0.4 * sin(uTime * 13.0));
  float mouthHalf = mix(0.21, 0.085 * mix(1.0, uMouth.y, 0.35), spoken);
  float mouthX = aPos.x / mouthHalf;
  float lips = max(0.0, 1.0 - abs(mouthX));
  float waveform = (0.01 + 0.075 * babble * abs(sin(aPos.x * 46.0 + uTime * 9.0))) * lips;
  float slit = (0.005 + 0.024 * max(uMouth.x, 0.0)) * max(0.0, 1.0 - mouthX * mouthX);
  float wave = mix(waveform, slit, spoken);
  float mouthDist = abs(aPos.y - uMouthY);
  glow += uSpeak * (1.0 - uFaceOn) * step(mouthDist, wave) * front * surface * mix(1.3, 0.6, spoken);`,

  error: /* glsl */ `
  // ERREUR : la figure est découpée en tranches ; quelques-unes à la fois glissent de côté et s'embrasent,
  // plusieurs fois par seconde.
  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  home.x += uGlitch * slip * 0.22 * surface;
  glow += uGlitch * abs(slip) * 0.9;
  tint = max(tint, uGlitch * abs(slip));`,

  asleep: /* glsl */ `
  // VEILLE : un lent gonflement, dedans puis dehors. (L'atténuation est dans l'éclairage.)
  home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);`,

  streaming: /* glsl */ `
  // DIFFUSION : un tiers des grains des côtés de la tête partent sans cesse : vers l'extérieur, en montant et en
  // s'effaçant, puis repartent de la peau.
  float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  home += leaving * 0.9 * vec3(
    sign(aPos.x) * trip * (0.5 + aSeed.z),
    trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3,
    (aSeed.x - 0.16) * trip
  );
  glow += leaving * (1.0 - trip) * 0.6;
  fade *= 1.0 - leaving * trip;`,

  observing: /* glsl */ `
  // OBSERVATION : un faisceau lent, comme celui d'un phare, tourne autour de la tête et du buste.
  float sweep = pow(0.5 + 0.5 * sin(around - uTime * 0.8), 5.0);
  float watchRim = pow(1.0 - abs(n0.z), 2.0);
  glow += uWatch * (head * (0.1 * front + sweep * (0.7 * front + 0.9 * watchRim)) + (1.0 - head) * sweep * (0.3 * front + 0.5 * watchRim));`,

  writing: /* glsl */ `
  // RÉDACTION : sur la poitrine, des lignes s'écrivent l'une après l'autre, de gauche à droite, avec un
  // curseur qui clignote au bout de la ligne en cours ; une courte pause, puis la page repart.
  float wy = CHIN - 0.14 - aPos.y;
  float wRow = floor(wy * 12.0);
  float wInk = step(0.0, wy) * step(fract(wy * 12.0), 0.3) * step(0.12, hash(wRow + 9.0));
  float wProg = clamp(fract(uTime * 0.085) * 12.0 - wRow, 0.0, 1.0);
  float wAcross = aPos.x / (pageHalf * 1.8) + 0.5;
  float wLen = 0.5 + 0.45 * hash(wRow + 2.0);
  float wDone = step(0.0, wAcross) * step(wAcross, wLen * wProg);
  float wCaret = step(0.001, wProg) * step(wProg, 0.999) * exp(-pow((wAcross - wLen * wProg) * 45.0, 2.0)) * step(0.5, fract(uTime * 2.2));
  glow += uWrite * front * (1.0 - head) * wInk * (0.14 + wDone * 0.75 + wCaret * 1.4);`,

  coding: /* glsl */ `
  // CODE : des colonnes de signes tombent, chacune à sa vitesse, avec une tête vive et une traîne qui s'éteint.
  float cCol = floor(aPos.x * 24.0);
  float cDrop = fract(uTime * 0.22 * (0.5 + hash(cCol) * 1.3) + hash(cCol + 3.0));
  float cDist = (1.15 - cDrop * 2.5) - aPos.y;
  float cTrail = step(0.0, cDist) * step(cDist, 1.0) * exp(-cDist * 4.0);
  float cGlyph = step(0.4, hash(cCol * 13.1 + floor(aPos.y * 34.0) + floor(uTime * 7.0)));
  glow += uCode * front * (cTrail * cGlyph * 1.2 + exp(-pow(cDist * 40.0, 2.0)) * 1.3);`,

  loading: /* glsl */ `
  // CHARGEMENT : un arc de lumière court sur le contour de la figure, plus épais sur la tête que sur le corps.
  float ldEdge = pow(1.0 - abs(n0.z), 2.0);
  float ldArc = pow(fract(around / 6.2832 - uTime * 0.55), 1.6);
  glow += uLoad * (ldEdge * ldArc * mix(1.4, 2.6, head) + 0.05 * front);`,

  alert: /* glsl */ `
  // ALERTE : des ondes partent de la poitrine, et le contour de la tête clignote.
  float alPulse = fract(uTime * 1.1);
  float alRing = exp(-pow((distance(aPos, vec3(0.0, CHIN + 0.55, 0.3)) - alPulse * 2.2) * 7.0, 2.0)) * (1.0 - alPulse);
  float alFlash = pow(0.5 + 0.5 * sin(uTime * 9.0), 4.0);
  glow += uAlert * (alRing * 2.2 + alFlash * (head * (1.0 - front) * 1.1 + 0.25 * head * front));
  lift += uAlert * alRing * 0.04;
  tint = max(tint, uAlert * (alRing + alFlash * 0.5));`,

  success: /* glsl */ `
  // RÉUSSITE : une onde vive part du visage, des étincelles percent sur la tête, et une partie des grains du
  // crâne s'élève puis s'efface avant de repartir de la peau.
  float winPulse = fract(uTime * 0.7);
  float winRing = exp(-pow((reach - winPulse * 2.4) * 6.0, 2.0)) * (1.0 - winPulse);
  float spark = step(0.982, hash(floor(uTime * 9.0 + aSeed.x * 40.0) + aSeed.y * 97.0)) * head;
  glow += uWin * (winRing * 1.1 + spark * 1.6 + 0.12 * head * front);
  lift += uWin * (winRing * 0.05 + spark * 0.07);
  tint = max(tint, uWin * (winRing * 0.9 + spark));
  float rising = uWin * step(aSeed.x, 0.14) * head * surface;
  float winTrip = fract(uTime * 0.45 + aSeed.y);
  home += rising * vec3((aSeed.z - 0.5) * 0.6 * winTrip, winTrip * 1.1, (aSeed.x - 0.07) * winTrip);
  glow += rising * (1.0 - winTrip) * 0.7;
  fade *= 1.0 - rising * winTrip;
  tint = max(tint, rising * 0.8);`,

  offline: /* glsl */ `
  // HORS LIGNE : des lignes de la figure sautent et se décalent, d'autres grésillent ; le tout s'éteint à moitié.
  float ofRow = floor(aPos.y * 44.0);
  float ofGone = step(0.88, hash(ofRow + floor(uTime * 3.0)));
  float ofHum = step(0.55, hash(ofRow * 1.7 + floor(uTime * 14.0)));
  home.x += uOff * ofGone * (hash(ofRow + 5.0) - 0.5) * 0.12 * surface;
  glow += uOff * (ofHum * 0.12 + ofGone * 0.5);
  fade *= 1.0 - uOff * 0.4;
  tint = max(tint, uOff * ofGone * 0.6);`,

  breathing: /* glsl */ `
  // RESPIRATION : une onde très lente part du ventre vers la tête, et le buste se soulève à peine.
  float brPhase = fract(uTime * 0.16);
  float brRing = exp(-pow((distance(aPos, vec3(0.0, CHIN - 0.2, 0.2)) - brPhase * 2.4) * 4.0, 2.0)) * (1.0 - brPhase);
  glow += uCalm * (brRing * 0.7 + 0.05 * front);
  home *= 1.0 + uCalm * 0.016 * sin(uTime * 1.0);`,
};
