import { BUST_LIFT } from './particle-agent.bust';
import { STATE_PATTERNS } from './particle-agent.patterns';
import { STATE_DEFINITIONS } from './particle-agent.states';

/** Sous cette hauteur (juste sous la ligne d'épaules) le corps peut partir former le cadre de l'étreinte. */
export const HUG_CUT = -0.72;
/** Luminosité des grains du cadre. */
export const HUG_GAIN = 1;

/*
 * Le vertex shader. Il fait tout ce qu'on voit : pose de la tête et du corps, poussée du curseur, motif de
 * chaque état et tout l'éclairage, par particule, en un seul appel `gl.POINTS`.
 *
 * Il est assemblé par morceaux : un en-tête, le début de `main()`, les motifs des états (un par état, dans
 * `particle-agent.patterns.ts`), les yeux, l'anneau du halo, puis les membres, l'étreinte et l'éclairage.
 * Les états y entrent par le registre : en ajouter un ne demande pas de toucher à ce fichier.
 */

const stateUniforms = [...new Set(STATE_DEFINITIONS.flatMap((state) => (state.uniform ? [state.uniform] : [])))]
  .map((name) => `uniform float ${name};`)
  .join('\n');

const HEADER = /* glsl */ `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aSeed;
attribute float aKind;  // 0 peau. 1 œil. 2 anneau de halo. 3 bras. 4 main. 5 sourcil. 6 bouche. 7 nez. 8 joue.
attribute vec3 aArm;    // membres : x position le long (0 épaule..1 main, ou le long d'une ligne / d'un anneau), y autour, z quel bras (0 droit, 1 gauche)

uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uSize;
uniform float uTime;

uniform vec2 uBody;     // lacet, tangage de toute la figure
uniform vec2 uHead;     // lacet, tangage supplémentaires de la tête, qui plie au cou
uniform float uRoll;    // inclinaison latérale de la tête, qui plie au cou
uniform vec3 uPointer;  // xy : où il est, en unités de forme ; z : présence 0..1
uniform vec2 uRipple;   // secondes depuis le début, force

${stateUniforms}
uniform float uHaloStyle;   // quel anneau : voir le bloc HALO
uniform float uLevel;   // volume du micro à cet instant, 0..1
uniform vec2 uMouth;    // x : ouverture, 0..1, ou < 0 quand rien ne la pilote ; y : largeur, 1 = neutre

// LA MORPHOLOGIE et LE VISAGE, calculés sur le CPU.
uniform vec4 uBodyShape; // demi-largeur du crâne, du cou, des épaules, pente des épaules
uniform vec4 uEye;       // œil de droite : x, y, demi-largeur, demi-hauteur
uniform vec2 uEar;       // où le son entre : x, y
uniform float uMouthY;   // hauteur de la bouche
uniform float uFaceOn;   // 0 figure sans visage, 1 visage dessiné
uniform float uFaceEyes; // ouverture des yeux voulue par l'humeur (0 fermés, 1 normaux)
uniform vec2 uGaze;      // décalage du regard
uniform vec4 uFaceGain;  // luminosité des sourcils, de la bouche, du nez, des joues
uniform vec3 uInk;       // couleur des grains (le thème)
uniform vec3 uAccent;    // couleur d'accent (le thème)

// LE GRÉEMENT, déjà en unités de forme. 0 est le bras à droite du spectateur, 1 celui de gauche.
uniform vec4 uArmA0;    // x main, y main, portée, coude
uniform vec4 uArmA1;
uniform vec4 uArmB0;    // x fin de ligne, y fin de ligne, ligne, anneau
uniform vec4 uArmB1;
uniform vec4 uArmC0;    // poussière, chaleur, occlusion, -
uniform vec4 uArmC1;
uniform vec4 uRect0;    // le rectangle qu'un anneau entoure : gauche, haut, droite, bas (y vers le haut)
uniform vec4 uRect1;
uniform vec4 uOcc;      // le rectangle derrière lequel se tient la figure, même ordre
uniform vec2 uOccOn;    // x : à quel point le buste est caché dedans, y : la bande où les membres restent visibles
uniform vec4 uHug;      // le rectangle que le corps épouse : gauche, haut, droite, bas (y vers le haut)
uniform vec3 uHugOn;    // x : jusqu'où le cadre a grandi, y : la ligne de balayage, z : sa hauteur
uniform vec3 uHugFlow;  // x : mouvement du cadre, 0 fixe..1 qui coule ; y : distance parcourue ; z : rayon des coins
uniform float uPx;      // un pixel CSS, en unités de forme
uniform float uDpr;
uniform float uDensity; // lumière par grain ; moins quand la figure est petite
uniform float uHugGain;

varying float vAlpha;
varying vec3 vColor;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};
// Sous cette hauteur (juste sous la ligne d'épaules) le corps peut partir former le cadre.
const float HUG_CUT = ${HUG_CUT.toFixed(3)};
// Jusqu'où le corps se prolonge dans ce qu'il tient, sous sa ligne de coupe.
const float HUG_SINK = 0.3;

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

// Un point à la fraction \`s\` (0..1) du tour d'un rectangle à coins arrondis, en partant du milieu de son côté
// gauche et en montant. \`r\` est le rectangle (gauche, haut, droite, bas ; y vers le haut), \`k\` le rayon des coins.
vec2 roundRect(float s, vec4 r, float k) {
  vec2 c = vec2(r.x + r.z, r.y + r.w) * 0.5;
  vec2 h = max(vec2(r.z - r.x, r.y - r.w) * 0.5, vec2(0.0001));
  k = min(k, min(h.x, h.y));
  float sx = h.x - k;
  float sy = h.y - k;
  float arc = 1.5708 * k;
  float total = 4.0 * sx + 4.0 * sy + 4.0 * arc;
  float d = fract(s) * total;
  float e1 = sy;
  float e2 = e1 + arc;
  float e3 = e2 + 2.0 * sx;
  float e4 = e3 + arc;
  float e5 = e4 + 2.0 * sy;
  float e6 = e5 + arc;
  float e7 = e6 + 2.0 * sx;
  float e8 = e7 + arc;
  vec2 q = vec2(-h.x, -sy + d - e8);
  if (d < e1) q = vec2(-h.x, d);
  else if (d < e2) q = vec2(-sx, sy) + k * vec2(cos(3.1416 - (d - e1) / k), sin(3.1416 - (d - e1) / k));
  else if (d < e3) q = vec2(-sx + d - e2, h.y);
  else if (d < e4) q = vec2(sx, sy) + k * vec2(cos(1.5708 - (d - e3) / k), sin(1.5708 - (d - e3) / k));
  else if (d < e5) q = vec2(h.x, sy - (d - e4));
  else if (d < e6) q = vec2(sx, -sy) + k * vec2(cos(-(d - e5) / k), sin(-(d - e5) / k));
  else if (d < e7) q = vec2(sx - (d - e6), -h.y);
  else if (d < e8) q = vec2(-sx, -sy) + k * vec2(cos(-1.5708 - (d - e7) / k), sin(-1.5708 - (d - e7) / k));
  return c + q;
}

// Lacet autour de y, puis tangage autour de x.
vec3 turn(vec3 v, vec2 by) {
  float cy = cos(by.x);
  float sy = sin(by.x);
  float cp = cos(by.y);
  float sp = sin(by.y);
  vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
}
`;

const PRELUDE = /* glsl */ `
void main() {
  vec3 n0 = normalize(aNor + 0.0001);
  vec2 EYE = uEye.xy;
  vec2 EYE_HALF = uEye.zw;

  // Ce qu'est cette particule.
  float surface = 1.0 - step(0.5, aKind);
  float isEye = step(0.5, aKind) * (1.0 - step(1.5, aKind));
  float isRing = step(1.5, aKind) * (1.0 - step(2.5, aKind));
  float isTube = step(2.5, aKind) * (1.0 - step(3.5, aKind));
  float isHand = step(3.5, aKind) * (1.0 - step(4.5, aKind));
  float isFace = step(4.5, aKind);
  float isBrow = isFace * (1.0 - step(5.5, aKind));
  float isMouth = step(5.5, aKind) * (1.0 - step(6.5, aKind));
  float isNose = step(6.5, aKind) * (1.0 - step(7.5, aKind));
  float isCheek = step(7.5, aKind);
  float isLimb = isTube + isHand;

  // Où se trouve cette particule sur la figure.
  float hy = aPos.y - CHIN;                    // hauteur au-dessus du menton
  float head = smoothstep(0.08, 0.26, hy);     // 1 sur la tête, 0 sur le corps
  float front = smoothstep(0.0, 0.6, n0.z);    // 1 du côté qui fait face
  float around = atan(aPos.x, aPos.z);         // angle autour de la colonne
  // La page de la figure est aussi large que le buste à cette hauteur : tête, cou, puis pente des épaules.
  float belowChin = CHIN - aPos.y;
  float pageHalf = max(
    uBodyShape.x * 1.08 * smoothstep(0.1, -0.05, belowChin),
    clamp(uBodyShape.y + (belowChin - 0.1) * uBodyShape.w, uBodyShape.y + 0.04, uBodyShape.z)
  );

  // Chaque état ajoute de la lumière ici, et peut décoller des particules de la peau, les déplacer ou les teinter.
  float glow = 0.0;
  float lift = 0.0;
  float fade = 1.0;
  float tint = 0.0;
  vec3 home = aPos;

  // ONDE : un anneau qui part du milieu du visage. Un par frappe de touche, un plus fort quand un travail se termine.
  float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
  float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
  glow += ring * 0.8;
  lift += ring * 0.05;
`;

const EYES = /* glsl */ `
  // LECTURE ET HUMEUR : les yeux. Ils s'ouvrent depuis une ligne fermée, clignent de temps en temps, et en
  // lecture sautent le long d'une ligne de texte comme des yeux qui lisent : quelques arrêts de gauche à droite,
  // puis retour. Avec un visage, l'humeur règle leur ouverture (uFaceEyes) et leur regard (uGaze).
  //
  // ILS SONT FAITS DE LA TÊTE, PAS POSÉS DESSUS. Trois choses : les grains de la peau près de chaque œil sont
  // attirés vers lui, laissant l'orbite plus mince et en retrait ; les grains de l'œil sont de la même taille et
  // pas plus lumineux qu'une tache éclairée de la peau ; et la lumière déborde sur le visage autour.
  float eyeOn = max(uEyes, uFaceEyes);
  float blinkAt = fract(uTime * 0.23);
  float shut = smoothstep(0.0, 0.03, blinkAt) * (1.0 - smoothstep(0.03, 0.09, blinkAt));
  float open = eyeOn * (1.0 - 0.93 * shut);
  float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
  float gaze = (stop - 0.5) * 0.05 * uEyes + uGaze.x;
  if (isEye > 0.5) {
    home.y = EYE.y + (home.y - EYE.y) * open + uGaze.y;
    home.x += gaze;
  }
  float eyeSide = sign(aPos.x - gaze + 0.0001);
  vec2 fromEye = vec2(abs(aPos.x - gaze) - EYE.x, aPos.y - EYE.y);
  // Les deux décroissances se mesurent en tailles d'œil : elles suivent EYE quand les yeux changent de taille.
  vec2 eyeSq = EYE_HALF * EYE_HALF;
  float halo = exp(-(fromEye.x * fromEye.x / (3.2 * eyeSq.x) + fromEye.y * fromEye.y / (10.0 * eyeSq.y)));
  float drawn = open * exp(-(fromEye.x * fromEye.x / (2.0 * eyeSq.x) + fromEye.y * fromEye.y / (4.4 * eyeSq.y))) * front * head * surface;
  // Vers le point le plus proche de la ligne médiane de l'œil.
  float lineX = clamp(fromEye.x, -EYE_HALF.x * 0.8, EYE_HALF.x * 0.8);
  // LE NEZ RESTE ENTIER. Les grains sont attirés par le haut, le bas et le côté extérieur de chaque œil, jamais
  // par l'espace entre les deux : le prendre y laissait une bande nue sur le milieu du visage. Cet espace est
  // légèrement éclairé, pour que les yeux se lisent comme posés dans un même front.
  float outer = smoothstep(EYE.x - 1.7 * EYE_HALF.x, EYE.x - 0.9 * EYE_HALF.x, abs(aPos.x - gaze));
  float bridge = exp(-(aPos.x * aPos.x / (0.5 * EYE.x * EYE.x) + fromEye.y * fromEye.y / (14.0 * eyeSq.y)));
  home.x += eyeSide * (lineX - fromEye.x) * drawn * 0.55 * outer;
  home.y -= fromEye.y * drawn * 0.55 * outer;
  glow += drawn * 0.7 + open * (halo * 0.45 + bridge * 0.22) * front * head * surface;
  lift -= open * halo * outer * front * head * 0.03;
  // Un œil est plus brillant le long de son milieu et s'effile vers ses paupières et ses coins.
  vec2 inEye = vec2(abs(aPos.x) - EYE.x, aPos.y - EYE.y) / EYE_HALF;
  float core = exp(-(inEye.x * inEye.x * 1.1 + inEye.y * inEye.y * 2.6));
`;

const HALO = /* glsl */ `
  // HALO : UN anneau qui flotte au-dessus de la tête, dessiné plein.
  //
  // L'anneau est un cercle autour d'un axe incliné qui tourne lentement autour de la verticale de la tête : son
  // côté bas fait le tour de la tête. Ses particules sont bien plus serrées que leur taille, ce qui en fait une
  // bande de lumière pleine et non un collier de points.
  //
  // Deux choses l'attachent à la tête au lieu de le coller dessus : la partie qui passe derrière est cachée par
  // elle, et l'anneau éclaire les grains de la tête qu'il frôle.
  //
  // uHaloStyle choisit la variante :
  //   0 bande   un anneau fin et plein, incliné, qui tourne
  //   1 disque  un large plateau plat strié, comme l'anneau d'une planète
  //   2 comète  un arc vif qui court, épais à la tête, fin derrière
  //   3 couronne  un petit anneau de niveau, juste au-dessus de la tête
  float isDisc = step(0.5, uHaloStyle) * step(uHaloStyle, 1.5);
  float isComet = step(1.5, uHaloStyle) * step(uHaloStyle, 2.5);
  float isCrown = step(2.5, uHaloStyle);
  float headK = uBodyShape.x / 0.37;
  float ringTip = 0.22 - 0.02 * isDisc - 0.14 * isCrown;
  float ringSwing = uTime * (0.45 - 0.15 * isDisc - 0.2 * isComet - 0.15 * isCrown);
  vec3 ringAxis = vec3(sin(ringTip) * cos(ringSwing), cos(ringTip), sin(ringTip) * sin(ringSwing));
  vec3 ringU = normalize(cross(vec3(0.0, 1.0, 0.0), ringAxis));
  vec3 ringV = cross(ringAxis, ringU);
  // TOUJOURS AU-DESSUS DE LA TÊTE. Le sommet est à CHIN + 1.0 ; le centre de l'anneau est assez haut, et son
  // inclinaison assez faible, pour que son côté bas le dégage encore. Un anneau qui coupe le visage donne
  // l'impression de traverser la tête.
  vec3 ringC = vec3(0.0, CHIN + 1.17 + 0.04 * isDisc + 0.03 * isCrown + 0.015 * sin(uTime * 0.9), 0.0);
  float ringR = uHalo * (0.42 + 0.08 * isDisc - 0.15 * isCrown) * headK;
  float ringHalf = 0.016 + 0.08 * isDisc - 0.004 * isCrown;   // demi-largeur de la bande
  float cometSpeed = 0.32;

  // La lumière que l'anneau jette sur la tête.
  vec3 fromRing = aPos - ringC;
  float off = dot(fromRing, ringAxis);
  vec3 inPlane = fromRing - off * ringAxis;
  float gap = max(abs(length(inPlane) - ringR) - ringHalf, 0.0);
  float shine = exp(-(gap * gap + off * off) / 0.03);
  float castTail = pow(fract(atan(dot(inPlane, ringV), dot(inPlane, ringU)) / 6.283 - uTime * cometSpeed), 2.5);
  glow += uHalo * surface * shine * mix(0.45, 1.3 * castTail, isComet);

  float trail = 0.0;
  if (isRing > 0.5) {
    float angle = aSeed.x * 6.283;
    float across = aSeed.y * 2.0 - 1.0;              // -1 bord intérieur, 1 bord extérieur
    float run = fract(aSeed.x - uTime * cometSpeed);
    float tail = pow(run, 2.5);
    // La comète s'affine vers sa queue, et sa tête est arrondie, pas coupée.
    float width = ringHalf * mix(1.0, (0.25 + 1.5 * tail) * sqrt(smoothstep(1.0, 0.965, run)), isComet);
    float radius = ringR + uHalo * across * width;
    home = ringC
      + radius * (cos(angle) * ringU + sin(angle) * ringV)
      + ringAxis * (aSeed.z - 0.5) * 0.008;

    // Doux aux deux bords, plein au milieu.
    float body = 1.0 - across * across;
    float band = body * (0.7 + 0.2 * sin(angle - uTime * 1.1));
    // Le disque est un plateau translucide : plus terne, plus vif à son bord intérieur, coupé de quelques sillons sombres.
    float groove = smoothstep(-0.2, 0.3, sin(across * 11.0 + 1.0));
    float disc = (0.05 + 0.17 * groove) * (1.0 - 0.45 * aSeed.y) * smoothstep(1.0, 0.8, abs(across));
    float comet = body * (0.04 + 1.5 * tail);
    float crown = body * (0.8 + 0.15 * sin(uTime * 1.6));
    trail = uHalo * mix(mix(mix(band, disc, isDisc), comet, isComet), crown, isCrown);

    // DERRIÈRE LA TÊTE. La tête est proche d'un œuf droit ; une particule d'anneau derrière elle et dans son
    // contour n'est pas dessinée. Loin de la tête, le côté éloigné est seulement atténué : c'est ce qui donne
    // sa profondeur à l'anneau.
    vec2 inHead = vec2(home.x / (0.48 * headK), (home.y - CHIN - 0.52) / 0.56);
    float hidden = smoothstep(0.02, -0.06, home.z) * smoothstep(1.0, 0.86, dot(inHead, inHead));
    trail *= (1.0 - hidden) * mix(0.55, 1.0, smoothstep(-0.3, 0.2, home.z));
  }
`;

const REST = /* glsl */ `
  // MEMBRES. Un bras est un tube le long d'une courbe de l'épaule à la main ; la main est un nœud de grains à
  // son bout, qui peut s'étirer en ligne, en anneau ou en poussière. Les deux sont placés ici, depuis le
  // gréement, dans les unités de la figure mais dans l'espace de l'écran : ils ne tournent pas avec la tête ni
  // le corps, donc une main tombe exactement sur le pixel que la page a visé. Seule l'épaule suit le corps.
  float side = aArm.z;
  float sx = 1.0 - 2.0 * side;
  vec4 armA = mix(uArmA0, uArmA1, side);
  vec4 armB = mix(uArmB0, uArmB1, side);
  vec4 armC = mix(uArmC0, uArmC1, side);
  vec4 armR = mix(uRect0, uRect1, side);
  vec2 shoulder = turn(vec3(sx * uBodyShape.z * 0.8, CHIN - 0.66, 0.0), uBody).xy;
  // Au repos, les mains pendent un peu hors du corps, dans l'ourlet où la figure s'efface : les bras sont là,
  // mais se lisent comme les flancs.
  vec2 restHand = shoulder + vec2(sx * 0.12, -1.1);
  vec2 hand = mix(restHand, armA.xy, armA.z);
  vec2 limb = hand - shoulder;
  float reachLen = max(length(limb), 0.0001);
  vec2 outward = vec2(-limb.y, limb.x) / reachLen * sx;
  vec2 elbow = (shoulder + hand) * 0.5 + outward * mix(0.06, armA.w, armA.z) * reachLen;
  float along = aArm.x;
  vec2 spine = mix(mix(shoulder, elbow, along), mix(elbow, hand, along), along);
  vec2 heading = normalize(mix(elbow - shoulder, hand - elbow, along) + 0.00001);
  vec2 sideways = vec2(-heading.y, heading.x);
  float phi = aArm.y * 6.283;
  float girth = mix(0.075, 0.05, along);
  vec3 tubeP = vec3(spine + sideways * cos(phi) * girth, 0.05 + sin(phi) * girth);
  vec3 tubeN = vec3(sideways * cos(phi), sin(phi));

  // La main, et ce que ses grains peuvent devenir.
  vec3 knotDir = normalize(aSeed - 0.5 + 0.0001);
  vec3 knot = knotDir * 0.05 * pow(aArm.y, 0.33);
  vec2 handP = hand + knot.xy;
  // Une LIGNE, qui pousse depuis la main : un cœur vif de quelques pixels, avec un quart des grains étalés
  // plus large en halo doux.
  float dusty = step(0.45, aSeed.x) * armC.x;
  float lineW = smoothstep(along * 0.5, along * 0.5 + 0.5, armB.z) * (1.0 - dusty);
  vec2 run = armB.xy - hand;
  vec2 runN = vec2(-run.y, run.x) / max(length(run), 0.0001);
  float glowGrain = step(aSeed.z, 0.25);
  vec2 lineP = hand + run * along + runN * (aArm.y - 0.5) * uPx * mix(2.2, 16.0, glowGrain);
  // Un ANNEAU autour d'un rectangle, rempli depuis la main : les grains du début de la boucle partent d'abord.
  float ringW = smoothstep(along * 0.6, along * 0.6 + 0.4, armB.w);
  vec2 ringP = roundRect(along + 0.01 * sin(uTime * 0.6), armR, 10.0 * uPx)
    + (vec2(aArm.y, aSeed.z) - 0.5) * uPx * 4.0;
  // De la POUSSIÈRE, qui s'échappe de la main et dérive en arrière et vers le haut en s'effaçant.
  float age = fract(uTime * 1.3 + aSeed.y * 5.0);
  vec2 puff = (vec2(aSeed.z, aArm.y) - 0.5) * 2.0;
  vec2 dustP = hand + (puff * 14.0 + vec2(-22.0, 12.0) * age) * age * uPx;
  vec2 extP = mix(mix(handP, lineP, lineW), ringP, ringW);
  extP = mix(extP, dustP, dusty);

  // Dérive au repos : chaque particule erre d'un cheveu autour de sa place, la figure n'est jamais parfaitement immobile.
  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );
  vec3 p = home + (drift * 0.007 + n0 * lift) * surface;

  // POSE. La tête tourne autour de la base du cou, et la rotation s'efface le long du cou : il plie au lieu de
  // cisailler. Puis toute la figure tourne, un peu, avec elle.
  float bend = smoothstep(-0.05, 0.3, hy);
  vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);
  p = turn(p - pivot, uHead * bend);
  vec3 n = turn(n0, uHead * bend);
  // L'inclinaison est le geste qui se lit sur une tête sans visage : le tour d'un œuf lisse est presque invisible, une inclinaison non.
  float cr = cos(uRoll * bend);
  float sr = sin(uRoll * bend);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z) + pivot;
  n = vec3(cr * n.x - sr * n.y, sr * n.x + cr * n.y, n.z);
  p = turn(p, uBody);
  n = turn(n, uBody);

  // Les membres remplacent tout cela par leur propre place. \`aPos\` est l'endroit où les ressorts les tiennent,
  // l'origine une fois arrivés : les bras s'assemblent donc depuis la poussière avec le reste de la figure.
  vec3 limbP = mix(tubeP + vec3(drift.xy * 0.004, 0.0), vec3(extP, knot.z * (1.0 - max(lineW, ringW))), isHand) + aPos;
  p = mix(p, limbP, isLimb);
  n = mix(n, mix(tubeN, knotDir, isHand), isLimb);

  // QUAND IL TIENT QUELQUE CHOSE. Le buste garde sa forme (tête, cou et épaules en pente intacts) et pose sa
  // ligne de coupe sur le bord haut de la boîte. Deux choses font lire la boîte comme DANS le corps :
  //   1. LES CÔTÉS S'ÉVASENT DANS LE BORD. Sur les derniers FILLET_Y au-dessus du bord, le corps s'élargit
  //      selon un quart d'ellipse, de FILLET_X au bord, de sorte que chaque côté se courbe et se pose à plat.
  //   2. LE CORPS SE PROLONGE DANS LA BOÎTE. La bande du buste juste sous la coupe (SINK de profondeur) n'est
  //      pas prise pour le cadre ; elle reste et s'efface dans l'ourlet.
  // BUST_HALF est la demi-largeur du buste à la coupe, en unités de forme.
  float FILLET_X = 0.4;
  float FILLET_Y = 0.26;
  float BUST_HALF = uBodyShape.z * 1.1;
  float filletU = clamp(1.0 - (p.y - HUG_CUT) / FILLET_Y, 0.0, 1.0);
  float flare = FILLET_X * (1.0 - sqrt(1.0 - filletU * filletU));
  p.x *= 1.0 + flare / BUST_HALF * surface * (1.0 - isLimb) * uHugOn.x;

  float persp = CAMERA / (CAMERA - p.z);
  vec2 screen = p.xy * persp;

  // L'ÉTREINTE. La figure verse une partie d'elle-même autour d'un rectangle de la page (la zone de saisie,
  // puis le document) et le tient dans son propre corps. Tout ce qui est sous la ligne d'épaules part, et
  // environ un quart de la tête et des épaules aussi : la figure s'amincit à mesure que le cadre se remplit.
  //
  // IL FAUT QUE ÇA SE LISE COMME UN SEUL CORPS. Chaque grain part de là où il est sur la figure, descend au bord
  // haut sous lui et le suit jusqu'à sa place : on voit le cadre jaillir du corps. Les grains ne s'arrêtent
  // jamais : ils coulent sans cesse depuis sous le cou le long des deux côtés, comme si le corps l'alimentait.
  // Les épaules continuent telles quelles, posées sur le bord haut. Et le cadre brille vers l'intérieur.
  float hugPick = fract(aSeed.x * 17.3 + aSeed.y * 5.1);
  float hugGrain = surface * max(step(aPos.y, HUG_CUT - HUG_SINK), step(hugPick, 0.26));
  vec2 hugMid = vec2(uHug.x + uHug.z, uHug.y + uHug.w) * 0.5;
  vec2 hugHalf = max(vec2(uHug.z - uHug.x, uHug.y - uHug.w) * 0.5, vec2(0.0001));
  float hugK = min(uHugFlow.z, min(hugHalf.x, hugHalf.y));
  float hugPer = 4.0 * (hugHalf.x - hugK) + 4.0 * (hugHalf.y - hugK) + 6.2832 * hugK;
  // roundRect part du milieu du côté gauche ; ceci est le milieu du haut.
  float hugTop = ((hugHalf.y - hugK) + 1.5708 * hugK + (hugHalf.x - hugK)) / hugPer;
  // Chaque grain a son tour pour partir : le cadre se remplit en flux.
  float hugTurn = fract(aSeed.y * 3.7 + aSeed.z);
  float hugGo = clamp(uHugOn.x * 1.6 - hugTurn * 0.6, 0.0, 1.0);
  // Jusqu'où il est parti : 0 au milieu du haut, 1 au milieu du bas.
  float hugSide = mix(-1.0, 1.0, step(0.0, aPos.x));
  float hugFrom = clamp(abs(aPos.x) / (hugPer * 0.5), 0.0, 1.0);
  // FIXE OU QUI COULE. Pendant la saisie le cadre est fixe, pour ne pas distraire de ce qui s'écrit ; il coule
  // quand il y a du travail. Le flux est une phase que le moteur fait avancer, il peut donc s'arrêter et
  // repartir sans saut.
  float hugTo = fract(abs(aSeed.x - 0.5) * 2.0 + uHugFlow.y * 0.016);
  float hugFar = mix(hugFrom, hugTo, smoothstep(0.25, 1.0, hugGo));
  float hugW = hugGrain * smoothstep(0.0, 0.3, hugGo);
  // Un cœur fin et vif, et quatre grains sur dix étalés plus large en halo.
  float hugSoft = step(aSeed.z, 0.4);
  vec2 hugJit = vec2(sin(aSeed.y * 91.7), cos(aSeed.y * 57.3)) * fract(aSeed.z * 7.31);
  vec2 hugP = roundRect(hugTop + hugSide * hugFar * 0.5, uHug, uHugFlow.z);
  // Le halo tombe vers l'intérieur, sur ce qui est tenu.
  vec2 hugQ = (hugP - hugMid) / hugHalf;
  float hugUpright = step(abs(hugQ.y), abs(hugQ.x));
  vec2 hugIn = -mix(vec2(0.0, sign(hugQ.y)), vec2(sign(hugQ.x), 0.0), hugUpright);
  // Pas le long du haut : ce bord est celui où le corps rejoint la boîte, et tout ce qui est dessous est sur le contenu.
  hugIn *= mix(1.0, 0.0, (1.0 - hugUpright) * step(0.0, hugQ.y));
  float hugDeep = fract(aSeed.z * 23.7);
  hugDeep *= hugDeep;
  // Fixe, le cadre est une ligne fine sur le bord de la boîte avec un halo doux juste dedans ; qui coule, il se
  // relâche et son halo va plus loin.
  hugP += (hugJit * mix(1.4, mix(3.5, 7.0, uHugFlow.x), hugSoft) + drift.xy * 1.2 * uHugFlow.x
    + hugIn * hugSoft * hugDeep * mix(16.0, 24.0, uHugFlow.x)) * uPx;
  // LE BALAYAGE. Certains grains du cadre le quittent pour une ligne en travers du rectangle que la page
  // descend à mesure qu'elle lit ; quelques-uns traînent au-dessus.
  float scanW = uHugOn.y * step(0.84, aSeed.z);
  float scanWake = step(aSeed.y, 0.45) * fract(aSeed.y * 13.7);
  vec2 scanP = vec2(mix(uHug.x, uHug.z, fract(aSeed.x * 3.0 + aSeed.y)), uHugOn.z)
    + vec2(0.0, (hugJit.y * 1.2 + scanWake * 30.0) * uPx);
  hugP = mix(hugP, scanP, scanW);
  screen = mix(screen, hugP, hugW);

  // CURSEUR. Les particules s'écartent autour du curseur et s'éclairent près de lui.
  vec2 away = screen - uPointer.xy;
  float near = exp(-dot(away, away) * 14.0) * uPointer.z * (1.0 - isLimb);
  screen += normalize(away + 0.0001) * near * 0.09;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  // ÉCLAIRAGE. Un solide noir et brillant : presque sombre là où la surface fait face au spectateur, vif le
  // long du contour où elle s'en détourne, avec une douce lumière principale en haut à gauche. Les surfaces
  // tournées contre la caméra sont presque supprimées, ce qui fait lire un nuage de points comme un solide.
  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  // Un faible rebond d'en bas et de face. Il n'éclaire que les surfaces tournées vers le bas — le dessous de la
  // mâchoire — ce qui sépare le menton du cou derrière lui.
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  float light = 0.07 + 0.45 * key * key + 1.1 * rim + 0.7 * pow(bounce, 3.0);
  // Quand un motif s'affiche, le reste de la surface s'efface devant lui.
  light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyes))));
  light += glow + near * 0.45;
  // Un trait donne sa propre lumière et n'en prend aucune à la scène : sombre tant que son état est éteint, puis
  // plein. Un œil fermé reste une fine ligne quand un visage est dessiné.
  float eyeLit = max(open, 0.5 * uFaceOn);
  light = mix(light, 0.8 * eyeLit * core, isEye);
  float faceGain = isBrow * uFaceGain.x + isMouth * uFaceGain.y + isNose * uFaceGain.z + isCheek * uFaceGain.w;
  light = mix(light, faceGain * uFaceOn * (0.65 + 0.35 * aSeed.y), isFace);
  // En veille, presque toute la lumière s'éteint, et ce qui reste respire.
  light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
  light *= fade;
  light *= mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing));
  // L'OURLET. Le corps ne finit pas sur un bord : de la poitrine vers le bas il s'efface régulièrement dans
  // le noir, et a disparu avant que la surface ne s'arrête. Un bras s'efface dans l'ourlet comme le corps tant
  // qu'il pend, et cesse de s'effacer quand il se tend.
  float hemY = mix(aPos.y, mix(tubeP.y, hand.y, isHand), isLimb);
  float hem = smoothstep(-1.0, -0.3, hemY);
  // La RELECTURE écrit sur tout le corps : l'ourlet y commence bien plus bas, la poitrine et le ventre restent
  // éclairés et seule la dernière bande s'efface.
  hem = mix(hem, smoothstep(-0.92, -0.62, hemY), uRows);
  // UN BRAS QUI PEND N'EST PAS DESSINÉ DU TOUT. Il est dans le contour du corps, où ses bords éclairés se
  // lisaient comme des traits parasites sur la poitrine ; il apparaît sur le premier quart d'une portée.
  // QUAND IL TIENT, le corps est éclairé jusqu'au bord de la boîte, de sorte que la courbe où il la rejoint se
  // voit ; sous le bord il s'efface en un demi-ovale doux (plein au milieu du bord, nul sur les côtés et à
  // HUG_SINK de profondeur), de sorte que la part dans la boîte n'a pas de côtés durs.
  float heldDepth = (HUG_CUT - p.y) / HUG_SINK;
  float heldOval = length(vec2(p.x / (BUST_HALF + FILLET_X), max(heldDepth, 0.0)));
  float heldHem = mix(mix(0.6, 1.0, smoothstep(HUG_CUT, HUG_CUT + 0.3, hemY)),
    0.6 * (1.0 - smoothstep(0.15, 1.0, heldOval)), step(0.0, heldDepth));
  hem = mix(hem, max(hem * step(heldDepth, 0.0), heldHem), uHugOn.x * surface);
  float reaching = smoothstep(0.0, 0.25, armA.z);
  light *= mix(hem, mix(hem, 1.0, armA.z) * reaching, isLimb);
  light *= 0.85 + 0.15 * sin(uTime * 1.3 + aSeed.x * 40.0);
  // Les anneaux sont de la lumière : ni ombrés, ni cachés par l'orientation.
  light = mix(light, trail, isRing);
  // Les grains s'empilent quand la figure est petite ; chacun donne moins de lumière.
  light *= mix(uDensity, 1.0, isHand);
  // Une main devenue autre chose est de la lumière aussi : une ligne au cœur vif et au halo doux, un anneau
  // qui respire, de la poussière qui s'efface.
  float lineLight = mix(0.85, 0.16, glowGrain);
  float ringLight = 0.42 + 0.2 * sin(uTime * 2.2 + along * 18.0);
  // Une main au repos tasse des milliers de grains en un nœud ; chacun donne une fraction de la lumière, sinon
  // la main serait un disque blanc.
  float handLight = mix(light * 0.22, mix(lineLight, ringLight, ringW), max(lineW, ringW));
  handLight = mix(handLight, (1.0 - age) * 0.75, dusty);
  light = mix(light, handLight, isHand);

  // Le cadre est de la lumière, pas de la surface : une onde lente court des épaules au bas. Un long cadre a
  // moins de grains au pixel, donc chacun donne plus. Les grains encore en route sont plus vifs, ce qui montre le
  // flux ; là où le flux boucle du bas vers le haut ils s'effacent puis reviennent.
  float hugDense = clamp(hugPer / uPx / 2400.0, 0.3, 1.8) * uHugGain;
  float hugLight = (0.3 + 0.18 * uHugFlow.x * sin(hugFar * 16.0 - uHugFlow.y * 2.2)) * mix(1.0, 0.3 * (1.0 - hugDeep), hugSoft) * hugDense;
  // Là où le flux boucle il s'efface et revient ; fixe, il n'y a pas de couture.
  hugLight *= mix(1.0, smoothstep(0.0, 0.05, hugTo) * smoothstep(1.0, 0.95, hugTo), uHugFlow.x);
  hugLight = mix(0.5, hugLight, smoothstep(0.5, 1.0, hugGo));
  hugLight = mix(hugLight, mix(0.5, 0.16 * (1.0 - scanWake), step(0.001, scanWake)), scanW);
  // Sous le corps le bord haut est presque éteint : là, le corps se prolonge dans la boîte, et une ligne vive
  // en travers le couperait.
  float hugUnder = (1.0 - hugUpright) * step(0.0, hugQ.y)
    * smoothstep(BUST_HALF + FILLET_X + 0.1, BUST_HALF - 0.1, abs(hugP.x)) * (1.0 - scanW);
  hugLight *= 1.0 - 0.85 * hugUnder;
  light = mix(light, hugLight, hugW);

  // DERRIÈRE QUELQUE CHOSE. Le buste n'est pas dessiné dans le rectangle qui l'occulte ; un membre réglé pour
  // occulter y est caché aussi, sauf dans une bande le long de ses bords.
  float inside = step(uOcc.x, screen.x) * step(screen.x, uOcc.z) * step(uOcc.w, screen.y) * step(screen.y, uOcc.y);
  vec4 core4 = uOcc + vec4(uOccOn.y, -uOccOn.y, -uOccOn.y, uOccOn.y);
  float deep = step(core4.x, screen.x) * step(screen.x, core4.z) * step(core4.w, screen.y) * step(screen.y, core4.y);
  light *= 1.0 - mix(inside * uOccOn.x * (1.0 - hugW), deep * armC.z, isLimb);

  // La couleur vient du thème : l'encre, et l'accent pour la chaleur d'une main et pour les états qui s'en teintent.
  vColor = mix(uInk, uAccent, clamp(tint + armC.y * isHand, 0.0, 1.0));

  // Les grains changent à peine de taille avec la luminosité ; la lumière passe par l'opacité de chacun et par
  // leur recouvrement.
  float bodySize = max(1.0, uSize * (0.8 + 0.7 * light) * persp * (0.75 + 0.5 * aSeed.y) * (1.0 + isRing * (1.0 + 3.0 * isDisc)));
  // Quand une main s'étire sur la page, ses grains gardent une taille fixe à l'écran, quelle que soit celle de la figure.
  float fxSize = uDpr * (1.0 + 0.8 * aSeed.y);
  gl_PointSize = mix(bodySize, max(bodySize, fxSize), isHand * max(max(lineW, ringW), dusty));
  gl_PointSize = mix(gl_PointSize, fxSize, hugW);
  vAlpha = clamp(light, 0.0, 1.0);
}
`;

function patterns(stage: 1 | 2 | 3) {
  return STATE_DEFINITIONS.filter((state) => state.stage === stage)
    .map((state) => STATE_PATTERNS[state.id] ?? '')
    .join('\n');
}

/** Le vertex shader complet : les motifs des états sont pris dans le registre, dans l'ordre de leurs étages. */
export const VERTEX_SHADER = [HEADER, PRELUDE, patterns(1), EYES, patterns(2), patterns(3), HALO, REST].join('\n');

export const FRAGMENT_SHADER = /* glsl */ `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.25, d) * vAlpha;
  // Prémultiplié : la couleur d'encre du thème, ou l'accent.
  gl_FragColor = vec4(vColor * a, a);
}
`;
