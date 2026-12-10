'use client';

import * as React from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { cn } from 'cn';

// =============================================================================
//  Tabs — « Icon Expand » (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Portage de « Discrete Tabs » sur l'architecture du kit. Des pastilles
//  réduites à leur icône : la pastille active s'étend en un ressort pour révéler
//  son libellé (fondu + flou), les autres se décalent en douceur (animation de
//  layout `motion`). Animations d'origine conservées : ressort 20/230/1,2,
//  fondu du libellé 0,2 s, flou 4 px — chaque valeur est désormais réglable.
//
//  Construit sur Radix Tabs : rôles tablist/tab/tabpanel, navigation clavier
//  (flèches de l'axe, Home/End), activation automatique ou manuelle, panneaux.
//  L'original, fait de <div onClick>, n'offrait ni l'un ni l'autre.
//
//  ── Deux orientations, un seul design ───────────────────────────────────────
//  `orientation="horizontal | vertical"`. Les pastilles s'empilent en colonne ;
//  l'active s'étend toujours sur sa largeur pour révéler le libellé. Mêmes
//  ressorts, mêmes effets. `listPosition` place la liste avant ou après les
//  panneaux (dessus/dessous, gauche/droite).
//
//  ── Sticky ──────────────────────────────────────────────────────────────────
//  La liste est collée (position: sticky) par défaut : elle ne défile pas tant
//  que le contenu de l'onglet courant n'est pas terminé, quelle que soit
//  l'orientation. Aucun ancêtre ne doit avoir overflow hidden/auto entre la
//  liste et le conteneur de scroll. `sticky`, `stickyOffset`, `backdrop`.
//
//  ── Utilisation ─────────────────────────────────────────────────────────────
//   <TabsIconExpand items={[{ value: 'inbox', label: 'Inbox', icon: InboxIcon, content: … }]} />
//   `icon` accepte un élément (<Icon />) ou un composant (reçoit `size`).
//   Sans `items`, les trois onglets d'origine (Inbox, Planner, Alerts) sont rendus.
//
//  ── Configuration (tout est optionnel) ──────────────────────────────────────
//   Contrôle    value · defaultValue · onValueChange · activationMode · loop · dir
//   Design      variant · size · accent · accentForeground · radius · font ·
//               uppercase · shadow · ring · iconSize · gap · align · wrap · labels
//   Animation   animated · spring (damping, stiffness, mass) · labelDuration ·
//               labelBlur · shine · reducedMotion · contentAnimation
//   Sticky      sticky · stickyOffset · backdrop
//   Slots       className · classNames · style
//   Par onglet  value · label · icon · content · disabled · badge
//
//  ── CSS ─────────────────────────────────────────────────────────────────────
//  Feuille injectée UNE fois dans <head>, classes préfixées `egen-tie*`, toutes
//  les règles en `:where()` (spécificité 0) : les utilitaires Tailwind du
//  consommateur (non layerés dans le core) l'emportent toujours. Couleurs 100 %
//  thème : --secondary, --background, --primary, --border, --shadow-*, --radius-*.
// =============================================================================

/* =============================================================================
 *  Types publics
 * ========================================================================== */

type TabsIconExpandOrientation = 'horizontal' | 'vertical';
/** Traitement de la pastille. `solid` reproduit à l'identique le rendu d'origine. */
type TabsIconExpandVariant = 'solid' | 'soft' | 'outline' | 'ghost' | 'glass' | 'inverse' | 'brutal';
type TabsIconExpandSize = 'sm' | 'md' | 'lg';
type TabsIconExpandLabels = 'active' | 'all' | 'none';
type TabsIconExpandShadow = 'none' | 'sm' | 'md' | 'lg';
type TabsIconExpandContentAnimation = 'none' | 'fade' | 'rise' | 'slide' | 'blur' | 'scale';
type TabsIconExpandRadius =
  number | 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full' | (string & Record<never, never>);

/** Icône : un élément (`<Icon />`) ou un composant (lucide-react, maison…) qui reçoit `size`. */
type TabsIconExpandIcon = React.ReactNode | React.ElementType;

interface TabsIconExpandItem {
  /** Identifiant de l'onglet (valeur Radix). */
  value: string;
  /** Libellé : affiché dans la pastille active, et nom accessible des autres. */
  label: string;
  icon: TabsIconExpandIcon;
  /** Contenu du panneau associé. Sans contenu, aucun panneau n'est rendu. */
  content?: React.ReactNode;
  disabled?: boolean;
  /** Pastille sur l'icône : `true` = point, texte/nombre = compteur. */
  badge?: string | number | boolean;
}

/** Ressort de l'animation de layout. */
interface TabsIconExpandSpring {
  /** Amortissement. Défaut 20. */
  damping?: number;
  /** Raideur. Défaut 230. */
  stiffness?: number;
  /** Masse. Défaut 1,2. */
  mass?: number;
}

type TabsIconExpandSlot = 'root' | 'list' | 'item' | 'pill' | 'icon' | 'label' | 'badge' | 'content';

interface TabsIconExpandProps extends Omit<
  React.ComponentProps<'div'>,
  'defaultValue' | 'dir' | 'onChange' | 'children' | 'ref'
> {
  /** Onglets. Défaut : Inbox, Planner, Alerts (les trois onglets d'origine). */
  items?: TabsIconExpandItem[];
  /** Onglet actif (mode contrôlé). */
  value?: string;
  /** Onglet actif au départ (mode non contrôlé). Défaut : le premier. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Orientation. Défaut : 'horizontal'. */
  orientation?: TabsIconExpandOrientation;
  /** Activation au focus clavier (`automatic`) ou à la validation (`manual`). Défaut : 'automatic'. */
  activationMode?: 'automatic' | 'manual';
  /** Le focus clavier boucle aux extrémités. Défaut : true. */
  loop?: boolean;
  dir?: 'ltr' | 'rtl';
  /** Nom accessible de la liste d'onglets. */
  listLabel?: string;
  /** Place la liste avant (`start`, défaut) ou après (`end`) les panneaux. */
  listPosition?: 'start' | 'end';
  /** Traitement de la pastille. Défaut : 'solid'. */
  variant?: TabsIconExpandVariant;
  /** Gabarit : padding, icône et corps du texte (sm 8px/18px, md 12px/22px, lg 14px/26px). Défaut : 'md'. */
  size?: TabsIconExpandSize;
  /** Couleur de l'onglet actif (CSS). Défaut : `var(--primary)`. */
  accent?: string;
  /** Couleur du texte sur fond d'accent (variants inverse et brutal). Défaut : `var(--primary-foreground)`. */
  accentForeground?: string;
  /** Rayon des pastilles : nombre (px), jeton (sm…2xl, full), ou valeur CSS en px/%. Défaut : 25. */
  radius?: TabsIconExpandRadius;
  /** Police des libellés. Défaut : 'mono'. */
  font?: 'mono' | 'sans';
  /** Libellés en capitales. Défaut : true. */
  uppercase?: boolean;
  /** Ombre portée de la pastille. Défaut : propre à la variante (md pour solid et glass). */
  shadow?: TabsIconExpandShadow;
  /** Anneau de séparation de la couleur de fond. Défaut : true pour solid, false sinon. */
  ring?: boolean;
  /** Taille de l'icône (px). Défaut : selon `size`. */
  iconSize?: number;
  /** Espace entre pastilles (nombre = px, ou longueur CSS). Défaut : 1rem. */
  gap?: number | string;
  /** Placement de la liste dans son conteneur. Défaut : début. */
  align?: 'start' | 'center' | 'end';
  /** Les pastilles passent à la ligne quand la place manque (horizontal). Défaut : false. */
  wrap?: boolean;
  /** Libellés : `active` (défaut, l'active s'étend), `all` (toutes étendues) ou `none` (icônes seules). */
  labels?: TabsIconExpandLabels;
  /** `false` coupe toutes les animations. Défaut : true. */
  animated?: boolean;
  /** Ressort de l'animation de layout. */
  spring?: TabsIconExpandSpring;
  /** Durée du fondu du libellé (s). Défaut 0,2. */
  labelDuration?: number;
  /** Flou de départ du libellé (px). Défaut 4. */
  labelBlur?: number;
  /** Balayage lumineux sur la pastille qui vient de s'activer. Défaut : false. */
  shine?: boolean;
  /** `auto` suit prefers-reduced-motion ; `always` coupe les animations ; `never` les force. */
  reducedMotion?: 'auto' | 'always' | 'never';
  /** Liste collée pendant le défilement. Défaut : true. */
  sticky?: boolean;
  /** Distance au bord haut du conteneur de scroll quand la liste est collée (nombre = px, ou longueur CSS). Défaut : 0. */
  stickyOffset?: number | string;
  /** Fond de la liste collée : `none` (défaut), `blur` (verre dépoli) ou `solid` (couleur de fond du thème). */
  backdrop?: 'none' | 'blur' | 'solid';
  /** Animation d'entrée des panneaux. `slide` suit l'axe de la liste. Défaut : 'none'. */
  contentAnimation?: TabsIconExpandContentAnimation;
  /** Durée de l'animation d'entrée des panneaux (ms). Défaut : 320. */
  contentDuration?: number;
  /** Courbe CSS de l'animation d'entrée des panneaux. */
  contentEasing?: string;
  /** Classes de chaque zone. */
  classNames?: Partial<Record<TabsIconExpandSlot, string>>;
}

/* =============================================================================
 *  Icônes d'origine (Inbox, Planner, Alerts) et onglets par défaut
 * ========================================================================== */

type IconProps = React.SVGProps<SVGSVGElement> & { size?: number };

const IconCalendar = ({ className, size = 20, ...props }: IconProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 20 20"
    className={className}
    {...props}
  >
    <g fill="currentColor">
      <path d="M5.25 12a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H6a.75.75 0 0 1-.75-.75V12ZM6 13.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V14a.75.75 0 0 0-.75-.75H6ZM7.25 12a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H8a.75.75 0 0 1-.75-.75V12ZM8 13.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V14a.75.75 0 0 0-.75-.75H8ZM9.25 10a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H10a.75.75 0 0 1-.75-.75V10Zm.75 1.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V12a.75.75 0 0 0-.75-.75H10ZM9.25 14a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H10a.75.75 0 0 1-.75-.75V14ZM12 9.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V10a.75.75 0 0 0-.75-.75H12ZM11.25 12a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H12a.75.75 0 0 1-.75-.75V12Zm.75 1.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V14a.75.75 0 0 0-.75-.75H12ZM13.25 10a.75.75 0 0 1 .75-.75h.01a.75.75 0 0 1 .75.75v.01a.75.75 0 0 1-.75.75H14a.75.75 0 0 1-.75-.75V10Zm.75 1.25a.75.75 0 0 0-.75.75v.01c0 .414.336.75.75.75h.01a.75.75 0 0 0 .75-.75V12a.75.75 0 0 0-.75-.75H14Z" />
      <path
        fillRule="evenodd"
        d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z"
        clipRule="evenodd"
      />
    </g>
  </svg>
);

const IconAlert = ({ className, size = 20, ...props }: IconProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    {...props}
  >
    <path
      fill="currentColor"
      d="M17.1 12.6v-1.8A5.4 5.4 0 0 0 13 5.6V3a1 1 0 0 0-2 0v2.4a5.4 5.4 0 0 0-4 5.5v1.8c0 2.4-1.9 3-1.9 4.2c0 .6 0 1.2.5 1.2h13c.5 0 .5-.6.5-1.2c0-1.2-1.9-1.8-1.9-4.2ZM8.8 19a3.5 3.5 0 0 0 6.4 0z"
    />
  </svg>
);

const IconInbox = ({ className, size = 20, ...props }: IconProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    {...props}
  >
    <path
      fill="currentColor"
      d="M19 4H5a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3Zm0 2l-6.5 4.47a1 1 0 0 1-1 0L5 6Z"
    />
  </svg>
);

/** Icônes d'origine, exportées pour la démo et la migration. */
const tabsIconExpandIcons = { Inbox: IconInbox, Planner: IconCalendar, Alerts: IconAlert };

/** Les trois onglets d'origine. */
const tabsIconExpandDefaultItems: TabsIconExpandItem[] = [
  { value: 'Inbox', label: 'Inbox', icon: IconInbox },
  { value: 'Planner', label: 'Planner', icon: IconCalendar },
  { value: 'Alerts', label: 'Alerts', icon: IconAlert },
];

/* =============================================================================
 *  Résolution des props
 * ========================================================================== */

const SIZES: Record<
  TabsIconExpandSize,
  { icon: number; padY: number; padX: number; padXActive: number; font: string }
> = {
  sm: { icon: 18, padY: 8, padX: 8, padXActive: 12, font: '0.75rem' },
  md: { icon: 22, padY: 12, padX: 12, padXActive: 16, font: '0.875rem' },
  lg: { icon: 26, padY: 14, padX: 14, padXActive: 20, font: '1rem' },
};

const RADII: Record<string, number> = { none: 0, sm: 4, md: 6, lg: 8, xl: 12, '2xl': 16, full: 9999 };

const SHADOWS: Record<TabsIconExpandShadow, string> = {
  // jamais `none` : il serait invalide dans la liste `box-shadow: <inset>, <ombre>` et ferait ignorer toute la déclaration
  none: '0 0 0 0 transparent',
  sm: 'var(--shadow-sm, 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1))',
  md: 'var(--shadow-md, 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1))',
  lg: 'var(--shadow-lg, 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1))',
};

const cssLength = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

/** Rayon en valeur acceptée par motion (px ou %) pour que la déformation de layout soit corrigée. */
function resolveRadius(radius: TabsIconExpandRadius | undefined): number | string {
  if (radius === undefined) return 25;
  if (typeof radius === 'number') return radius;
  return RADII[radius] ?? radius;
}

/** Composant (fonction, classe ou forwardRef/memo) par opposition à un nœud React. */
function isIconComponent(icon: TabsIconExpandIcon): icon is React.ElementType {
  if (React.isValidElement(icon)) return false;
  return typeof icon === 'function' || (typeof icon === 'object' && icon !== null && '$$typeof' in icon);
}

function renderIcon(icon: TabsIconExpandIcon, size: number): React.ReactNode {
  return isIconComponent(icon) ? React.createElement(icon, { size }) : icon;
}

/* =============================================================================
 *  Feuille de style (injectée une seule fois dans <head>)
 *  Tout en :where() — spécificité 0 : les classes du consommateur gagnent.
 * ========================================================================== */

const STYLE_ID = 'egen-tabs-icon-expand-styles';

const ICON_EXPAND_CSS = `
:where(.egen-tie) {
  --egen-tie-accent: var(--primary);
  --egen-tie-on-accent: var(--primary-foreground, #fff);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
:where(.egen-tie[data-orientation='vertical']) {
  flex-direction: row;
}
:where(.egen-tie[data-list-position='end'][data-orientation='horizontal']) {
  flex-direction: column-reverse;
}
:where(.egen-tie[data-list-position='end'][data-orientation='vertical']) {
  flex-direction: row-reverse;
}

/* ---------- liste ---------- */
:where(.egen-tie-list) {
  display: flex;
  align-items: center;
  gap: var(--egen-tie-gap, 1rem);
  width: fit-content;
  max-width: 100%;
}
:where(.egen-tie-list[data-orientation='vertical']) {
  flex-direction: column;
  align-items: flex-start;
}
:where(.egen-tie-list[data-wrap='true']) {
  flex-wrap: wrap;
}
:where(.egen-tie-list[data-orientation='horizontal'][data-align='center']) {
  align-self: center;
}
:where(.egen-tie-list[data-orientation='horizontal'][data-align='end']) {
  align-self: flex-end;
}
:where(.egen-tie-list[data-orientation='vertical'][data-align='center']) {
  align-self: center;
}
:where(.egen-tie-list[data-orientation='vertical'][data-align='end']) {
  align-self: flex-end;
}
:where(.egen-tie-list[data-sticky='true']) {
  position: sticky;
  top: var(--egen-tie-sticky-top, 0px);
  z-index: var(--egen-tie-z, 10);
  align-self: flex-start;
}
:where(.egen-tie-list[data-sticky='true'][data-align='center']) {
  align-self: center;
}
:where(.egen-tie-list[data-sticky='true'][data-align='end']) {
  align-self: flex-end;
}
:where(.egen-tie-list[data-backdrop='blur']) {
  padding: 0.5rem;
  border-radius: var(--radius-xl, 0.75rem);
  background: color-mix(in srgb, var(--background) 72%, transparent);
  -webkit-backdrop-filter: blur(14px);
  backdrop-filter: blur(14px);
}
:where(.egen-tie-list[data-backdrop='solid']) {
  padding: 0.5rem;
  border-radius: var(--radius-xl, 0.75rem);
  background: var(--background);
}

/* ---------- onglet (zone de clic) ---------- */
:where(.egen-tie-item) {
  display: flex;
  width: fit-content;
  height: fit-content;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
:where(.egen-tie-item[data-disabled]) {
  cursor: not-allowed;
  opacity: 0.5;
}
:where(.egen-tie-item:focus-visible) {
  outline: none;
}

/* ---------- pastille ---------- */
:where(.egen-tie-pill) {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  overflow: hidden;
  padding: var(--egen-tie-pad-y, 12px) var(--egen-tie-pad-x, 12px);
  background: var(--secondary, var(--muted));
  color: inherit;
  outline: var(--egen-tie-ring, none);
  box-shadow: var(--egen-tie-inset, 0 0 0 0 transparent), var(--egen-tie-shadow, 0 0 0 0 transparent);
  font-family: var(--egen-tie-font, var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace));
  font-size: var(--egen-tie-font-size, 0.875rem);
  font-weight: 500;
  text-transform: var(--egen-tie-case, uppercase);
  transition: color 75ms ease-out;
}
:where(.egen-tie-pill[data-active='true']) {
  padding-inline: var(--egen-tie-pad-x-active, 16px);
  color: var(--egen-tie-accent);
}
:where(.egen-tie-item:focus-visible .egen-tie-pill) {
  outline: 2px solid var(--ring, currentColor);
  outline-offset: 2px;
}
:where(.egen-tie-icon) {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
}
:where(.egen-tie-icon > svg) {
  width: var(--egen-tie-icon, 22px);
  height: var(--egen-tie-icon, 22px);
}
:where(.egen-tie-label-wrap) {
  display: flex;
  align-items: center;
}
:where(.egen-tie-label) {
  position: relative;
  display: inline-block;
  font-family: inherit;
  font-size: inherit;
  font-weight: 500;
  white-space: nowrap;
  text-transform: inherit;
}
:where(.egen-tie-badge) {
  position: absolute;
  top: -3px;
  inset-inline-end: -4px;
  box-sizing: border-box;
  min-width: 8px;
  height: 8px;
  padding: 0 3px;
  border-radius: 9999px;
  background: var(--egen-tie-accent);
  color: var(--egen-tie-on-accent);
  box-shadow: 0 0 0 2px var(--secondary, var(--muted));
  font-size: 9px;
  font-weight: 700;
  line-height: 8px;
  text-align: center;
}
:where(.egen-tie-badge[data-count='true']) {
  top: -6px;
  inset-inline-end: -8px;
  min-width: 14px;
  height: 14px;
  line-height: 14px;
}

/* ---------- variantes de la pastille ---------- */
:where(.egen-tie-pill[data-variant='soft']) {
  background: color-mix(in srgb, var(--foreground) 6%, transparent);
}
:where(.egen-tie-pill[data-variant='soft'][data-active='true']) {
  background: color-mix(in srgb, var(--egen-tie-accent) 16%, transparent);
}
:where(.egen-tie-pill[data-variant='outline']) {
  --egen-tie-inset: inset 0 0 0 1px var(--border);
  background: transparent;
}
:where(.egen-tie-pill[data-variant='outline'][data-active='true']) {
  --egen-tie-inset: inset 0 0 0 1px var(--egen-tie-accent);
}
:where(.egen-tie-pill[data-variant='ghost']) {
  background: transparent;
}
:where(.egen-tie-pill[data-variant='ghost'][data-active='true']) {
  background: var(--muted);
}
:where(.egen-tie-pill[data-variant='glass']) {
  --egen-tie-inset: inset 0 1px 0 color-mix(in srgb, #fff 55%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--foreground) 12%, transparent);
  background: color-mix(in srgb, var(--background) 38%, transparent);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  backdrop-filter: blur(12px) saturate(150%);
}
:where(.egen-tie-pill[data-variant='brutal']) {
  --egen-tie-inset: inset 0 0 0 2px var(--foreground);
  background: var(--background);
}
:where(.egen-tie-pill[data-variant='inverse'][data-active='true']),
:where(.egen-tie-pill[data-variant='brutal'][data-active='true']) {
  background: var(--egen-tie-accent);
  color: var(--egen-tie-on-accent);
}

/* ---------- balayage lumineux (prop shine) ---------- */
:where(.egen-tie-pill[data-shine='true'])::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(105deg, transparent 30%, color-mix(in srgb, #fff 60%, transparent) 50%, transparent 70%);
  transform: translateX(-120%);
  animation: egenTieShine 0.8s ease-out forwards;
}
@keyframes egenTieShine {
  to {
    transform: translateX(120%);
  }
}

/* ---------- panneaux ---------- */
:where(.egen-tie-content) {
  flex: 1;
  outline: none;
}
:where(.egen-tie-content[data-animation]) {
  animation-duration: var(--egen-tie-dur, 320ms);
  animation-timing-function: var(--egen-tie-ease, cubic-bezier(0.22, 1, 0.36, 1));
  animation-fill-mode: both;
}
:where(.egen-tie-content[data-animation='fade']) {
  animation-name: egenTieFade;
}
:where(.egen-tie-content[data-animation='rise']) {
  animation-name: egenTieRise;
}
:where(.egen-tie-content[data-animation='blur']) {
  animation-name: egenTieBlur;
}
:where(.egen-tie-content[data-animation='scale']) {
  animation-name: egenTieScale;
}
:where(.egen-tie-content[data-animation='slide'][data-orientation='horizontal']) {
  animation-name: egenTieSlideX;
}
:where(.egen-tie-content[data-animation='slide'][data-orientation='vertical']) {
  animation-name: egenTieSlideY;
}
@keyframes egenTieFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes egenTieRise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes egenTieBlur {
  from {
    opacity: 0;
    filter: blur(6px);
  }
  to {
    opacity: 1;
    filter: blur(0);
  }
}
@keyframes egenTieScale {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes egenTieSlideX {
  from {
    opacity: 0;
    transform: translateX(14px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes egenTieSlideY {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* ---------- mouvement réduit ---------- */
@media (prefers-reduced-motion: reduce) {
  :where(.egen-tie[data-motion='auto'] .egen-tie-pill) {
    transition: none;
  }
  :where(.egen-tie[data-motion='auto'] .egen-tie-pill[data-shine='true'])::after {
    animation: none;
    opacity: 0;
  }
  :where(.egen-tie-content[data-animation]) {
    animation: none;
  }
}
:where(.egen-tie[data-motion='reduce'] .egen-tie-pill) {
  transition: none;
}
:where(.egen-tie[data-motion='reduce'] .egen-tie-pill[data-shine='true'])::after {
  animation: none;
  opacity: 0;
}
`;

function ensureIconExpandStyles() {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== ICON_EXPAND_CSS) el.textContent = ICON_EXPAND_CSS;
}

ensureIconExpandStyles();

/* =============================================================================
 *  Pastille
 * ========================================================================== */

interface ItemProps {
  item: TabsIconExpandItem;
  uid: string;
  active: boolean;
  showLabel: boolean;
  /** Le libellé s'anime à l'entrée (jamais pour l'onglet actif au premier rendu). */
  animateLabel: boolean;
  variant: TabsIconExpandVariant;
  radius: number | string;
  iconSize: number;
  shine: boolean;
  reduced: boolean;
  spring: Required<TabsIconExpandSpring>;
  labelDuration: number;
  labelBlur: number;
  classNames?: TabsIconExpandProps['classNames'];
}

function Item({
  item,
  uid,
  active,
  showLabel,
  animateLabel,
  variant,
  radius,
  iconSize,
  shine,
  reduced,
  spring,
  labelDuration,
  labelBlur,
  classNames,
}: ItemProps) {
  const [shining, setShining] = React.useState(false);
  const loaded = React.useRef(false);

  // Balayage lumineux : seulement quand l'onglet vient de s'activer (jamais au premier rendu).
  React.useEffect(() => {
    if (!active) {
      loaded.current = true;
      return;
    }
    if (!shine || reduced || !loaded.current) {
      loaded.current = true;
      return;
    }
    setShining(true);
    const timer = setTimeout(() => setShining(false), 800);
    return () => clearTimeout(timer);
  }, [active, shine, reduced]);

  const layoutTransition = reduced
    ? { layout: { duration: 0 } }
    : { layout: { type: 'spring' as const, damping: spring.damping, stiffness: spring.stiffness, mass: spring.mass } };

  const badge = item.badge;
  const hasBadge = badge !== undefined && badge !== false;
  const badgeCount = hasBadge && badge !== true;

  return (
    <TabsPrimitive.Trigger asChild value={item.value} disabled={item.disabled}>
      <motion.button
        type="button"
        layoutId={`${uid}-button-${item.value}`}
        layout
        transition={layoutTransition}
        className={cn('egen-tie-item', classNames?.item)}
        style={{ willChange: 'transform' }}
        aria-label={showLabel ? undefined : item.label}
        title={showLabel ? undefined : item.label}
      >
        <motion.span
          layout
          transition={layoutTransition}
          className={cn('egen-tie-pill', classNames?.pill)}
          data-variant={variant}
          data-active={active ? 'true' : 'false'}
          data-shine={shining ? 'true' : undefined}
          style={{ borderRadius: radius }}
        >
          <motion.span
            layoutId={`${uid}-icon-${item.value}`}
            className={cn('egen-tie-icon', classNames?.icon)}
            style={{ willChange: 'transform' }}
            aria-hidden="true"
          >
            {renderIcon(item.icon, iconSize)}
            {hasBadge && (
              <span
                className={cn('egen-tie-badge', classNames?.badge)}
                data-count={badgeCount ? 'true' : undefined}
                aria-hidden="true"
              >
                {badgeCount ? badge : null}
              </span>
            )}
          </motion.span>
          {showLabel && (
            <motion.span
              className="egen-tie-label-wrap"
              initial={animateLabel ? { opacity: 0, filter: `blur(${labelBlur}px)` } : false}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: animateLabel && !reduced ? labelDuration : 0, ease: [0.86, 0, 0.07, 1] }}
            >
              <motion.span
                layoutId={`${uid}-text-${item.value}`}
                className={cn('egen-tie-label', classNames?.label)}
                style={{ willChange: 'transform' }}
              >
                {item.label}
              </motion.span>
            </motion.span>
          )}
        </motion.span>
      </motion.button>
    </TabsPrimitive.Trigger>
  );
}

/* =============================================================================
 *  Composant
 * ========================================================================== */

function TabsIconExpand({
  items = tabsIconExpandDefaultItems,
  value,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  loop = true,
  dir,
  listLabel,
  listPosition = 'start',
  variant = 'solid',
  size = 'md',
  accent,
  accentForeground,
  radius,
  font = 'mono',
  uppercase = true,
  shadow,
  ring,
  iconSize,
  gap,
  align,
  wrap = false,
  labels = 'active',
  animated = true,
  spring,
  labelDuration = 0.2,
  labelBlur = 4,
  shine = false,
  reducedMotion = 'auto',
  sticky = true,
  stickyOffset,
  backdrop = 'none',
  contentAnimation = 'none',
  contentDuration,
  contentEasing,
  className,
  classNames,
  style,
  ...rest
}: TabsIconExpandProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const systemReduced = useReducedMotion();
  const reduced =
    !animated || (reducedMotion === 'always' ? true : reducedMotion === 'never' ? false : !!systemReduced);

  // État géré ici (et non par Radix) : la liste doit se re-rendre à chaque changement
  // pour que l'animation de layout recalcule la position de toutes les pastilles.
  const firstValue = items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? '';
  const [inner, setInner] = React.useState(defaultValue ?? firstValue);
  const current = value !== undefined ? value : inner;
  const initial = React.useRef(current).current;
  const interacted = React.useRef(false);
  React.useEffect(() => {
    if (current !== initial) interacted.current = true;
  }, [current, initial]);
  const handleChange = (next: string) => {
    interacted.current = true;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const sizes = SIZES[size] ?? SIZES.md;
  const resolvedIcon = iconSize ?? sizes.icon;
  const resolvedRadius = resolveRadius(radius);
  const resolvedShadow = shadow ?? (variant === 'solid' || variant === 'glass' ? 'md' : 'none');
  const resolvedRing = ring ?? variant === 'solid';
  const springValues: Required<TabsIconExpandSpring> = {
    damping: spring?.damping ?? 20,
    stiffness: spring?.stiffness ?? 230,
    mass: spring?.mass ?? 1.2,
  };

  const vars: Record<string, string> = {
    '--egen-tie-pad-y': `${sizes.padY}px`,
    '--egen-tie-pad-x': `${sizes.padX}px`,
    '--egen-tie-pad-x-active': `${sizes.padXActive}px`,
    '--egen-tie-icon': `${resolvedIcon}px`,
    '--egen-tie-font-size': sizes.font,
    '--egen-tie-case': uppercase ? 'uppercase' : 'none',
    '--egen-tie-shadow':
      variant === 'brutal' && shadow === undefined ? '3px 3px 0 0 var(--foreground)' : SHADOWS[resolvedShadow],
    '--egen-tie-ring': resolvedRing ? '2px solid var(--background)' : 'none',
  };
  if (font === 'sans') vars['--egen-tie-font'] = 'var(--font-sans, ui-sans-serif, system-ui, sans-serif)';
  if (accent) vars['--egen-tie-accent'] = accent;
  if (accentForeground) vars['--egen-tie-on-accent'] = accentForeground;
  if (gap !== undefined) vars['--egen-tie-gap'] = cssLength(gap);
  if (stickyOffset !== undefined) vars['--egen-tie-sticky-top'] = cssLength(stickyOffset);
  if (contentDuration !== undefined) vars['--egen-tie-dur'] = `${contentDuration}ms`;
  if (contentEasing) vars['--egen-tie-ease'] = contentEasing;

  if (items.length === 0) return null;

  return (
    <TabsPrimitive.Root
      data-slot="tabs-icon-expand"
      className={cn('egen-tie', className, classNames?.root)}
      style={{ ...vars, ...style } as React.CSSProperties}
      value={current}
      onValueChange={handleChange}
      orientation={orientation}
      activationMode={activationMode}
      dir={dir}
      data-orientation={orientation}
      data-list-position={listPosition}
      data-motion={reducedMotion === 'always' ? 'reduce' : reducedMotion === 'never' ? 'full' : 'auto'}
      {...rest}
    >
      <LayoutGroup id={uid}>
        <TabsPrimitive.List
          aria-label={listLabel}
          loop={loop}
          className={cn('egen-tie-list', classNames?.list)}
          data-orientation={orientation}
          data-sticky={sticky ? 'true' : undefined}
          data-backdrop={backdrop === 'none' ? undefined : backdrop}
          data-align={align === undefined || align === 'start' ? undefined : align}
          data-wrap={wrap ? 'true' : undefined}
        >
          {items.map((item) => {
            const active = item.value === current;
            const showLabel = labels === 'all' || (labels === 'active' && active);
            return (
              <Item
                key={item.value}
                item={item}
                uid={uid}
                active={active}
                showLabel={showLabel}
                animateLabel={labels === 'active' && (interacted.current || current !== initial)}
                variant={variant}
                radius={resolvedRadius}
                iconSize={resolvedIcon}
                shine={shine}
                reduced={reduced}
                spring={springValues}
                labelDuration={labelDuration}
                labelBlur={labelBlur}
                classNames={classNames}
              />
            );
          })}
        </TabsPrimitive.List>
      </LayoutGroup>
      {items.map((item) =>
        item.content === undefined ? null : (
          <TabsPrimitive.Content
            key={item.value}
            value={item.value}
            className={cn('egen-tie-content', classNames?.content)}
            data-animation={contentAnimation === 'none' ? undefined : contentAnimation}
            data-orientation={orientation}
          >
            {item.content}
          </TabsPrimitive.Content>
        ),
      )}
    </TabsPrimitive.Root>
  );
}

/** Nom d'origine du composant (Discrete Tabs) : même composant, pour migrer sans changer d'import. */
const DiscreteTabs = TabsIconExpand;

export default TabsIconExpand;
export { TabsIconExpand, DiscreteTabs, tabsIconExpandDefaultItems, tabsIconExpandIcons };
export type {
  TabsIconExpandProps,
  TabsIconExpandItem,
  TabsIconExpandIcon,
  TabsIconExpandSpring,
  TabsIconExpandOrientation,
  TabsIconExpandVariant,
  TabsIconExpandSize,
  TabsIconExpandLabels,
  TabsIconExpandShadow,
  TabsIconExpandRadius,
  TabsIconExpandContentAnimation,
  TabsIconExpandSlot,
};
