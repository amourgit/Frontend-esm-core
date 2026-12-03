'use client';

import * as React from 'react';
import { cn } from 'cn';

// =============================================================================
//  Card — « DecoratedCard » (@egen/ui-kit, registry new-york-v4)
//
//  Portage de DecoratedCard (framework, esm-styleguide/cards/decorated-card)
//  sur l'architecture du kit : 10 traitements décoratifs du cadre (`variant`),
//  contenu libre, aucune taille imposée. Remplace l'ancienne Card shadcn.
//
//  ── Deux façons de l'utiliser (mêmes rendu et espacements) ──────────────────
//   1. Par props :   <Card title="…" description="…" action={…} footer={…}>…</Card>
//   2. Composée :    <Card><CardHeader><CardTitle/><CardDescription/><CardAction/>
//                    </CardHeader><CardContent/><CardFooter/></Card>
//  L'API composée d'origine (CardHeader, CardTitle, CardDescription, CardAction,
//  CardContent, CardFooter) est conservée : le conteneur de la carte porte le
//  padding (--egen-card-px/-py) et chaque sous-composant le « re-donne » en
//  négatif ; un `p-0`, `px-2`… posé sur CardContent garde donc son sens d'origine
//  (plein-bord, retrait) sans rien casser.
//
//  ── Configuration (tout est optionnel) ──────────────────────────────────────
//   Cadre       variant · size · radius · bordered · borderColor · background ·
//               accent · elevation · fullWidth · decorated
//   Contenu     title · description · action · footer · children · layout ·
//               align · padding · gap · titleAs · classNames de chaque zone
//   Interaction hover · pressable · selected · disabled · loading
//   Animation   appear · duration (apparition, survol, balayage du verre)
//   Verre       blur (variant "glass")
//   Élément     as (div | section | article | aside | li)
//
//  ── CSS ─────────────────────────────────────────────────────────────────────
//  Feuille injectée UNE fois dans <head> (aucune dépendance bundler), classes
//  préfixées `egen-card*`. TOUTES les règles sont en `:where()` (spécificité 0) :
//  les utilitaires Tailwind du consommateur (w-[350px], rounded-none, p-0…) —
//  non layerés dans le core — l'emportent toujours. Couleurs 100 % thème :
//  --card, --border, --foreground, --muted, --accent, --success, --radius-*,
//  --shadow-* ; suit clair/sombre et les surcharges à l'exécution.
// =============================================================================

/* =============================================================================
 *  Types publics
 * ========================================================================== */

/** Traitement décoratif du cadre. */
type CardVariant =
  'default' | 'dots' | 'gradient' | 'plus' | 'neubrutalism' | 'inner' | 'lifted' | 'corners' | 'glass' | 'mirror';

/** Toutes les variantes, dans l'ordre de la vitrine. */
const cardVariantNames: readonly CardVariant[] = [
  'default',
  'dots',
  'gradient',
  'plus',
  'neubrutalism',
  'inner',
  'lifted',
  'corners',
  'glass',
  'mirror',
];

/** Échelle de padding/espacement ; une chaîne CSS (`"2rem"`) ou un nombre (px) sont acceptés. */
type CardSpace = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | (string & Record<never, never>) | number;
/** Rayon : jeton du thème, longueur CSS (`"12px"`) ou nombre (px). */
type CardRadius = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full' | (string & Record<never, never>) | number;
type CardSize = 'sm' | 'default' | 'lg' | 'icon';
type CardElevation = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
type CardHover = 'none' | 'lift' | 'glow' | 'border';
type CardAppear = 'none' | 'fade' | 'rise' | 'scale' | 'blur';
type CardElement = 'div' | 'section' | 'article' | 'aside' | 'li';
type CardTitleElement = 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';

interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Traitement décoratif du cadre. Défaut : 'default'. */
  variant?: CardVariant;
  /**
   * Gabarit : pilote le padding et l'espacement de TOUTES les variantes
   * (sm 1rem · default 1.5rem · lg 2rem). 'icon' = tuile compacte centrée
   * (pastille ronde pour 'mirror' et 'glass'). Défaut : 'default'.
   */
  size?: CardSize;
  /** Titre — ReactNode libre. */
  title?: React.ReactNode;
  /** Description — ReactNode libre. */
  description?: React.ReactNode;
  /** Action alignée à droite de l'en-tête (bouton, menu…). */
  action?: React.ReactNode;
  /** Pied de carte. */
  footer?: React.ReactNode;
  /** Contenu libre — aucune taille imposée : la carte s'adapte au contenu. */
  children?: React.ReactNode;
  /** Balise du conteneur. Défaut : 'div'. */
  as?: CardElement;
  /** Balise du titre en mode props. Défaut : 'h3'. */
  titleAs?: CardTitleElement;
  /** Classe du conteneur de contenu interne (padding), sans toucher au cadre décoratif. */
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
  /** Classe de l'en-tête (mode props). */
  headerClassName?: string;
  /** Classe du titre (mode props). */
  titleClassName?: string;
  /** Classe de la description (mode props). */
  descriptionClassName?: string;
  /** Classe du pied de carte (mode props). */
  footerClassName?: string;
  /** Rayon des coins. Défaut : propre à chaque variante. */
  radius?: CardRadius;
  /** Padding interne : une valeur pour les deux axes, ou `{ x, y }`. Défaut : selon `size`. */
  padding?: CardSpace | { x?: CardSpace; y?: CardSpace };
  /** Espace vertical entre l'en-tête, le contenu et le pied. Défaut : selon `size`. */
  gap?: CardSpace;
  /** Ombre portée du cadre. Défaut : propre à chaque variante. */
  elevation?: CardElevation;
  /** Bordure visible. `false` retire la bordure de toutes les variantes. Défaut : true. */
  bordered?: boolean;
  /** Couleur de la bordure (CSS). Défaut : `var(--border)`. */
  borderColor?: string;
  /** Couleur de fond de la surface (CSS). Défaut : `var(--card)` (`var(--muted)` pour 'lifted'). */
  background?: string;
  /**
   * Couleur d'accent des décorations : pastilles ('dots'), croix ('plus'), équerres ('corners'),
   * ombre dure ('neubrutalism', 'lifted'), halo ('mirror'), anneau ('glass'), survol 'glow'/'border'.
   * Défaut : jetons du thème propres à chaque variante.
   */
  accent?: string;
  /** Couleur des pastilles du variant 'dots' (prioritaire sur `accent`). Défaut : `var(--success)`. */
  dotsColor?: string;
  /** Flou d'arrière-plan du variant 'glass' (px). Défaut : 14. */
  blur?: number;
  /** Disposition du contenu : empilé (défaut) ou en ligne (média/icône à côté du texte). */
  layout?: 'stack' | 'row';
  /** Alignement du texte du contenu. Défaut : 'start'. */
  align?: 'start' | 'center' | 'end';
  /** Occupe toute la largeur du parent. `false` = largeur du contenu. Défaut : true. */
  fullWidth?: boolean;
  /** Affiche les décorations propres à la variante. `false` = cadre seul. Défaut : true. */
  decorated?: boolean;
  /** Effet au survol. Défaut : 'none' ('glass' garde son balayage lumineux). */
  hover?: CardHover;
  /** Retour tactile (curseur, enfoncement, anneau de focus). Le rôle/tabIndex restent à votre charge. */
  pressable?: boolean;
  /** Carte sélectionnée : contour d'accent. */
  selected?: boolean;
  /** Carte désactivée : atténuée, sans interaction. */
  disabled?: boolean;
  /** Carte en chargement : voile animé, `aria-busy`. */
  loading?: boolean;
  /** Animation d'apparition. Défaut : 'none'. */
  appear?: CardAppear;
  /** Durée des animations et transitions (ms). Défaut : 200. */
  duration?: number;
}

/* =============================================================================
 *  Résolution des props en variables CSS
 * ========================================================================== */

const SPACE: Record<string, string> = {
  none: '0px',
  xs: '0.5rem',
  sm: '1rem',
  md: '1.5rem',
  lg: '2rem',
  xl: '2.5rem',
};

const RADIUS: Record<string, string> = {
  none: '0px',
  xs: 'var(--radius-xs, 0.125rem)',
  sm: 'var(--radius-sm, 0.25rem)',
  md: 'var(--radius-md, 0.375rem)',
  lg: 'var(--radius-lg, 0.5rem)',
  xl: 'var(--radius-xl, 0.75rem)',
  '2xl': 'var(--radius-2xl, 1rem)',
  full: 'var(--radius-full, 9999px)',
};

const toCss = (table: Record<string, string>, v: string | number): string =>
  typeof v === 'number' ? `${v}px` : (table[v] ?? v);

/** Variables CSS posées sur la racine selon les props (jamais de valeur par défaut posée : le CSS s'en charge). */
function cardVars(p: {
  radius?: CardRadius;
  padding?: CardProps['padding'];
  gap?: CardSpace;
  bordered: boolean;
  borderColor?: string;
  background?: string;
  accent?: string;
  dotsColor?: string;
  blur?: number;
  duration?: number;
}): Record<string, string> {
  const vars: Record<string, string> = {};
  if (p.radius !== undefined) vars['--egen-card-radius'] = toCss(RADIUS, p.radius);
  if (p.padding !== undefined) {
    const { x, y } = typeof p.padding === 'object' ? p.padding : { x: p.padding, y: p.padding };
    if (x !== undefined) vars['--egen-card-px'] = toCss(SPACE, x);
    if (y !== undefined) vars['--egen-card-py'] = toCss(SPACE, y);
  }
  if (p.gap !== undefined) vars['--egen-card-gap'] = toCss(SPACE, p.gap);
  if (!p.bordered) vars['--egen-card-border-w'] = '0px';
  if (p.borderColor) vars['--egen-card-border'] = p.borderColor;
  if (p.background) {
    vars['--egen-card-bg'] = p.background;
    vars['--egen-card-glass-bg'] = p.background;
  }
  if (p.accent) vars['--egen-card-accent'] = p.accent;
  if (p.dotsColor) vars['--egen-card-dots'] = p.dotsColor;
  if (p.blur !== undefined) vars['--egen-card-blur'] = `${p.blur}px`;
  if (p.duration !== undefined) vars['--egen-card-duration'] = `${p.duration}ms`;
  return vars;
}

const renderable = (n: React.ReactNode) => n !== null && n !== undefined && n !== false && n !== '';

/* =============================================================================
 *  Feuille de style (injectée une seule fois dans <head>)
 *  Tout en :where() — spécificité 0 : les classes du consommateur gagnent.
 * ========================================================================== */

const STYLE_ID = 'egen-card-styles';

const CARD_CSS = `
@property --egen-card-angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: -75deg;
}

/* ---------- socle ---------- */
:where(.egen-card) {
  --egen-card-px: 1.5rem;
  --egen-card-py: 1.5rem;
  --egen-card-gap: 1.5rem;
  --egen-card-radius: var(--radius-lg, 0.5rem);
  --egen-card-border: var(--border);
  --egen-card-border-w: 1px;
  --egen-card-bg: var(--card);
  --egen-card-duration: 200ms;
  /* ombre par défaut : chaîne composant → sémantique → échelle (surchargeable par thème) */
  --egen-card-shadow: var(--component-card-shadow, var(--shadow-component-card, var(--shadow-sm, none)));
  position: relative;
  box-sizing: border-box;
  color: var(--card-foreground, var(--foreground));
  transition:
    transform var(--egen-card-duration) ease,
    box-shadow var(--egen-card-duration) ease,
    border-color var(--egen-card-duration) ease,
    background-color var(--egen-card-duration) ease,
    opacity var(--egen-card-duration) ease;
}
:where(.egen-card[data-full-width='true']) {
  width: 100%;
}

/* ---------- gabarits (toutes variantes) ---------- */
:where(.egen-card[data-size='sm']) {
  --egen-card-px: 1rem;
  --egen-card-py: 1rem;
  --egen-card-gap: 1rem;
}
:where(.egen-card[data-size='lg']) {
  --egen-card-px: 2rem;
  --egen-card-py: 2rem;
  --egen-card-gap: 2rem;
}
:where(.egen-card[data-size='icon']) {
  --egen-card-px: 0px;
  --egen-card-py: 0px;
  --egen-card-gap: 0px;
  width: auto;
  display: inline-block;
}

/* ---------- conteneur de contenu ---------- */
:where(.egen-card__body) {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--egen-card-gap);
  min-width: 0;
  padding: var(--egen-card-py) var(--egen-card-px);
  transition: opacity var(--egen-card-duration) ease;
}
:where(.egen-card__body[data-layout='row']) {
  flex-direction: row;
  align-items: center;
}
/* l'en-tête est un conteneur de requêtes (largeur intrinsèque nulle) : en ligne, il prend l'espace restant */
:where(.egen-card__body[data-layout='row'] > [data-slot='card-header']) {
  flex: 1 1 0;
  min-width: 0;
}
:where(.egen-card__body[data-align='center']) {
  text-align: center;
}
:where(.egen-card__body[data-align='end']) {
  text-align: end;
}
:where(.egen-card[data-size='icon'] .egen-card__body) {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  min-height: 2.5rem;
}
:where(.egen-card__body[data-loading='true']) {
  opacity: 0.55;
  pointer-events: none;
}

/* ---------- sous-composants (API composée) ----------
   Le conteneur porte le padding ; chaque zone le re-donne en négatif :
   p-0 / px-2 posés par le consommateur gardent leur sens d'origine. */
:where([data-slot='card-header']) {
  container-type: inline-size;
  container-name: card-header;
  display: grid;
  grid-auto-rows: min-content;
  grid-template-rows: auto auto;
  align-items: start;
  gap: 0.5rem;
  margin-inline: calc(var(--egen-card-px, 0px) * -1);
  padding-inline: var(--egen-card-px, 1.5rem);
}
:where([data-slot='card-header']:has([data-slot='card-action'])) {
  grid-template-columns: 1fr auto;
}
:where([data-slot='card-header'].border-b) {
  padding-bottom: var(--egen-card-gap, 1.5rem);
}
:where([data-slot='card-title']) {
  font-weight: 600;
  line-height: 1;
}
:where([data-slot='card-title'].egen-card__title) {
  margin: 0;
  font-size: var(--text-lg, 1.125rem);
  font-weight: var(--font-weight-bold, 700);
  line-height: 1.3;
  color: var(--foreground);
}
:where([data-slot='card-description']) {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: var(--muted-foreground);
}
:where([data-slot='card-action']) {
  grid-column-start: 2;
  grid-row: 1 / span 2;
  align-self: start;
  justify-self: end;
}
:where([data-slot='card-content']) {
  margin-inline: calc(var(--egen-card-px, 0px) * -1);
  padding-inline: var(--egen-card-px, 1.5rem);
}
:where([data-slot='card-footer']) {
  display: flex;
  align-items: center;
  margin-inline: calc(var(--egen-card-px, 0px) * -1);
  padding-inline: var(--egen-card-px, 1.5rem);
}
:where([data-slot='card-footer'].border-t) {
  padding-top: var(--egen-card-gap, 1.5rem);
}

/* ---------- default ---------- */
:where(.egen-card[data-variant='default']) {
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: var(--egen-card-radius);
  background: var(--egen-card-bg);
  box-shadow: var(--egen-card-shadow);
}

/* ---------- dots ---------- */
:where(.egen-card[data-variant='dots']),
:where(.egen-card[data-variant='gradient']) {
  padding: 0 clamp(1rem, 3vw, 2rem);
}
:where(.egen-card__hline) {
  position: absolute;
  left: 0;
  width: 100%;
  height: 1px;
  background: var(--egen-card-border);
  z-index: 0;
}
:where(.egen-card__hline--top) {
  top: clamp(1rem, 2vw, 2rem);
}
:where(.egen-card__hline--bottom) {
  bottom: clamp(1rem, 2vw, 2rem);
}
:where(.egen-card__dots-frame) {
  position: relative;
  width: 100%;
  border-left: var(--egen-card-border-w) dashed var(--egen-card-border);
  border-right: var(--egen-card-border-w) dashed var(--egen-card-border);
}
:where(.egen-card__dots-grid) {
  position: absolute;
  z-index: 0;
  height: 100%;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  align-content: space-between;
  padding: clamp(1rem, 2vw, 2rem) 0;
}
:where(.egen-card__dot) {
  width: 0.25rem;
  height: 0.25rem;
  border-radius: var(--radius-full, 9999px);
  background: var(--egen-card-dots, var(--egen-card-accent, var(--success, #22c55e)));
  outline: 8px solid var(--egen-card-bg);
  transform: translateX(-2.5px);
}
:where(.egen-card__dot:nth-child(even)) {
  transform: translateX(2.5px);
  justify-self: end;
}
:where(.egen-card__inner-layer) {
  position: relative;
  z-index: 20;
}

/* ---------- gradient ---------- */
:where(.egen-card__gline) {
  position: absolute;
  left: 0;
  width: 100%;
  height: 1px;
  z-index: 0;
}
:where(.egen-card__gline--top) {
  top: clamp(1rem, 2vw, 2rem);
  background: linear-gradient(to left, transparent, var(--egen-card-border), transparent);
}
:where(.egen-card__gline--bottom) {
  bottom: clamp(1rem, 2vw, 2rem);
  background: linear-gradient(to right, transparent, var(--egen-card-border), transparent);
}
:where(.egen-card__gside) {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: linear-gradient(to top, transparent, var(--egen-card-border), transparent);
}
:where(.egen-card__gside--left) {
  left: 0;
}
:where(.egen-card__gside--right) {
  right: 0;
}

/* ---------- plus ---------- */
:where(.egen-card[data-variant='plus']) {
  border: var(--egen-card-border-w) dashed var(--egen-card-border);
  border-radius: 0;
}
:where(.egen-card__plus) {
  position: absolute;
  color: var(--egen-card-accent, var(--foreground));
  pointer-events: none;
}
:where(.egen-card__plus--tl) {
  top: -0.75rem;
  left: -0.75rem;
}
:where(.egen-card__plus--tr) {
  top: -0.75rem;
  right: -0.75rem;
}
:where(.egen-card__plus--bl) {
  bottom: -0.75rem;
  left: -0.75rem;
}
:where(.egen-card__plus--br) {
  bottom: -0.75rem;
  right: -0.75rem;
}

/* ---------- neubrutalism ---------- */
:where(.egen-card[data-variant='neubrutalism']) {
  --egen-card-radius: var(--radius-md, 0.375rem);
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: var(--egen-card-radius);
  background: var(--egen-card-bg);
  box-shadow: 4px 4px 0 0 var(--egen-card-accent, var(--foreground));
}

/* ---------- inner ---------- */
:where(.egen-card[data-variant='inner']) {
  --egen-card-radius: var(--radius-sm, 0.25rem);
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: var(--egen-card-radius);
  padding: 0.5rem;
}
:where(.egen-card__inner-panel) {
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: calc(var(--egen-card-radius) - 2px);
  background: linear-gradient(to bottom right, var(--egen-card-bg), var(--muted));
  box-shadow: inset 0 1px 3px color-mix(in srgb, var(--foreground) 10%, transparent);
}

/* ---------- lifted ---------- */
:where(.egen-card[data-variant='lifted']) {
  --egen-card-radius: var(--radius-xl, 0.75rem);
  --egen-card-bg: var(--muted);
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: var(--egen-card-radius);
  background: var(--egen-card-bg);
  box-shadow: 0 5px 0 0 color-mix(in srgb, var(--egen-card-accent, var(--foreground)) 70%, transparent);
}

/* ---------- corners ---------- */
:where(.egen-card[data-variant='corners']) {
  --egen-card-radius: var(--radius-md, 0.375rem);
  --egen-card-border-w: 2px;
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  border-radius: var(--egen-card-radius);
}
:where(.egen-card__bracket) {
  position: absolute;
  width: 1.5rem;
  height: 1.5rem;
  border: 0 solid var(--egen-card-accent, var(--foreground));
  pointer-events: none;
}
:where(.egen-card__bracket--tl) {
  top: calc(var(--egen-card-border-w) * -1);
  left: calc(var(--egen-card-border-w) * -1);
  border-left-width: 2px;
  border-top-width: 2px;
  border-top-left-radius: var(--egen-card-radius);
}
:where(.egen-card__bracket--tr) {
  top: calc(var(--egen-card-border-w) * -1);
  right: calc(var(--egen-card-border-w) * -1);
  border-right-width: 2px;
  border-top-width: 2px;
  border-top-right-radius: var(--egen-card-radius);
}
:where(.egen-card__bracket--bl) {
  bottom: calc(var(--egen-card-border-w) * -1);
  left: calc(var(--egen-card-border-w) * -1);
  border-left-width: 2px;
  border-bottom-width: 2px;
  border-bottom-left-radius: var(--egen-card-radius);
}
:where(.egen-card__bracket--br) {
  bottom: calc(var(--egen-card-border-w) * -1);
  right: calc(var(--egen-card-border-w) * -1);
  border-right-width: 2px;
  border-bottom-width: 2px;
  border-bottom-right-radius: var(--egen-card-radius);
}

/* ---------- glass (surface verre : flou, reflets, anneau conique, balayage) ---------- */
:where(.egen-card[data-variant='glass']) {
  --egen-card-radius: var(--radius-xl, 0.75rem);
  isolation: isolate;
  border-radius: var(--egen-card-radius);
  background: var(
    --egen-card-glass-bg,
    linear-gradient(
      -75deg,
      oklch(from var(--background) l c h / 8%),
      oklch(from var(--background) l c h / 28%),
      oklch(from var(--background) l c h / 8%)
    )
  );
  -webkit-backdrop-filter: blur(var(--egen-card-blur, 14px)) saturate(140%);
  backdrop-filter: blur(var(--egen-card-blur, 14px)) saturate(140%);
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.5em 1.5em -0.5em oklch(from var(--foreground) l c h / 25%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%);
}
:where(.egen-card[data-variant='glass'][data-size='icon']) {
  --egen-card-radius: var(--radius-full, 9999px);
}
:where(.egen-card[data-variant='glass'] > .egen-card__sweep) {
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: var(--egen-card-radius);
  pointer-events: none;
  background: linear-gradient(
    -45deg,
    transparent 0%,
    oklch(from var(--background) l c h / 50%) 40% 50%,
    transparent 55%
  );
  background-size: 200% 200%;
  background-position: 0%;
  mix-blend-mode: screen;
  transition: background-position calc(var(--egen-card-duration) * 2.5) cubic-bezier(0.25, 1, 0.5, 1);
}
:where(.egen-card[data-variant='glass']:hover > .egen-card__sweep) {
  background-position: 25%;
}
:where(.egen-card[data-variant='glass'] > .egen-card__ring) {
  --egen-card-angle: -75deg;
  position: absolute;
  inset: 0;
  z-index: 2;
  box-sizing: border-box;
  padding: max(var(--egen-card-border-w), 1px);
  border-radius: var(--egen-card-radius);
  pointer-events: none;
  background:
    conic-gradient(
      from var(--egen-card-angle) at 50% 50%,
      oklch(from var(--egen-card-accent, var(--foreground)) l c h / 50%) 0%,
      transparent 5% 40%,
      oklch(from var(--egen-card-accent, var(--foreground)) l c h / 50%) 50%,
      transparent 60% 95%,
      oklch(from var(--egen-card-accent, var(--foreground)) l c h / 50%) 100%
    ),
    linear-gradient(180deg, oklch(from var(--background) l c h / 50%), oklch(from var(--background) l c h / 50%));
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-clip: content-box, border-box;
  mask-clip: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  transition: --egen-card-angle calc(var(--egen-card-duration) * 2.5) ease;
}
:where(.egen-card[data-variant='glass']:hover > .egen-card__ring) {
  --egen-card-angle: -125deg;
}
:where(.egen-card[data-variant='glass'] .egen-card__body) {
  z-index: 1;
}
:where(.egen-card[data-variant='glass'] [data-slot='card-description']) {
  color: color-mix(in srgb, var(--foreground) 72%, transparent);
}

/* ---------- mirror ---------- */
:where(.egen-card[data-variant='mirror']) {
  --egen-card-radius: var(--radius-xl, 0.75rem);
  --egen-card-py: 0.875rem;
  --egen-card-gap: 0.75rem;
}
:where(.egen-card[data-variant='mirror'][data-size='sm']) {
  --egen-card-px: 1rem;
  --egen-card-py: 0.5rem;
}
:where(.egen-card[data-variant='mirror'][data-size='lg']) {
  --egen-card-px: 2rem;
  --egen-card-py: 1rem;
}
:where(.egen-card[data-variant='mirror'][data-size='icon']) {
  --egen-card-px: 0px;
  --egen-card-py: 0px;
  --egen-card-radius: var(--radius-full, 9999px);
}
:where(.egen-card__mirror-surface) {
  position: relative;
  z-index: 1;
  border-radius: var(--egen-card-radius);
  background: var(--egen-card-bg);
  border: var(--egen-card-border-w) solid var(--egen-card-border);
  box-shadow:
    inset 0 1px 0 0 color-mix(in srgb, var(--egen-card-bg) 80%, transparent),
    inset 0 -1px 0 0 color-mix(in srgb, var(--foreground) 6%, transparent),
    0 1px 2px 0 color-mix(in srgb, var(--foreground) 8%, transparent);
  transition: all var(--egen-card-duration) ease;
}
:where(.egen-card[data-size='icon'] .egen-card__mirror-surface) {
  width: 2.5rem;
  height: 2.5rem;
}
:where(.egen-card__mirror-shadow) {
  position: absolute;
  z-index: 0;
  left: 6%;
  right: 6%;
  bottom: -0.5rem;
  height: 1rem;
  border-radius: var(--radius-full, 9999px);
  background: var(--egen-card-accent, var(--accent));
  filter: blur(10px);
  pointer-events: none;
}
:where(.egen-card[data-size='icon'] .egen-card__mirror-shadow) {
  left: 10%;
  right: 10%;
}

/* ---------- ombre du cadre (prop elevation) ---------- */
:where(.egen-card[data-elevation='none']) {
  box-shadow: none;
}
:where(.egen-card[data-elevation='xs']) {
  box-shadow: var(--shadow-xs, 0 1px 2px 0 rgb(0 0 0 / 0.05));
}
:where(.egen-card[data-elevation='sm']) {
  box-shadow: var(--shadow-sm, 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1));
}
:where(.egen-card[data-elevation='md']) {
  box-shadow: var(--shadow-md, 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1));
}
:where(.egen-card[data-elevation='lg']) {
  box-shadow: var(--shadow-lg, 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1));
}
:where(.egen-card[data-elevation='xl']) {
  box-shadow: var(--shadow-xl, 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1));
}

/* ---------- interaction ---------- */
:where(.egen-card[data-hover='lift']:hover) {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg, 0 10px 15px -3px rgb(0 0 0 / 0.15));
}
:where(.egen-card[data-hover='glow']:hover) {
  box-shadow:
    0 0 0 1px var(--egen-card-accent, var(--ring)),
    0 0 24px -4px color-mix(in srgb, var(--egen-card-accent, var(--ring)) 55%, transparent);
}
:where(.egen-card[data-hover='border']:hover) {
  border-color: var(--egen-card-accent, var(--ring));
}
:where(.egen-card[data-pressable='true']) {
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
:where(.egen-card[data-pressable='true']:active) {
  transform: scale(0.985);
}
:where(.egen-card[data-pressable='true']:focus-visible) {
  outline: var(--border-ring-width, 2px) solid var(--ring);
  outline-offset: var(--border-ring-offset, 2px);
}
:where(.egen-card[data-selected='true']) {
  outline: 2px solid var(--egen-card-accent, var(--primary));
  outline-offset: 2px;
}
:where(.egen-card[data-disabled='true']) {
  opacity: var(--opacity-disabled, 0.5);
  pointer-events: none;
}

/* ---------- chargement ---------- */
:where(.egen-card__loading) {
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: var(--egen-card-radius);
  pointer-events: none;
  background: linear-gradient(100deg, transparent 20%, color-mix(in srgb, var(--foreground) 9%, transparent) 50%, transparent 80%);
  background-size: 200% 100%;
  animation: egenCardShimmer 1.4s linear infinite;
}
@keyframes egenCardShimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}

/* ---------- apparition ---------- */
:where(.egen-card[data-appear]) {
  animation-duration: calc(var(--egen-card-duration) * 1.6);
  animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  animation-fill-mode: both;
}
:where(.egen-card[data-appear='fade']) {
  animation-name: egenCardFade;
}
:where(.egen-card[data-appear='rise']) {
  animation-name: egenCardRise;
}
:where(.egen-card[data-appear='scale']) {
  animation-name: egenCardScale;
}
:where(.egen-card[data-appear='blur']) {
  animation-name: egenCardBlur;
}
@keyframes egenCardFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes egenCardRise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes egenCardScale {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes egenCardBlur {
  from {
    opacity: 0;
    filter: blur(8px);
  }
  to {
    opacity: 1;
    filter: blur(0);
  }
}

/* ---------- mouvement réduit ---------- */
@media (prefers-reduced-motion: reduce) {
  :where(.egen-card),
  :where(.egen-card__body),
  :where(.egen-card__mirror-surface),
  :where(.egen-card[data-variant='glass'] > .egen-card__sweep),
  :where(.egen-card[data-variant='glass'] > .egen-card__ring) {
    transition: none;
  }
  :where(.egen-card[data-appear]),
  :where(.egen-card__loading) {
    animation: none;
  }
}
`;

function ensureCardStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== CARD_CSS) el.textContent = CARD_CSS;
}

ensureCardStyles();

/* =============================================================================
 *  Décorations des variantes
 * ========================================================================== */

function DotsPattern() {
  return (
    <>
      <div className="egen-card__hline egen-card__hline--top" aria-hidden="true" />
      <div className="egen-card__hline egen-card__hline--bottom" aria-hidden="true" />
      <div className="egen-card__dots-frame" aria-hidden="true">
        <div className="egen-card__dots-grid">
          <span className="egen-card__dot" />
          <span className="egen-card__dot" />
          <span className="egen-card__dot" />
          <span className="egen-card__dot" />
        </div>
      </div>
    </>
  );
}

function GradientLines() {
  return (
    <>
      <div className="egen-card__gline egen-card__gline--top" aria-hidden="true" />
      <div className="egen-card__gline egen-card__gline--bottom" aria-hidden="true" />
      <div className="egen-card__gside egen-card__gside--left" aria-hidden="true" />
      <div className="egen-card__gside egen-card__gside--right" aria-hidden="true" />
    </>
  );
}

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;

function PlusIcons() {
  return (
    <>
      {CORNERS.map((pos) => (
        <svg
          key={pos}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          width={24}
          height={24}
          className={`egen-card__plus egen-card__plus--${pos}`}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />
        </svg>
      ))}
    </>
  );
}

function CornerBrackets() {
  return (
    <>
      {CORNERS.map((pos) => (
        <div key={pos} className={`egen-card__bracket egen-card__bracket--${pos}`} aria-hidden="true" />
      ))}
    </>
  );
}

/* =============================================================================
 *  Card
 * ========================================================================== */

const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  {
    variant = 'default',
    size = 'default',
    title,
    description,
    action,
    footer,
    children,
    as = 'div',
    titleAs = 'h3',
    className,
    style,
    contentClassName,
    contentStyle,
    headerClassName,
    titleClassName,
    descriptionClassName,
    footerClassName,
    radius,
    padding,
    gap,
    elevation,
    bordered = true,
    borderColor,
    background,
    accent,
    dotsColor,
    blur,
    layout = 'stack',
    align = 'start',
    fullWidth = true,
    decorated = true,
    hover = 'none',
    pressable = false,
    selected = false,
    disabled = false,
    loading = false,
    appear = 'none',
    duration,
    ...rest
  },
  ref,
) {
  const hasHeading = renderable(title) || renderable(description) || renderable(action);

  const content = (
    <div
      data-slot="card-body"
      className={cn('egen-card__body', contentClassName)}
      style={contentStyle}
      data-layout={layout === 'row' ? 'row' : undefined}
      data-align={align === 'start' ? undefined : align}
      data-loading={loading ? 'true' : undefined}
    >
      {hasHeading && (
        <CardHeader className={headerClassName}>
          {renderable(title) && (
            <CardTitle as={titleAs} className={cn('egen-card__title', titleClassName)}>
              {title}
            </CardTitle>
          )}
          {renderable(description) && (
            <CardDescription as="p" className={descriptionClassName}>
              {description}
            </CardDescription>
          )}
          {renderable(action) && <CardAction>{action}</CardAction>}
        </CardHeader>
      )}
      {children}
      {renderable(footer) && <CardFooter className={footerClassName}>{footer}</CardFooter>}
    </div>
  );

  let inner: React.ReactNode;
  switch (variant) {
    case 'dots':
      inner = (
        <>
          {decorated && <DotsPattern />}
          <div className="egen-card__inner-layer">{content}</div>
        </>
      );
      break;
    case 'gradient':
      inner = (
        <>
          {decorated && <GradientLines />}
          <div className="egen-card__inner-layer">{content}</div>
        </>
      );
      break;
    case 'inner':
      inner = <div className="egen-card__inner-panel">{content}</div>;
      break;
    case 'plus':
      inner = (
        <>
          {decorated && <PlusIcons />}
          {content}
        </>
      );
      break;
    case 'corners':
      inner = (
        <>
          {decorated && <CornerBrackets />}
          {content}
        </>
      );
      break;
    case 'glass':
      inner = (
        <>
          {decorated && <span className="egen-card__sweep" aria-hidden="true" />}
          {decorated && <span className="egen-card__ring" aria-hidden="true" />}
          {content}
        </>
      );
      break;
    case 'mirror':
      inner = (
        <>
          <div className="egen-card__mirror-surface">{content}</div>
          {decorated && <div className="egen-card__mirror-shadow" aria-hidden="true" />}
        </>
      );
      break;
    default:
      // 'default', 'neubrutalism', 'lifted' : cadre seul (bordure/ombre portées par le CSS de la variante).
      inner = content;
  }

  const vars = cardVars({ radius, padding, gap, bordered, borderColor, background, accent, dotsColor, blur, duration });

  return React.createElement(
    as,
    {
      ref,
      'data-slot': 'card',
      'data-variant': variant,
      'data-size': size === 'default' ? undefined : size,
      'data-full-width': fullWidth ? 'true' : undefined,
      'data-elevation': elevation,
      'data-hover': hover === 'none' ? undefined : hover,
      'data-pressable': pressable ? 'true' : undefined,
      'data-selected': selected ? 'true' : undefined,
      'data-disabled': disabled ? 'true' : undefined,
      'data-appear': appear === 'none' ? undefined : appear,
      'aria-busy': loading ? true : undefined,
      'aria-disabled': disabled ? true : undefined,
      className: cn('egen-card', className),
      style: { ...vars, ...style } as React.CSSProperties,
      ...rest,
    },
    inner,
    loading && <span key="loading" className="egen-card__loading" aria-hidden="true" />,
  );
});
Card.displayName = 'Card';

/* =============================================================================
 *  Sous-composants (API composée d'origine, conservée)
 * ========================================================================== */

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-header" className={cn(className)} {...props} />;
}

type CardTitleProps = Omit<React.ComponentProps<'div'>, 'ref'> & {
  /** Balise rendue. Défaut : 'div'. */
  as?: CardTitleElement;
};

function CardTitle({ as: Tag = 'div', className, ...props }: CardTitleProps) {
  return React.createElement(Tag, { 'data-slot': 'card-title', className: cn(className), ...props });
}

type CardDescriptionProps = Omit<React.ComponentProps<'div'>, 'ref'> & {
  /** Balise rendue. Défaut : 'div'. */
  as?: 'div' | 'p' | 'span';
};

function CardDescription({ as: Tag = 'div', className, ...props }: CardDescriptionProps) {
  return React.createElement(Tag, { 'data-slot': 'card-description', className: cn(className), ...props });
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-action" className={cn(className)} {...props} />;
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-content" className={cn(className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="card-footer" className={cn(className)} {...props} />;
}

/** Nom du composant dans le framework (`DecoratedCard`) : même composant, pour migrer sans changer les imports. */
const DecoratedCard = Card;

export {
  Card,
  DecoratedCard,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  cardVariantNames,
};
export type {
  CardProps,
  CardVariant,
  CardSize,
  CardSpace,
  CardRadius,
  CardElevation,
  CardHover,
  CardAppear,
  CardElement,
  CardTitleElement,
  CardTitleProps,
  CardDescriptionProps,
};
