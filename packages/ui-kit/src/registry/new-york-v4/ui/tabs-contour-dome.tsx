'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from 'cn';

// =============================================================================
//  Tabs — « Contour Dome » (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Portage de « Liquid Glass Contour Navigation » (MIT, Troy Lorents /
//  AutomateFlows) sur l'architecture du kit. Barre de sections pour pages
//  longues : une ligne continue court le long du verre et s'élève en un dôme
//  arrondi autour de l'élément courant. Le dôme est mesuré sur l'élément lui-même
//  (il épouse toujours son icône et son libellé) ; au changement, le bord de
//  tête part le premier et le bord de queue suit : le dôme s'étire vers sa
//  destination. Verre clair par défaut : la page se courbe et se frange au
//  bord (réfraction rendue par Chromium ; ailleurs, verre dépoli).
//
//  ── Deux orientations, un seul design ───────────────────────────────────────
//  `orientation="horizontal | vertical"`. La ligne est générée dans le repère
//  horizontal puis transposée : en vertical la barre devient une colonne, la
//  ligne court le long de son bord et le dôme se bombe vers l'intérieur.
//  `contourSide` choisit le bord porteur de la ligne (bas/haut, droite/gauche).
//
//  ── Sticky ──────────────────────────────────────────────────────────────────
//  La barre est collée (position: sticky) par défaut : elle ne défile pas tant
//  que le contenu de la section courante n'est pas terminé, quelle que soit
//  l'orientation. Aucun ancêtre ne doit avoir overflow hidden/auto entre la
//  barre et le conteneur de scroll. `sticky`, `stickyOffset`.
//
//  ── Utilisation ─────────────────────────────────────────────────────────────
//   · Contrôlé : `activeId` ; non contrôlé : `defaultActiveId` + `onActiveChange`.
//     `useSectionSpy` (exporté) déduit la section visible du scroll.
//   · Les éléments sont de vrais liens ; `onNavigate` pour les routeurs clients.
//   · Les longues listes défilent dans la barre et gardent l'élément courant visible.
//
//  ── Configuration (tout est optionnel) ──────────────────────────────────────
//   Verre       preset · glass (blur, opacity, saturation, tint, edge,
//               distortion) · theme · accent
//   Dôme        contourHeight · contourSide · dome (shoulder, crown, reach) ·
//               line (width, glow, area)
//   Mise en page orientation · size · thickness · radius · fill · align ·
//               maxSize · itemMin · labels
//   Animation   motion · effects (speed, stretch)
//   Sticky      sticky · stickyOffset
//   Slots       className · classNames · style
//
//  ── CSS ─────────────────────────────────────────────────────────────────────
//  Feuille injectée UNE fois dans <head>, classes préfixées `egen-tcd*`, toutes
//  les règles en `:where()` (spécificité 0) : les utilitaires Tailwind du
//  consommateur (non layerés dans le core) l'emportent toujours. Couleurs
//  prises au thème hôte (--card, --card-foreground, --primary, --ring).
//  Aucune dépendance d'exécution hors React.
// =============================================================================

/* =============================================================================
 *  Types publics
 * ========================================================================== */

type TabsContourOrientation = 'horizontal' | 'vertical';
type TabsContourSize = 'sm' | 'md' | 'lg';
type TabsContourPresetName = 'clear' | 'frost' | 'crystal' | 'smoke' | 'aurora' | 'sunset' | 'mint';

interface TabsContourItem {
  id: string;
  label: string;
  href: string;
  /** Icône optionnelle au-dessus du libellé (ex. une icône lucide-react). */
  icon?: ReactNode;
  /** Affiché en pastille et lu à voix haute, ex. « mis à jour cette semaine ». */
  badge?: string;
}

interface TabsContourGlass {
  /** Flou d'arrière-plan en px, 0 à 40. Défaut 8 : léger dépoli qui garde les libellés lisibles sur du texte. */
  blur?: number;
  /** Part de la couleur de carte qui remplit le verre, 0 à 0,95. Défaut 0,58. */
  opacity?: number;
  /** Saturation de l'arrière-plan, 0,5 à 2. Défaut 1,5. */
  saturation?: number;
  /** Couleur CSS quelconque. Défaut : couleur de carte du thème hôte. */
  tint?: string;
  /** Force du liseré spéculaire, 0 à 1. Défaut 1. */
  edge?: number;
  /** Réfraction du bord en px (Chromium uniquement), 0 à 60. Défaut 16. */
  distortion?: number;
}

/** Forme du dôme (px). */
interface TabsContourDomeShape {
  /** Largeur de l'épaulement qui quitte le sol. Défaut 16. */
  shoulder?: number;
  /** Rayon de la couronne (dôme plein si l'élément est plus court). Défaut 36. */
  crown?: number;
  /** Marge entre le contenu de l'élément et le dôme. Défaut 8. */
  reach?: number;
}

/** Aspect du trait. */
interface TabsContourLine {
  /** Épaisseur du trait (px). Défaut 1,5. */
  width?: number;
  /** Halo lumineux sous le trait. Défaut true. */
  glow?: boolean;
  /** Remplissage dégradé sous le dôme. Défaut true. */
  area?: boolean;
}

interface TabsContourEffects {
  /** Multiplicateur de vitesse du déplacement, 0,5 à 2. Défaut 1. */
  speed?: number;
  /** Retard du bord de queue sur le bord de tête, 0 à 1. Défaut 0,5. */
  stretch?: number;
}

type TabsContourSlot = 'root' | 'bar' | 'surface' | 'scroll' | 'link' | 'label' | 'icon' | 'badge';

interface TabsContourDomeProps {
  items: TabsContourItem[];
  /** Section en vue. Sans elle (et sans defaultActiveId), la ligne reste plate. */
  activeId?: string;
  /** Section active au départ (mode non contrôlé). */
  defaultActiveId?: string;
  /** Appelé quand l'utilisateur choisit un élément. */
  onActiveChange?: (id: string) => void;
  /** Nom accessible du repère de navigation. */
  label?: string;
  /** Orientation. Défaut : 'horizontal'. */
  orientation?: TabsContourOrientation;
  /** Bord porteur de la ligne : `end` (bas / droite, défaut) ou `start` (haut / gauche). */
  contourSide?: 'start' | 'end';
  /** Hauteur du dôme, 0 à 1. Défaut 1 : enveloppe tout le libellé. */
  contourHeight?: number;
  /** Alias de `contourHeight`, conservé pour les versions précédentes. */
  effectIntensity?: number;
  /** Forme du dôme. */
  dome?: TabsContourDomeShape;
  /** Aspect du trait. */
  line?: TabsContourLine;
  /** Identité du verre prête à l'emploi. Défaut : 'clear'. */
  preset?: TabsContourPresetName;
  /** Surcharge fine du verre, par-dessus `preset`. */
  glass?: TabsContourGlass;
  /** Force un schéma. Sans elle, suit le thème hôte. */
  theme?: 'light' | 'dark';
  /** Couleur de la ligne. Défaut : couleur primaire du thème hôte. */
  accent?: string;
  /** Gabarit : épaisseur de la barre (sm 40/56, md 48/64, lg 56/72 px, sans/avec icônes). Défaut : 'md'. */
  size?: TabsContourSize;
  /** Épaisseur de la barre en px (prioritaire sur `size`). */
  thickness?: number;
  /** Rayon de la barre (px ou longueur CSS). Défaut : pilule complète. */
  radius?: number | string;
  /** Occupe tout l'axe disponible et répartit les éléments. Défaut : false. */
  fill?: boolean;
  /** Placement de la barre dans son conteneur. Défaut : centre en horizontal, début en vertical. */
  align?: 'start' | 'center' | 'end';
  /** Taille maximale de la barre sur son axe (px ou longueur CSS) ; au-delà, elle défile. Défaut : 100 %. */
  maxSize?: number | string;
  /** Taille minimale de chaque élément sur l'axe (px). Défaut : 44 (74 avec icônes en horizontal, 64 en vertical). */
  itemMin?: number;
  /** `hidden` masque les libellés visuellement (icônes seules) en les gardant pour les lecteurs d'écran. Défaut : 'show'. */
  labels?: 'show' | 'hidden';
  /** Barre collée pendant le défilement. Défaut : true. */
  sticky?: boolean;
  /** Distance au bord haut du conteneur de scroll quand la barre est collée (px ou longueur CSS). Défaut : 0. */
  stickyOffset?: number | string;
  /** `false` coupe l'animation de déplacement (les utilisateurs « mouvement réduit » ne l'ont jamais). */
  motion?: boolean;
  effects?: TabsContourEffects;
  /** Pour les routeurs clients et la gestion du scroll : appelez event.preventDefault() pour reprendre la main. */
  onNavigate?: (item: TabsContourItem, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  /** Classes de chaque zone. */
  classNames?: Partial<Record<TabsContourSlot, string>>;
  style?: CSSProperties;
}

/* =============================================================================
 *  Presets du verre
 * ========================================================================== */

interface TabsContourPreset {
  glass: Required<Omit<TabsContourGlass, 'tint'>> & Pick<TabsContourGlass, 'tint'>;
  accent?: string;
  theme?: 'light' | 'dark';
}

/**
 * Identités du verre. `clear` reproduit à l'identique le rendu d'origine ;
 * les autres sont des identités prêtes à l'emploi (surchargeables via `glass`, `accent`, `theme`).
 */
const tabsContourPresets: Record<TabsContourPresetName, TabsContourPreset> = {
  clear: { glass: { blur: 8, opacity: 0.58, saturation: 1.5, edge: 1, distortion: 16 } },
  frost: { glass: { blur: 20, opacity: 0.72, saturation: 1.2, edge: 0.7, distortion: 0 } },
  crystal: { glass: { blur: 2, opacity: 0.3, saturation: 1.7, edge: 1, distortion: 32 } },
  smoke: {
    glass: { blur: 14, opacity: 0.72, saturation: 1.1, edge: 0.6, distortion: 10, tint: '#0b1220' },
    accent: '#93c5fd',
    theme: 'dark',
  },
  aurora: {
    glass: { blur: 10, opacity: 0.5, saturation: 1.8, edge: 1, distortion: 20, tint: '#e0f2fe' },
    accent: '#8b5cf6',
  },
  sunset: {
    glass: { blur: 10, opacity: 0.52, saturation: 1.7, edge: 1, distortion: 18, tint: '#fff1e6' },
    accent: '#f97316',
  },
  mint: {
    glass: { blur: 9, opacity: 0.5, saturation: 1.6, edge: 0.9, distortion: 16, tint: '#ecfdf5' },
    accent: '#10b981',
  },
};

/** Épaisseur de la barre selon le gabarit : sans icônes / avec icônes / icônes seules. */
const SIZES: Record<TabsContourSize, { text: number; icons: number; iconOnly: number }> = {
  sm: { text: 40, icons: 56, iconOnly: 44 },
  md: { text: 48, icons: 64, iconOnly: 52 },
  lg: { text: 56, icons: 72, iconOnly: 60 },
};

const clamp = (value: number | undefined, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

const cssLength = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

/* =============================================================================
 *  La ligne : à plat le long du sol, puis un dôme arrondi sur l'élément courant.
 *  Générée dans le repère horizontal ; la transposition (vertical) et le choix
 *  du bord sont appliqués par une matrice SVG (voir frameMatrix).
 * ========================================================================== */

function contour(
  width: number,
  left: number,
  right: number,
  crest: number,
  floor: number,
  shoulder: number,
  crownMax: number,
) {
  // Une anse courte au pied et longue à la couronne : la ligne s'évase hors du sol
  // et roule sur l'élément. Les éléments courts se referment en dôme plein.
  const crown = Math.min(crownMax, (right - left) / 2);
  const run = shoulder + crown;
  const foot = run * 0.42;
  const roll = run * 0.62;
  return (
    `M0 ${floor}H${left - shoulder}` +
    `C${left - shoulder + foot} ${floor} ${left + crown - roll} ${crest} ${left + crown} ${crest}` +
    `H${right - crown}` +
    `C${right - crown + roll} ${crest} ${right + shoulder - foot} ${floor} ${right + shoulder} ${floor}H${width}`
  );
}

/** Matrice SVG qui place le repère horizontal sur l'orientation et le bord choisis. */
function frameMatrix(vertical: boolean, start: boolean, thickness: number) {
  if (!vertical) return start ? `matrix(1 0 0 -1 0 ${thickness})` : undefined;
  return start ? `matrix(0 1 -1 0 ${thickness} 0)` : 'matrix(0 1 1 0 0 0)';
}

/* =============================================================================
 *  Feuille de style (injectée une seule fois dans <head>)
 *  Tout en :where() — spécificité 0 : les classes du consommateur gagnent.
 * ========================================================================== */

const STYLE_ID = 'egen-tabs-contour-dome-styles';

const CONTOUR_CSS = `
:where(.egen-tcd) {
  --egen-tcd-card: var(--card, var(--color-card, Canvas));
  --egen-tcd-ink: var(--card-foreground, var(--foreground, CanvasText));
  --egen-tcd-accent: var(--primary, var(--color-primary, Highlight));
  --egen-tcd-focus: color-mix(in srgb, var(--ring, Highlight) 35%, var(--egen-tcd-ink));
  --egen-tcd-tint: var(--egen-tcd-card);
  --egen-tcd-halo: color-mix(in srgb, var(--egen-tcd-card) 92%, transparent);
  /* Sans le filtre de réfraction, le verre clair n'est qu'un trou : il retombe sur du dépoli. */
  --egen-tcd-frost: max(var(--egen-tcd-blur), 14px);
  --egen-tcd-fill: max(var(--egen-tcd-opacity), 0.66);
  --egen-tcd-light: #fff;
  --egen-tcd-shade: #000;
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
  color: var(--egen-tcd-ink);
  font: inherit;
}
:where(.egen-tcd[data-theme='light']) {
  color-scheme: light;
}
:where(.egen-tcd[data-theme='dark']) {
  color-scheme: dark;
}
:where(.egen-tcd[data-theme]) {
  --egen-tcd-card: Canvas;
  --egen-tcd-ink: CanvasText;
}
:where(.egen-tcd[data-lensed]) {
  --egen-tcd-frost: var(--egen-tcd-blur);
  --egen-tcd-fill: var(--egen-tcd-opacity);
}
:where(.egen-tcd[data-orientation='vertical']) {
  inline-size: fit-content;
  align-self: flex-start;
}
:where(.egen-tcd[data-sticky='true']) {
  position: sticky;
  top: var(--egen-tcd-sticky-top, 0px);
  z-index: var(--egen-tcd-z, 20);
}
:where(.egen-tcd *) {
  box-sizing: border-box;
}
:where(.egen-tcd *)::before,
:where(.egen-tcd *)::after {
  box-sizing: border-box;
}

/* ---------- barre ---------- */
:where(.egen-tcd-bar) {
  position: relative;
  inline-size: fit-content;
  max-inline-size: var(--egen-tcd-max, 100%);
  block-size: var(--egen-tcd-size);
  margin-inline: auto;
  border-radius: var(--egen-tcd-radius, 9999px);
}
:where(.egen-tcd-bar[data-align='start']) {
  margin-inline: 0 auto;
}
:where(.egen-tcd-bar[data-align='end']) {
  margin-inline: auto 0;
}
:where(.egen-tcd-bar[data-fill='true']) {
  inline-size: 100%;
}
:where(.egen-tcd-bar[data-orientation='vertical']) {
  display: flex;
  flex-direction: column;
  inline-size: fit-content;
  max-inline-size: none;
  block-size: fit-content;
  max-block-size: var(--egen-tcd-max, 100%);
  margin-inline: 0;
  margin-block: 0 auto;
}
:where(.egen-tcd-bar[data-orientation='vertical'][data-align='center']) {
  margin-block: auto;
}
:where(.egen-tcd-bar[data-orientation='vertical'][data-align='end']) {
  margin-block: auto 0;
}
:where(.egen-tcd-bar[data-orientation='vertical'][data-fill='true']) {
  block-size: 100%;
}
:where(.egen-tcd-surface) {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background:
    linear-gradient(to bottom, color-mix(in srgb, var(--egen-tcd-light) 14%, transparent), transparent 70%),
    color-mix(in srgb, var(--egen-tcd-tint) calc(var(--egen-tcd-fill) * 100%), transparent);
  -webkit-backdrop-filter: blur(var(--egen-tcd-frost)) saturate(var(--egen-tcd-saturation)) brightness(1.04);
  backdrop-filter: blur(var(--egen-tcd-frost)) saturate(var(--egen-tcd-saturation)) brightness(1.04);
  box-shadow:
    inset 1px 1px 0 color-mix(in srgb, var(--egen-tcd-light) calc(var(--egen-tcd-edge) * 90%), transparent),
    inset -1px -1px 0 color-mix(in srgb, var(--egen-tcd-light) calc(var(--egen-tcd-edge) * 60%), transparent),
    inset 0 0 0 1px color-mix(in srgb, var(--egen-tcd-light) calc(var(--egen-tcd-edge) * 24%), transparent),
    inset 0 6px 10px -6px color-mix(in srgb, var(--egen-tcd-light) calc(var(--egen-tcd-edge) * 55%), transparent),
    0 0 0 1px color-mix(in srgb, var(--egen-tcd-shade) 9%, transparent),
    0 14px 28px -18px color-mix(in srgb, var(--egen-tcd-shade) 55%, transparent);
  pointer-events: none;
}
:where(.egen-tcd[data-lensed] .egen-tcd-surface) {
  backdrop-filter: var(--egen-tcd-lens, blur(0px)) blur(var(--egen-tcd-frost)) saturate(var(--egen-tcd-saturation))
    brightness(1.04);
}
:where(.egen-tcd-scroll) {
  position: relative;
  block-size: 100%;
  overflow: auto hidden;
  border-radius: inherit;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
  mask-image: linear-gradient(
    to right,
    transparent,
    black var(--egen-tcd-fade-start, 0px),
    black calc(100% - var(--egen-tcd-fade-end, 0px)),
    transparent
  );
}
:where(.egen-tcd-bar[data-orientation='vertical'] .egen-tcd-scroll) {
  block-size: auto;
  inline-size: 100%;
  flex: 1 1 auto;
  min-block-size: 0;
  overflow: hidden auto;
  overscroll-behavior-x: auto;
  overscroll-behavior-y: contain;
  mask-image: linear-gradient(
    to bottom,
    transparent,
    black var(--egen-tcd-fade-start, 0px),
    black calc(100% - var(--egen-tcd-fade-end, 0px)),
    transparent
  );
}
:where(.egen-tcd-scroll)::-webkit-scrollbar {
  display: none;
}
:where(.egen-tcd-scroll[data-more~='start']) {
  --egen-tcd-fade-start: 28px;
}
:where(.egen-tcd-scroll[data-more~='end']) {
  --egen-tcd-fade-end: 28px;
}
:where(.egen-tcd-track) {
  position: relative;
  display: flex;
  inline-size: max-content;
  block-size: 100%;
  padding-inline: 22px;
}
:where(.egen-tcd-bar[data-fill='true'] .egen-tcd-track) {
  min-inline-size: 100%;
}
:where(.egen-tcd-bar[data-orientation='vertical'] .egen-tcd-track) {
  flex-direction: column;
  inline-size: max-content;
  min-inline-size: var(--egen-tcd-size);
  block-size: max-content;
  padding-inline: 0;
  padding-block: 22px;
}
:where(.egen-tcd-bar[data-orientation='vertical'][data-fill='true'] .egen-tcd-track) {
  min-inline-size: var(--egen-tcd-size);
  min-block-size: 100%;
}
:where(.egen-tcd-line) {
  position: absolute;
  inset: 0 auto auto 0;
  overflow: visible;
  pointer-events: none;
}
:where(.egen-tcd-line path) {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
:where(.egen-tcd-line .egen-tcd-area) {
  stroke: none;
}
:where(.egen-tcd-line .egen-tcd-halo) {
  stroke: var(--egen-tcd-accent);
  stroke-width: calc(var(--egen-tcd-stroke, 1.5px) + 3.5px);
  opacity: 0.2;
  filter: blur(3px);
}
:where(.egen-tcd-bar[data-glow='false'] .egen-tcd-halo) {
  display: none;
}
:where(.egen-tcd-line .egen-tcd-stroke) {
  stroke: color-mix(in srgb, var(--egen-tcd-accent) 72%, var(--egen-tcd-light));
  stroke-width: var(--egen-tcd-stroke, 1.5px);
}
:where(.egen-tcd-line) {
  visibility: hidden;
}
:where(.egen-tcd-line[data-ready]) {
  visibility: visible;
}

/* ---------- éléments ---------- */
:where(.egen-tcd-link) {
  position: relative;
  display: grid;
  place-items: center;
  min-inline-size: var(--egen-tcd-item-min, 44px);
  padding-inline: 15px;
  border-radius: var(--egen-tcd-radius, 9999px);
  color: color-mix(in srgb, var(--egen-tcd-ink) 78%, transparent);
  text-shadow:
    0 0 2px var(--egen-tcd-halo),
    0 0 5px var(--egen-tcd-halo),
    0 0 10px var(--egen-tcd-halo),
    0 0 16px var(--egen-tcd-halo);
  font-size: 0.875rem;
  font-weight: 550;
  line-height: 1;
  letter-spacing: -0.005em;
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
:where(.egen-tcd-bar[data-fill='true'] .egen-tcd-link) {
  flex: 1 0 auto;
}
:where(.egen-tcd-bar[data-orientation='vertical'] .egen-tcd-link) {
  min-inline-size: 0;
  min-block-size: var(--egen-tcd-item-min, 44px);
}
:where(.egen-tcd-bar[data-orientation='vertical'][data-fill='true'] .egen-tcd-link) {
  flex: 1 0 auto;
}
/* Réserve la largeur de l'état actif (plus gras) : les libellés ne bougent jamais au changement de sélection. */
:where(.egen-tcd-label) {
  display: grid;
  justify-items: center;
}
:where(.egen-tcd-label)::after {
  content: attr(data-label);
  block-size: 0;
  overflow: hidden;
  font-weight: 680;
  visibility: hidden;
}
:where(.egen-tcd-body) {
  display: grid;
  justify-items: center;
}
/* Le côté du sol garde un léger retrait pour que le contenu ne touche pas la ligne. */
:where(.egen-tcd-bar[data-floor='bottom'] .egen-tcd-body) {
  padding-block-end: var(--egen-tcd-floor-pad, 3px);
}
:where(.egen-tcd-bar[data-floor='top'] .egen-tcd-body) {
  padding-block-start: var(--egen-tcd-floor-pad, 3px);
}
:where(.egen-tcd-bar[data-floor='right'] .egen-tcd-body) {
  padding-inline-end: var(--egen-tcd-floor-pad, 3px);
}
:where(.egen-tcd-bar[data-floor='left'] .egen-tcd-body) {
  padding-inline-start: var(--egen-tcd-floor-pad, 3px);
}
:where(.egen-tcd-icon) {
  display: none;
}
:where(.egen-tcd-bar[data-icons] .egen-tcd-link) {
  padding-inline: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}
:where(.egen-tcd-bar[data-icons]) {
  --egen-tcd-floor-pad: 4px;
}
:where(.egen-tcd-bar[data-icons] .egen-tcd-body) {
  gap: 6px;
}
:where(.egen-tcd-bar[data-icons] .egen-tcd-icon) {
  display: grid;
  place-items: center;
  inline-size: 22px;
  block-size: 22px;
  filter: drop-shadow(0 0 4px var(--egen-tcd-halo)) drop-shadow(0 0 1px var(--egen-tcd-halo));
}
:where(.egen-tcd-icon > svg) {
  inline-size: 100%;
  block-size: 100%;
  stroke-width: 1.75;
}
:where(.egen-tcd-bar[data-labels='hidden'] .egen-tcd-label) {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
:where(.egen-tcd-bar[data-labels='hidden'] .egen-tcd-body) {
  gap: 0;
}
:where(.egen-tcd-link:hover) {
  color: var(--egen-tcd-ink);
}
:where(.egen-tcd-link[data-active='true']) {
  color: var(--egen-tcd-ink);
  font-weight: 680;
}
:where(.egen-tcd-link:focus-visible) {
  outline: none;
}
:where(.egen-tcd-link:focus-visible)::before {
  content: '';
  position: absolute;
  inset: 7px 4px 10px;
  border-radius: inherit;
  outline: 2px solid var(--egen-tcd-focus);
}
:where(.egen-tcd-bar[data-floor='top'] .egen-tcd-link:focus-visible)::before {
  inset: 10px 4px 7px;
}
:where(.egen-tcd-bar[data-floor='right'] .egen-tcd-link:focus-visible)::before {
  inset: 4px 10px 4px 7px;
}
:where(.egen-tcd-bar[data-floor='left'] .egen-tcd-link:focus-visible)::before {
  inset: 4px 7px 4px 10px;
}
:where(.egen-tcd-bar[data-icons] .egen-tcd-link:focus-visible)::before {
  border-radius: 18px;
}
:where(.egen-tcd-badge) {
  position: absolute;
  inset-block-start: 13px;
  inset-inline-end: 7px;
  inline-size: 6px;
  block-size: 6px;
  border-radius: 50%;
  background: var(--egen-tcd-accent);
}
:where(.egen-tcd-bar[data-icons] .egen-tcd-badge) {
  inset-block-start: 10px;
  inset-inline: calc(50% + 9px) auto;
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  :where(.egen-tcd-surface) {
    background: var(--egen-tcd-card);
  }
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  :where(.egen-tcd-surface) {
    background: var(--egen-tcd-card);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  :where(.egen-tcd-link) {
    color: var(--egen-tcd-ink);
  }
}
@media (prefers-reduced-motion: reduce) {
  :where(.egen-tcd-link) {
    transition: none;
  }
}
@media (forced-colors: active) {
  :where(.egen-tcd-surface) {
    background: Canvas;
    border: 1px solid CanvasText;
    box-shadow: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  :where(.egen-tcd-line .egen-tcd-stroke) {
    stroke: Highlight;
  }
  :where(.egen-tcd-line .egen-tcd-halo, .egen-tcd-line .egen-tcd-area) {
    display: none;
  }
  :where(.egen-tcd-link) {
    color: LinkText;
  }
  :where(.egen-tcd-link:focus-visible)::before {
    outline-color: Highlight;
  }
}
`;

function ensureContourStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== CONTOUR_CSS) el.textContent = CONTOUR_CSS;
}

ensureContourStyles();

/* =============================================================================
 *  Réfraction du bord (Chromium uniquement)
 * ========================================================================== */

const SVG = 'http://www.w3.org/2000/svg';

/**
 * Chromium uniquement : courbe l'arrière-plan le long du bord arrondi de la barre
 * et fait plier chaque couleur d'une quantité légèrement différente, ce qui frange
 * le bord comme du verre épais. La carte ne dépend que de la taille : elle n'est
 * reconstruite qu'au redimensionnement. Les autres navigateurs, et les réglages
 * de transparence réduite, gardent le dépoli.
 */
function useEdgeLens(surface: RefObject<HTMLElement | null>, strength: number, id: string) {
  useEffect(() => {
    const node = surface.current;
    const host = node?.closest<HTMLElement>('.egen-tcd');
    const chromium = /Chrome|Chromium|Edg/.test(navigator.userAgent) && !/CriOS/.test(navigator.userAgent);
    if (
      !node ||
      !host ||
      strength === 0 ||
      !chromium ||
      typeof CSS === 'undefined' ||
      !CSS.supports('backdrop-filter', 'url(#lens)')
    )
      return;

    const calm = window.matchMedia(
      '(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)',
    );
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    host.append(svg);
    let frame = 0;
    let signature = '';

    const clear = () => {
      node.style.removeProperty('--egen-tcd-lens');
      node.style.removeProperty('mask-image');
      delete host.dataset.lensed;
      svg.replaceChildren();
      signature = '';
    };
    const set = (element: SVGElement, values: Record<string, string>) => {
      for (const [key, value] of Object.entries(values)) element.setAttribute(key, value);
      return element;
    };

    const build = () => {
      frame = 0;
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      if (calm.matches || !width || !height) return clear();
      const radius = Math.min(parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0, width / 2, height / 2);
      const next = `${width}:${height}:${radius}`;
      if (next === signature) return;

      // Distance signée au bord arrondi, négative à l'intérieur.
      const distance = (x: number, y: number) => {
        const dx = Math.abs(x - width / 2) - width / 2 + radius;
        const dy = Math.abs(y - height / 2) - height / 2 + radius;
        return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
      };
      const scale = Math.min(0.5, 280 / width, 320 / height);
      const map = document.createElement('canvas');
      map.width = Math.ceil(width * scale);
      map.height = Math.ceil(height * scale);
      const context = map.getContext('2d');
      if (!context) return;
      const image = context.createImageData(map.width, map.height);
      const bevel = Math.min(12, Math.min(width, height) / 4);
      for (let row = 0; row < map.height; row++) {
        for (let column = 0; column < map.width; column++) {
          const x = ((column + 0.5) * width) / map.width;
          const y = ((row + 0.5) * height) / map.height;
          const d = distance(x, y);
          // Maximale au bord, nulle à la profondeur du biseau.
          const bend = d < 0 ? (1 - Math.min(1, -d / bevel)) ** 2 : 0;
          const gx = distance(x + 1, y) - distance(x - 1, y);
          const gy = distance(x, y + 1) - distance(x, y - 1);
          const length = Math.hypot(gx, gy) || 1;
          const pixel = (row * map.width + column) * 4;
          image.data[pixel] = 128 + (gx / length) * bend * 110;
          image.data[pixel + 1] = 128 + (gy / length) * bend * 110;
          image.data[pixel + 2] = 128;
          image.data[pixel + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);

      const filter = set(document.createElementNS(SVG, 'filter'), {
        id: `egen-tcd-lens-${id}`,
        x: '0',
        y: '0',
        width: '100%',
        height: '100%',
        'color-interpolation-filters': 'sRGB',
      });
      filter.append(
        set(document.createElementNS(SVG, 'feImage'), {
          href: map.toDataURL(),
          width: '100%',
          height: '100%',
          preserveAspectRatio: 'none',
          result: 'map',
        }),
      );
      const channels = [
        ['1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 1],
        ['0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 0.94],
        ['0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 0.88],
      ] as const;
      channels.forEach(([matrix, amount], channel) => {
        filter.append(
          set(document.createElementNS(SVG, 'feDisplacementMap'), {
            in: 'SourceGraphic',
            in2: 'map',
            scale: String(strength * amount),
            xChannelSelector: 'R',
            yChannelSelector: 'G',
          }),
          set(document.createElementNS(SVG, 'feColorMatrix'), {
            type: 'matrix',
            values: matrix,
            result: `c${channel}`,
          }),
        );
        if (channel === 0) return;
        filter.append(
          set(document.createElementNS(SVG, 'feBlend'), {
            in: channel === 1 ? 'c0' : 'c01',
            in2: `c${channel}`,
            mode: 'screen',
            ...(channel === 1 ? { result: 'c01' } : {}),
          }),
        );
      });
      // Des pixels déplacés peuvent s'échapper d'un coin arrondi dans Chromium : la surface est masquée par son propre contour.
      const mask = set(document.createElementNS(SVG, 'mask'), {
        id: `egen-tcd-mask-${id}`,
        maskUnits: 'userSpaceOnUse',
        maskContentUnits: 'userSpaceOnUse',
        x: '0',
        y: '0',
        width: String(width),
        height: String(height),
      });
      mask.append(
        set(document.createElementNS(SVG, 'rect'), {
          width: String(width),
          height: String(height),
          rx: String(radius),
          fill: 'white',
        }),
      );
      svg.replaceChildren(filter, mask);
      node.style.setProperty('--egen-tcd-lens', `url(#egen-tcd-lens-${id})`);
      node.style.setProperty('mask-image', `url(#egen-tcd-mask-${id})`);
      host.dataset.lensed = 'true';
      signature = next;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(build);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    calm.addEventListener('change', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      calm.removeEventListener('change', schedule);
      clear();
      svg.remove();
    };
  }, [surface, strength, id]);
}

function useReducedMotion(motion: boolean) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced || !motion;
}

/**
 * Déduit la section en vue de la position de scroll. Renvoie l'id actif et un
 * `goTo(id)` qui défile jusque-là et garde la sélection jusqu'à l'arrivée : le
 * contour voyage une seule fois au lieu de visiter chaque section en chemin.
 */
function useSectionSpy(
  ids: string[],
  { root, offset = 96 }: { root?: RefObject<HTMLElement | null>; offset?: number } = {},
) {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const heldUntil = useRef(0);
  const key = ids.join('|');

  useEffect(() => {
    const list = key.split('|');
    const scroller = root?.current ?? null;
    const target: HTMLElement | Window = scroller ?? window;
    let frame = 0;
    const read = () => {
      frame = 0;
      if (performance.now() < heldUntil.current) return;
      const viewport = scroller ?? document.documentElement;
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const atEnd = viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 2;
      let current = list[0];
      for (const id of list) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top - top <= offset) current = id;
      }
      setActive(atEnd && viewport.scrollTop > 0 ? list[list.length - 1] : current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    target.addEventListener('scroll', onScroll, { passive: true });
    read();
    return () => {
      cancelAnimationFrame(frame);
      target.removeEventListener('scroll', onScroll);
    };
  }, [key, root, offset]);

  const goTo = useCallback((id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heldUntil.current = performance.now() + (smooth ? 900 : 0);
    setActive(id);
    section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }, []);

  return [active, goTo] as const;
}

/** Navigation clavier entre les liens : flèches de l'axe (Haut/Bas en vertical), Home et End. */
function moveFocus(event: KeyboardEvent<HTMLDivElement>, vertical: boolean) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { key, currentTarget } = event;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
  const links = Array.from(currentTarget.querySelectorAll('a'));
  const index = links.findIndex((link) => link === document.activeElement);
  if (index < 0) return;
  let step = 0;
  if (vertical) {
    if (key === 'ArrowDown') step = 1;
    else if (key === 'ArrowUp') step = -1;
  } else {
    const forward = getComputedStyle(currentTarget).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = forward === 'ArrowRight' ? 'ArrowLeft' : 'ArrowRight';
    if (key === forward) step = 1;
    else if (key === backward) step = -1;
  }
  if (!step && key !== 'Home' && key !== 'End') return;
  const next = key === 'Home' ? 0 : key === 'End' ? links.length - 1 : (index + step + links.length) % links.length;
  event.preventDefault();
  links[next]?.focus();
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    event.currentTarget.target !== '_blank'
  );
}

/** Étendue (px) de l'élément courant sur l'axe de la barre. */
type Span = { start: number; end: number };

/* =============================================================================
 *  Composant
 * ========================================================================== */

function TabsContourDome({
  items,
  activeId,
  defaultActiveId,
  onActiveChange,
  label = 'Sections',
  orientation = 'horizontal',
  contourSide = 'end',
  contourHeight,
  effectIntensity,
  dome,
  line,
  preset = 'clear',
  glass,
  theme,
  accent,
  size = 'md',
  thickness,
  radius,
  fill = false,
  align,
  maxSize,
  itemMin,
  labels = 'show',
  sticky = true,
  stickyOffset,
  motion = true,
  effects,
  onNavigate,
  className,
  classNames,
  style,
}: TabsContourDomeProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bar = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stroke = useRef<SVGPathElement>(null);
  const halo = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const lineSvg = useRef<SVGSVGElement>(null);
  const pose = useRef<(Span & { main: number; cross: number }) | null>(null);
  const [layout, setLayout] = useState<{ main: number; cross: number; span: Span | null }>({
    main: 0,
    cross: 0,
    span: null,
  });
  const [innerId, setInnerId] = useState(defaultActiveId);

  const vertical = orientation === 'vertical';
  const startSide = contourSide === 'start';
  const reduced = useReducedMotion(motion);
  const current = activeId !== undefined ? activeId : innerId;
  const index = items.findIndex((item) => item.id === current);
  const icons = items.some((item) => item.icon);
  const labelsHidden = labels === 'hidden';
  const preferred = SIZES[size] ?? SIZES.md;
  const base = thickness ?? (icons ? (labelsHidden ? preferred.iconOnly : preferred.icons) : preferred.text);
  const resolved = tabsContourPresets[preset] ?? tabsContourPresets.clear;
  const glassValues = { ...resolved.glass, ...glass };
  const shoulder = clamp(dome?.shoulder, 16, 0, 80);
  const crownMax = clamp(dome?.crown, 36, 0, 120);
  const reach = clamp(dome?.reach, 8, 0, 40);
  const ratio = clamp(contourHeight ?? effectIntensity, 1, 0, 1);
  const speed = clamp(effects?.speed, 1, 0.5, 2);
  const stretch = clamp(effects?.stretch, 0.5, 0, 1);
  const strokeWidth = clamp(line?.width, 1.5, 0.5, 6);
  const glow = line?.glow !== false;
  const showArea = line?.area !== false;
  const resolvedTheme = theme ?? resolved.theme;
  const resolvedAccent = accent ?? resolved.accent;
  const resolvedAlign = align ?? (vertical ? 'start' : 'center');
  const floorSide = vertical ? (startSide ? 'left' : 'right') : startSide ? 'top' : 'bottom';
  const mainMin = itemMin ?? (labelsHidden && icons ? 52 : icons ? (vertical ? 64 : 74) : 44);
  // Épaisseur réelle : fixe en horizontal, mesurée en vertical (le libellé le plus large l'étire).
  const cross = vertical ? Math.max(base, layout.cross) : base;
  const floor = cross - 6.5;
  const crest = floor - (cross - 13) * ratio;
  useEdgeLens(surface, clamp(glassValues.distortion, 16, 0, 60), id);

  // Mesure l'élément courant, pas son emplacement : le dôme épouse l'icône et le libellé.
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const measure = () => {
      const text = node.querySelector<HTMLElement>('[data-active="true"] .egen-tcd-body');
      const link = text?.parentElement;
      let span: Span | null = null;
      if (text && link) {
        const origin = vertical ? link.offsetTop + text.offsetTop : link.offsetLeft + text.offsetLeft;
        const length = vertical ? text.offsetHeight : text.offsetWidth;
        span = { start: origin - reach, end: origin + length + reach };
      }
      const main = vertical ? node.scrollHeight : node.scrollWidth;
      const across = vertical ? node.offsetWidth : 0;
      setLayout((old) =>
        old.main === main && old.cross === across && old.span?.start === span?.start && old.span?.end === span?.end
          ? old
          : { main, cross: across, span },
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    // Les polices web changent la largeur des libellés après le premier rendu.
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [items, index, icons, vertical, reach, labelsHidden, size, thickness, itemMin]);

  // Signale les bords où des éléments restent hors de vue, et garde l'élément courant visible.
  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const mark = () => {
      const offset = vertical ? node.scrollTop : node.scrollLeft;
      const view = vertical ? node.clientHeight : node.clientWidth;
      const total = vertical ? node.scrollHeight : node.scrollWidth;
      const more = [offset > 2 ? 'start' : '', offset + view < total - 2 ? 'end' : ''].join(' ').trim();
      if (node.dataset.more !== more) node.dataset.more = more;
    };
    node.addEventListener('scroll', mark, { passive: true });
    const observer = new ResizeObserver(mark);
    observer.observe(node);
    mark();
    return () => {
      node.removeEventListener('scroll', mark);
      observer.disconnect();
    };
  }, [vertical]);
  useEffect(() => {
    const node = scroller.current;
    const span = layout.span;
    if (!node || !span) return;
    const view = vertical ? node.clientHeight : node.clientWidth;
    const total = vertical ? node.scrollHeight : node.scrollWidth;
    if (total <= view) return;
    const target = (span.start + span.end) / 2 - view / 2;
    node.scrollTo({ [vertical ? 'top' : 'left']: target, behavior: reduced ? 'auto' : 'smooth' });
  }, [layout.span, reduced, vertical]);

  // Dessin et animation de la ligne (repère horizontal ; la matrice du <g> fait le reste).
  useEffect(() => {
    const node = bar.current;
    const { main, span } = layout;
    if (!node || !main) return;

    const paint = (now: Span | null) => {
      const path = now ? contour(main, now.start, now.end, crest, floor, shoulder, crownMax) : `M0 ${floor}H${main}`;
      stroke.current?.setAttribute('d', path);
      halo.current?.setAttribute('d', path);
      area.current?.setAttribute('d', now && showArea ? `${path}V${cross}H0Z` : '');
    };
    const rest = () => {
      pose.current = span ? { ...span, main, cross } : null;
      paint(span);
      lineSvg.current?.setAttribute('data-ready', 'true');
    };

    const from = pose.current;
    if (
      !span ||
      !from ||
      from.main !== main ||
      from.cross !== cross ||
      reduced ||
      (Math.abs(from.start - span.start) < 0.5 && Math.abs(from.end - span.end) < 0.5)
    ) {
      rest();
      return;
    }

    // Le bord tourné vers la destination part le premier ; l'autre suit après un battement.
    const origin = { start: from.start, end: from.end };
    const forward = span.start + span.end > origin.start + origin.end;
    const lag = 0.34 * stretch;
    const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    const part = (t: number, delay: number) => ease(Math.min(1, Math.max(0, (t - delay) / (1 - lag))));
    const duration = 560 / speed;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const lead = part(t, 0);
      const trail = part(t, lag);
      const next = {
        start: origin.start + (span.start - origin.start) * (forward ? trail : lead),
        end: origin.end + (span.end - origin.end) * (forward ? lead : trail),
      };
      pose.current = { ...next, main, cross };
      paint(next);
      if (t < 1) frame = requestAnimationFrame(tick);
      else rest();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layout, crest, floor, cross, shoulder, crownMax, speed, stretch, reduced, showArea]);

  if (items.length === 0) return null;

  const variables: Record<string, string | number> = {
    '--egen-tcd-size': `${base}px`,
    '--egen-tcd-blur': `${clamp(glassValues.blur, 8, 0, 40)}px`,
    '--egen-tcd-opacity': clamp(glassValues.opacity, 0.58, 0, 0.95),
    '--egen-tcd-saturation': clamp(glassValues.saturation, 1.5, 0.5, 2),
    '--egen-tcd-edge': clamp(glassValues.edge, 1, 0, 1),
    '--egen-tcd-stroke': `${strokeWidth}px`,
    '--egen-tcd-item-min': `${mainMin}px`,
  };
  if (glassValues.tint) variables['--egen-tcd-tint'] = glassValues.tint;
  if (resolvedAccent) variables['--egen-tcd-accent'] = resolvedAccent;
  if (radius !== undefined) variables['--egen-tcd-radius'] = cssLength(radius);
  if (maxSize !== undefined) variables['--egen-tcd-max'] = cssLength(maxSize);
  if (stickyOffset !== undefined) variables['--egen-tcd-sticky-top'] = cssLength(stickyOffset);

  const matrix = frameMatrix(vertical, startSide, cross);

  return (
    <div
      data-slot="tabs-contour-dome"
      className={cn('egen-tcd', className, classNames?.root)}
      data-theme={resolvedTheme}
      data-orientation={orientation}
      data-sticky={sticky ? 'true' : undefined}
      style={{ ...variables, ...style } as CSSProperties}
    >
      <nav
        ref={bar}
        className={cn('egen-tcd-bar', classNames?.bar)}
        aria-label={label}
        data-orientation={orientation}
        data-floor={floorSide}
        data-align={resolvedAlign}
        data-fill={fill ? 'true' : undefined}
        data-icons={icons ? '' : undefined}
        data-labels={labelsHidden ? 'hidden' : undefined}
        data-glow={glow ? undefined : 'false'}
      >
        <div ref={surface} className={cn('egen-tcd-surface', classNames?.surface)} aria-hidden="true" />
        <div ref={scroller} className={cn('egen-tcd-scroll', classNames?.scroll)}>
          <div ref={track} className="egen-tcd-track" onKeyDown={(event) => moveFocus(event, vertical)}>
            <svg
              ref={lineSvg}
              className="egen-tcd-line"
              width={vertical ? cross : layout.main}
              height={vertical ? layout.main : cross}
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient
                  id={`egen-tcd-area-${id}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2={floor}
                >
                  <stop offset="0" style={{ stopColor: 'var(--egen-tcd-accent)', stopOpacity: 0.16 }} />
                  <stop offset="1" style={{ stopColor: 'var(--egen-tcd-accent)', stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              <g transform={matrix}>
                <path ref={area} className="egen-tcd-area" fill={`url(#egen-tcd-area-${id})`} />
                <path ref={halo} className="egen-tcd-halo" />
                <path ref={stroke} className="egen-tcd-stroke" />
              </g>
            </svg>
            {items.map((item, i) => (
              <a
                key={item.id}
                className={cn('egen-tcd-link', classNames?.link)}
                href={item.href}
                data-active={i === index ? 'true' : undefined}
                aria-current={i === index ? 'location' : undefined}
                aria-label={item.badge ? `${item.label}, ${item.badge}` : undefined}
                onClick={(event) => {
                  if (!isPlainClick(event)) return;
                  onNavigate?.(item, event);
                  if (activeId === undefined) setInnerId(item.id);
                  onActiveChange?.(item.id);
                }}
              >
                <span className="egen-tcd-body">
                  {item.icon && (
                    <span className={cn('egen-tcd-icon', classNames?.icon)} aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span className={cn('egen-tcd-label', classNames?.label)} data-label={item.label}>
                    {item.label}
                  </span>
                </span>
                {item.badge && <span className={cn('egen-tcd-badge', classNames?.badge)} aria-hidden="true" />}
              </a>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}

/** Nom d'origine du composant (Liquid Glass Contour Navigation) : même composant, pour migrer sans changer d'import. */
const LiquidGlassContourNavigation = TabsContourDome;

export default TabsContourDome;
export { TabsContourDome, LiquidGlassContourNavigation, useSectionSpy, tabsContourPresets };
export type {
  TabsContourDomeProps,
  TabsContourItem,
  TabsContourGlass,
  TabsContourDomeShape,
  TabsContourLine,
  TabsContourEffects,
  TabsContourOrientation,
  TabsContourSize,
  TabsContourPresetName,
  TabsContourSlot,
};
