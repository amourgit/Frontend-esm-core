'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Tabs as TabsPrimitive } from 'radix-ui';

// =============================================================================
//  Tabs — « Liquid Waterline » (@egen/ui-kit, registry new-york-v4)
//
//  Portage du LiquidNavbar « Waterline » (Nimbus UI) sur la primitive Radix
//  Tabs : la liste EST la pilule d'eau, l'onglet actif est la goutte qui
//  s'étire, se scinde en micro-gouttelettes sur les grands sauts et fusionne
//  avec une ondulation. Curseur = ménisque, tap = vague, chaque trigger joue
//  sa scène icône (prop `fx` : "pop|drop|spin|glow|wave|plane|none", défaut
//  "pop" si le trigger contient un svg, "none" sinon).
//
//  L'eau est rendue par un mini shader WebGL (uniquement dans la pilule,
//  en pause hors écran) ; sans WebGL, fallback = goutte CSS. Aucune dépendance
//  hors React. Toutes les animations/physiques d'origine sont conservées à
//  l'identique : chaque réglage ci-dessous a pour défaut la valeur d'origine.
//
//  ── Deux orientations, un seul design ───────────────────────────────────────
//  `<Tabs orientation="horizontal | vertical">`. La goutte garde sa forme de
//  capsule (elle épouse l'onglet actif) ; en vertical elle glisse sur l'axe Y,
//  la pilule devient une colonne, ménisque / ondulations / scission en
//  gouttelettes suivent le nouvel axe. `listPosition` place la liste avant
//  ou après le contenu dans les deux orientations.
//
//  ── Personnalisation (tout est optionnel) ───────────────────────────────────
//   TabsList    size · palette · colors · shine · feel · physics · effects ·
//               speed · sound · tone · compact · fill · triggerAlign · gap ·
//               inset · renderer · maxDpr · reducedMotion · defaultFx
//   TabsTrigger fx
//   TabsContent animation · duration · easing
//   Presets exportés : tabsPalettes (couleurs de l'eau), tabsFeels (physique).
//
//  Couleurs 100 % thème : --n-fg/-soft dérivent de var(--foreground)
//  /var(--background) — suit clair/sombre automatiquement ; `tone` sur TabsList
//  force le rendu « dark » du shader (défaut : détection de la classe .dark).
//
//  Mesures typographiques sur tokens : --spacing, --sizing-control-*,
//  --component-button-*, --radius-full, --component-button-font-weight.
// =============================================================================

type LiquidFx = 'pop' | 'drop' | 'spin' | 'glow' | 'wave' | 'plane' | 'none';

/** Scène icône jouée par un trigger à son activation. */
type TabsFx = LiquidFx;

const PAD = 14; // canvas bleed around the pill, for shadows and ripples
const FX_MS = 1400; // > plus longue scène icône (door 1.3s)
const DROP_RIPPLE_MS = 430; // ripple « drop » synchrone de l'éclaboussure (~46 % de .95 s)

/* =============================================================================
 *  Types publics & presets
 * ========================================================================== */

type RGB = [number, number, number];
/** Couleur du shader : hex (`#0af`, `#00aaff`) ou triplet RGB 0..1. */
type TabsColorInput = string | RGB;

type TabsPaletteName = 'aqua' | 'lagoon' | 'glacier' | 'ember' | 'orchid' | 'mercury' | 'aurora';
type TabsFeelName = 'liquid' | 'viscous' | 'snappy' | 'jelly';
type TabsListSize = 'sm' | 'md' | 'lg';
type TabsContentAnimation = 'none' | 'fade' | 'rise' | 'slide' | 'blur' | 'scale';

/** Teinte de l'eau (une couleur par rôle, clair / sombre). */
interface TabsLiquidColors {
  /** Teinte du corps de la goutte (thème clair). */
  tint?: TabsColorInput;
  /** Teinte du corps de la goutte (thème sombre). */
  tintDark?: TabsColorInput;
  /** Liseré de la goutte (thème clair). */
  rim?: TabsColorInput;
  /** Liseré de la goutte (thème sombre). */
  rimDark?: TabsColorInput;
  /** Ombre portée sous la goutte. */
  shadow?: TabsColorInput;
  /** Couleur CSS de la goutte de secours (sans WebGL). Défaut : var(--primary). */
  accent?: string;
}

/** Réglages de rendu fins, appliqués par-dessus la palette. */
interface TabsLiquidShine {
  /** Force de l'iridescence en bordure (0 = aucune). Défaut de palette. */
  iridescence?: number;
  /** Gain des reflets spéculaires. Défaut de palette. */
  gloss?: number;
  /** Intensité de l'ombre portée. Défaut 1. */
  shadow?: number;
}

/** Constantes du ressort double corps et des effets d'eau. */
interface TabsLiquidPhysics {
  /** Raideur du corps de tête (px/s²). Défaut 210. */
  stiffness?: number;
  /** Amortissement du corps de tête. Défaut 25. */
  damping?: number;
  /** Raideur de la queue (elle traîne derrière la tête). Défaut 72. */
  tailStiffness?: number;
  /** Amortissement de la queue. Défaut 13. */
  tailDamping?: number;
  /** Retard de départ de la queue (ms). Défaut 70. */
  lag?: number;
  /** Micro-gouttelettes émises sur un grand saut (0 à 4). Défaut 3. */
  droplets?: number;
  /** Multiplicateur d'amplitude des ondulations. Défaut 1. */
  rippleStrength?: number;
  /** Multiplicateur de l'attraction du ménisque sous le curseur. Défaut 1. */
  cursorStrength?: number;
  /** Multiplicateur de l'écrasement élastique (0 = goutte rigide). Défaut 1. */
  squash?: number;
}

/** Interrupteurs d'effets (tous actifs par défaut). */
interface TabsLiquidEffects {
  /** Houle ambiante qui bouge en continu dans la pilule. */
  ambient?: boolean;
  /** Ménisque qui suit le curseur de la souris. */
  cursor?: boolean;
  /** Ondulations (tap, fin de déplacement, scènes icône). */
  ripples?: boolean;
  /** Scènes icône jouées à l'activation d'un onglet. */
  iconScenes?: boolean;
}

interface TabsSoundOptions {
  /** Volume du « plip » (0..1). Défaut 0.16. */
  volume?: number;
  /** Multiplicateur de hauteur. Défaut 1. */
  pitch?: number;
}

interface TabsPaletteDef {
  tint: RGB;
  tintDark: RGB;
  rim: RGB;
  rimDark: RGB;
  shadow: RGB;
  iridescence: number;
  gloss: number;
  accent: string;
}

/**
 * Palettes de l'eau. `aqua` reproduit à l'identique le rendu d'origine ;
 * les autres sont des identités prêtes à l'emploi (surchargeables via `colors`).
 */
const tabsPalettes: Record<TabsPaletteName, TabsPaletteDef> = {
  aqua: {
    tint: [0.8, 0.95, 1],
    tintDark: [0.55, 0.82, 1],
    rim: [0, 0.42, 0.78],
    rimDark: [0.1, 0.55, 0.95],
    shadow: [0, 0.14, 0.36],
    iridescence: 0.35,
    gloss: 1,
    accent: 'var(--primary)',
  },
  lagoon: {
    tint: [0.78, 1, 0.93],
    tintDark: [0.45, 0.9, 0.78],
    rim: [0, 0.55, 0.5],
    rimDark: [0.1, 0.75, 0.65],
    shadow: [0, 0.25, 0.22],
    iridescence: 0.3,
    gloss: 1,
    accent: '#14b8a6',
  },
  glacier: {
    tint: [0.92, 0.97, 1],
    tintDark: [0.75, 0.9, 1],
    rim: [0.35, 0.6, 0.85],
    rimDark: [0.5, 0.75, 1],
    shadow: [0.05, 0.15, 0.35],
    iridescence: 0.15,
    gloss: 1.35,
    accent: '#7dd3fc',
  },
  ember: {
    tint: [1, 0.9, 0.75],
    tintDark: [1, 0.7, 0.4],
    rim: [0.85, 0.35, 0],
    rimDark: [1, 0.5, 0.1],
    shadow: [0.35, 0.1, 0],
    iridescence: 0.2,
    gloss: 1,
    accent: '#f97316',
  },
  orchid: {
    tint: [0.93, 0.85, 1],
    tintDark: [0.75, 0.6, 1],
    rim: [0.45, 0.2, 0.8],
    rimDark: [0.6, 0.4, 0.95],
    shadow: [0.2, 0.05, 0.4],
    iridescence: 0.5,
    gloss: 1,
    accent: '#a855f7',
  },
  mercury: {
    tint: [0.9, 0.92, 0.95],
    tintDark: [0.7, 0.72, 0.78],
    rim: [0.3, 0.32, 0.38],
    rimDark: [0.5, 0.52, 0.58],
    shadow: [0.08, 0.09, 0.12],
    iridescence: 0.05,
    gloss: 1.5,
    accent: '#94a3b8',
  },
  aurora: {
    tint: [0.85, 0.95, 0.95],
    tintDark: [0.6, 0.85, 0.9],
    rim: [0.1, 0.5, 0.6],
    rimDark: [0.2, 0.7, 0.8],
    shadow: [0.05, 0.15, 0.3],
    iridescence: 0.9,
    gloss: 1.2,
    accent: '#34d399',
  },
};

/**
 * « Sensations » de la goutte. `liquid` = physique d'origine (ζ ≈ 0,86 sur la tête) ;
 * `viscous` sirupeux, `snappy` nerveux, `jelly` gélatineux (sous-amorti, rebonds).
 */
const tabsFeels: Record<TabsFeelName, Required<TabsLiquidPhysics>> = {
  liquid: {
    stiffness: 210,
    damping: 25,
    tailStiffness: 72,
    tailDamping: 13,
    lag: 70,
    droplets: 3,
    rippleStrength: 1,
    cursorStrength: 1,
    squash: 1,
  },
  viscous: {
    stiffness: 120,
    damping: 26,
    tailStiffness: 48,
    tailDamping: 15,
    lag: 110,
    droplets: 2,
    rippleStrength: 0.8,
    cursorStrength: 0.7,
    squash: 0.7,
  },
  snappy: {
    stiffness: 380,
    damping: 30,
    tailStiffness: 140,
    tailDamping: 19,
    lag: 40,
    droplets: 2,
    rippleStrength: 1,
    cursorStrength: 1,
    squash: 1.2,
  },
  jelly: {
    stiffness: 150,
    damping: 11,
    tailStiffness: 55,
    tailDamping: 7,
    lag: 120,
    droplets: 4,
    rippleStrength: 1.3,
    cursorStrength: 1.2,
    squash: 1.6,
  },
};

const DEFAULT_EFFECTS: Required<TabsLiquidEffects> = { ambient: true, cursor: true, ripples: true, iconScenes: true };

/** Positions (0..1, entre queue et tête) des gouttelettes selon leur nombre. */
const DROPLET_T: Record<number, number[]> = {
  1: [0.5],
  2: [0.34, 0.68],
  3: [0.3, 0.5, 0.72],
  4: [0.25, 0.42, 0.6, 0.77],
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function toRGB(input: TabsColorInput | undefined, fallback: RGB): RGB {
  if (input === undefined) return fallback;
  if (Array.isArray(input)) return [clamp(input[0], 0, 1), clamp(input[1], 0, 1), clamp(input[2], 0, 1)];
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return fallback;
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const n = parseInt(hex, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Configuration résolue, lue par la boucle d'animation via une ref. */
interface ResolvedConfig {
  vertical: boolean;
  pal: {
    tint: RGB;
    tintDark: RGB;
    rim: RGB;
    rimDark: RGB;
    shadow: RGB;
    iridescence: number;
    gloss: number;
    shadowAmt: number;
  };
  physics: Required<TabsLiquidPhysics>;
  effects: Required<TabsLiquidEffects>;
  speed: number;
  maxDpr: number;
  sound: { on: boolean; volume: number; pitch: number };
  defaultFx: TabsFx | 'auto';
}

/* =============================================================================
 *  Feuilles de style (injectées une seule fois dans <head>)
 * ========================================================================== */

const STYLE_ID = 'egen-tabs-styles';

/* ---------- styles ---------- */
const LIQUID_TABS_CSS = `
.egen-liquid-tabs{--egen-lq-radius:var(--radius-full,calc(var(--spacing,0.25rem)*400));--n-fg:var(--foreground);--n-fg-soft:color-mix(in srgb,var(--foreground) 60%,transparent);
  position:relative;display:inline-flex;align-items:center;gap:var(--egen-lq-gap,calc(var(--spacing,0.25rem)*0.5));width:fit-content;max-width:100%;padding:var(--egen-lq-inset,calc(var(--spacing,0.25rem)*1));border-radius:var(--egen-lq-radius);isolation:isolate;
  font-family:inherit;-webkit-font-smoothing:antialiased;user-select:none;-webkit-tap-highlight-color:transparent}
.egen-liquid-tabs[data-compact="true"]{gap:var(--egen-lq-gap-compact,0)}
.egen-liquid-tabs[data-orientation="vertical"]{flex-direction:column;align-items:stretch}
.egen-liquid-water{position:absolute;left:-${PAD}px;top:-${PAD}px;z-index:-1;pointer-events:none}
.egen-liquid-tabs[data-gl="off"] .egen-liquid-water{display:none}
.egen-liquid-drop{display:none;position:absolute;top:var(--egen-lq-inset,calc(var(--spacing,0.25rem)*1));bottom:var(--egen-lq-inset,calc(var(--spacing,0.25rem)*1));left:0;border-radius:var(--egen-lq-radius);z-index:-1;pointer-events:none;will-change:transform,width;
  background:radial-gradient(120% 140% at 30% 0%,color-mix(in srgb,var(--background) 75%,transparent),transparent 55%),color-mix(in srgb,var(--background) 38%,transparent);
  box-shadow:inset 0 0.0625em 0.0625em color-mix(in srgb,var(--background) 95%,transparent),inset 0 -0.125em 0.375em color-mix(in srgb,var(--egen-lq-accent,var(--primary)) 22%,transparent),inset 0 0 0 0.0625em color-mix(in srgb,var(--background) 55%,transparent),0 0.375em 1em -0.375em color-mix(in srgb,var(--egen-lq-accent,var(--primary)) 45%,transparent)}
.egen-liquid-tabs[data-gl="off"] .egen-liquid-drop{display:block}
.egen-liquid-tabs [data-slot="tabs-trigger"]{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;flex:none;gap:var(--component-button-gap,calc(var(--spacing,0.25rem)*2));height:var(--component-button-height-md,var(--sizing-control-md,calc(var(--spacing,0.25rem)*9)));padding:0 var(--component-button-padding-x,calc(var(--spacing,0.25rem)*4));border:0;border-radius:var(--egen-lq-radius);background:none;color:var(--n-fg-soft);font-size:var(--typography-scale-button-size);font-weight:var(--component-button-font-weight);letter-spacing:var(--typography-tracking-tight,-0.025em);cursor:pointer;transition:color var(--motion-duration-normal) var(--motion-easing-out)}
.egen-liquid-tabs [data-slot="tabs-trigger"]:hover,.egen-liquid-tabs [data-slot="tabs-trigger"][data-state="active"]{color:var(--n-fg)}
.egen-liquid-tabs[data-variant="default"][data-slot="tabs-list"] [data-slot="tabs-trigger"][data-state="active"]{background:transparent;border-color:transparent;box-shadow:none;outline:none}
.egen-liquid-tabs [data-slot="tabs-trigger"]:disabled{cursor:default}
.egen-liquid-tabs [data-slot="tabs-trigger"] svg{transition:transform .45s cubic-bezier(.3,1.6,.5,1)}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-state="active"] svg{transform:translateY(-1px) scale(1.08)}
.egen-lq-fx{position:absolute;left:50%;bottom:18%;width:0;height:0;pointer-events:none}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="pop"] svg{animation:egenLqPop calc(.5s*var(--egen-lq-fxs,1)) cubic-bezier(.3,1.6,.5,1) both}
@keyframes egenLqPop{0%{transform:scale(.72)}60%{transform:scale(1.2)}100%{transform:translateY(-1px) scale(1.08)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="plane"] svg{animation:egenLqPlane calc(1.15s*var(--egen-lq-fxs,1)) cubic-bezier(.55,0,.3,1) both}
@keyframes egenLqPlane{0%{transform:none}12%{transform:translate(-3px,2px) rotate(7deg)}42%{transform:translate(64px,-26px) rotate(-24deg) scale(.9);opacity:0}43%{transform:translate(-60px,16px) rotate(-12deg) scale(.9);opacity:0}58%{opacity:1}80%{transform:translate(3px,-1px) rotate(2deg)}100%{transform:translateY(-1px) scale(1.08)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="plane"] .egen-lq-fx::after{content:"";position:absolute;left:55%;top:48%;height:2px;width:46px;border-radius:var(--egen-lq-radius);transform-origin:0 50%;
  background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--background) 95%,transparent));animation:egenLqTrail calc(1.15s*var(--egen-lq-fxs,1)) ease-out both;pointer-events:none}
@keyframes egenLqTrail{0%,8%{opacity:0;transform:rotate(-22deg) scaleX(0)}30%{opacity:.9;transform:rotate(-22deg) scaleX(1)}55%,100%{opacity:0;transform:rotate(-22deg) translateX(30px) scaleX(.2)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="drop"] svg{animation:egenLqDrop calc(.95s*var(--egen-lq-fxs,1)) cubic-bezier(.4,0,.3,1) both;transform-origin:50% 100%}
@keyframes egenLqDrop{0%{transform:translateY(-1px)}26%{transform:translateY(-13px) scale(.88,1.12)}46%{transform:translateY(3px) scale(1.3,.68)}62%{transform:translateY(-3px) scale(.92,1.08)}80%{transform:translateY(0) scale(1.04,.97)}100%{transform:translateY(-1px) scale(1.08)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="drop"] .egen-lq-fx::before,.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="drop"] .egen-lq-fx::after{content:"";position:absolute;bottom:0;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:currentColor;opacity:0;pointer-events:none}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="drop"] .egen-lq-fx::before{animation:egenLqSplashL calc(.95s*var(--egen-lq-fxs,1)) ease-out both}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="drop"] .egen-lq-fx::after{animation:egenLqSplashR calc(.95s*var(--egen-lq-fxs,1)) ease-out both}
@keyframes egenLqSplashL{0%,44%{opacity:0;transform:none}50%{opacity:.9;transform:translate(-5px,-6px)}75%,100%{opacity:0;transform:translate(-11px,1px) scale(.4)}}
@keyframes egenLqSplashR{0%,44%{opacity:0;transform:none}50%{opacity:.9;transform:translate(5px,-7px)}75%,100%{opacity:0;transform:translate(12px,1px) scale(.4)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="spin"] svg{animation:egenLqSpin calc(1s*var(--egen-lq-fxs,1)) cubic-bezier(.2,.75,.25,1) both}
@keyframes egenLqSpin{0%{transform:perspective(80px) rotateY(0)}100%{transform:perspective(80px) rotateY(360deg) translateY(-1px) scale(1.08)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="glow"] svg{animation:egenLqHop calc(.8s*var(--egen-lq-fxs,1)) cubic-bezier(.3,1.4,.5,1) both;transform-origin:50% 100%}
@keyframes egenLqHop{0%{transform:none}30%{transform:translateY(-5px) scale(1.04,.96)}55%{transform:translateY(0) scale(1.12,.88)}75%{transform:translateY(-2px) scale(.98,1.04)}100%{transform:translateY(-1px) scale(1.08)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="glow"] .egen-lq-door{animation:egenLqDoor calc(1.3s*var(--egen-lq-fxs,1)) ease both}
@keyframes egenLqDoor{0%{fill:transparent}30%{fill:#FFF3A8}100%{fill:rgba(126,232,255,.6)}}
.egen-liquid-tabs [data-slot="tabs-trigger"][data-fx="wave"] svg{animation:egenLqWave calc(.9s*var(--egen-lq-fxs,1)) ease-in-out both;transform-origin:50% 92%}
@keyframes egenLqWave{0%{transform:none}20%{transform:rotate(-15deg)}40%{transform:rotate(12deg)}60%{transform:rotate(-8deg)}80%{transform:rotate(4deg)}100%{transform:translateY(-1px) scale(1.08)}}
.egen-liquid-tabs[data-size="sm"] [data-slot="tabs-trigger"]{height:var(--component-button-height-sm,var(--sizing-control-sm,calc(var(--spacing,0.25rem)*8)));padding:0 calc(var(--component-button-padding-x,calc(var(--spacing,0.25rem)*4))*.75)}
.egen-liquid-tabs[data-size="lg"] [data-slot="tabs-trigger"]{height:var(--component-button-height-lg,var(--sizing-control-lg,calc(var(--spacing,0.25rem)*10)));padding:0 calc(var(--component-button-padding-x,calc(var(--spacing,0.25rem)*4))*1.5)}
.egen-liquid-tabs[data-align="start"] [data-slot="tabs-trigger"]{justify-content:flex-start}
.egen-liquid-tabs[data-align="end"] [data-slot="tabs-trigger"]{justify-content:flex-end}
.egen-liquid-tabs[data-fill="true"]{width:100%}
.egen-liquid-tabs[data-fill="true"][data-orientation="vertical"]{width:fit-content;height:100%}
.egen-liquid-tabs[data-fill="true"] [data-slot="tabs-trigger"]{flex:1 1 0}
.egen-liquid-tabs[data-orientation="vertical"] .egen-liquid-drop{top:0;bottom:auto;left:var(--egen-lq-inset,calc(var(--spacing,0.25rem)*1));right:var(--egen-lq-inset,calc(var(--spacing,0.25rem)*1))}
.egen-liquid-tabs[data-compact="true"] [data-slot="tabs-trigger"]{gap:0;font-size:0;padding:0 calc(var(--spacing,0.25rem)*2)}
@media (prefers-reduced-motion:reduce){.egen-liquid-tabs:not([data-motion="full"]) [data-slot="tabs-trigger"] svg,.egen-liquid-tabs:not([data-motion="full"]) .egen-lq-fx::before,.egen-liquid-tabs:not([data-motion="full"]) .egen-lq-fx::after,.egen-liquid-tabs:not([data-motion="full"]) .egen-lq-door{animation:none!important;transition:none}}
.egen-liquid-tabs[data-motion="reduce"] [data-slot="tabs-trigger"] svg,.egen-liquid-tabs[data-motion="reduce"] .egen-lq-fx::before,.egen-liquid-tabs[data-motion="reduce"] .egen-lq-fx::after,.egen-liquid-tabs[data-motion="reduce"] .egen-lq-door{animation:none!important;transition:none}
`;

/** Animations d'entrée du contenu (TabsContent `animation`). */
const TABS_CONTENT_CSS = `
[data-slot="tabs-list"][data-sticky="true"]{position:sticky;top:var(--egen-lq-sticky-top,0px);z-index:var(--egen-lq-sticky-z,10);align-self:flex-start}
/* Le backdrop ne se peint que lorsque la liste est réellement collée
   (data-stuck) : au repos la liste reste transparente. */
[data-slot="tabs-list"][data-backdrop="blur"][data-stuck="true"]{background:color-mix(in srgb,var(--background) 72%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
[data-slot="tabs-list"][data-backdrop="solid"][data-stuck="true"]{background:var(--background)}
[data-slot="tabs-content"][data-animation]{animation-duration:var(--egen-tc-dur,320ms);animation-timing-function:var(--egen-tc-ease,cubic-bezier(.22,1,.36,1));animation-fill-mode:both}
[data-slot="tabs-content"][data-animation="fade"]{animation-name:egenTcFade}
[data-slot="tabs-content"][data-animation="rise"]{animation-name:egenTcRise}
[data-slot="tabs-content"][data-animation="blur"]{animation-name:egenTcBlur}
[data-slot="tabs-content"][data-animation="scale"]{animation-name:egenTcScale}
[data-slot="tabs-content"][data-animation="slide"][data-orientation="horizontal"]{animation-name:egenTcSlideX}
[data-slot="tabs-content"][data-animation="slide"][data-orientation="vertical"]{animation-name:egenTcSlideY}
@keyframes egenTcFade{from{opacity:0}to{opacity:1}}
@keyframes egenTcRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes egenTcBlur{from{opacity:0;filter:blur(6px)}to{opacity:1;filter:blur(0)}}
@keyframes egenTcScale{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
@keyframes egenTcSlideX{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
@keyframes egenTcSlideY{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){[data-slot="tabs-content"][data-animation]{animation:none!important}}
`;

function ensureTabsStyles() {
  if (typeof document === 'undefined') return;
  const css = LIQUID_TABS_CSS + TABS_CONTENT_CSS;
  let el = document.getElementById(STYLE_ID);
  if (!el) {
    el = document.createElement('style');
    el.id = STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== css) el.textContent = css;
}

ensureTabsStyles();

/* ---------- the water shader ---------- */
const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uDpr;uniform float uTime;uniform vec4 uPill;
uniform vec4 uBlob[6];uniform float uSy[6];uniform vec4 uRip[6];uniform vec3 uMouse;uniform float uDark;uniform float uAmb;
uniform float uVert;uniform float uThick;uniform float uRadius;uniform vec3 uTintL;uniform vec3 uTintD;uniform vec3 uRimL;uniform vec3 uRimD;uniform vec3 uShadow;uniform float uIrid;uniform float uGloss;uniform float uShadowAmt;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sdCap(vec2 p,vec4 B,float sy){p-=B.xy;p.x=max(abs(p.x)-B.z,0.);if(uVert>.5){p.x/=sy;}else{p.y/=sy;}return(length(p)-B.w)*min(1.,sy);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){float d=1e4;for(int i=0;i<6;i++){if(uBlob[i].w>.5){d=smin(d,sdCap(p,uBlob[i],uSy[i]),13.);}}return d;}
float pillD(vec2 p){vec2 h=uPill.zw*.5;return sdRB(p-uPill.xy-h,h,uRadius);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){float w=0.;vec2 q=(uVert>.5)?p.yx:p;
 for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}
 vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1000.);
 w+=uAmb*(sin(q.x*.05+uTime*1.2)*.45+sin(q.x*.13-uTime*.85+q.y*.2)*.25);return w;}
float H(vec2 p){float dp=pillD(p);return lens(dp,uThick*.36)*2.4+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,7.,-dp);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
 vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
 float dp=pillD(p);float dd=dropD(p);
 float h0=H(p);vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
 vec3 V=vec3(0.,0.,1.);
 float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
 float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
 float fres=clamp((1.-n.z)*4.,0.,1.);
 vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+((uVert>.5)?p.y:p.x)*.0028+uTime*.035));
 float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
 float sh=smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.07*uDark)*uShadowAmt;
 vec3 c=uShadow*sh;float a=sh;
 float th=lens(dd,11.);
 float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
 vec3 tint=mix(uTintL,uTintD,uDark);
 float rim=dm*(1.-smoothstep(0.,8.,-dd));
 float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
 float body=.5+.5*clamp(-n.y*3.,-1.,1.);
 float da=dm*(.26+.14*body)*(1.-.35*uDark);vec3 dc=mix(tint,vec3(1.),body*.6);
 float la=rim*.22;vec3 lc=mix(uRimL,uRimD,uDark);dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
 la=clamp(cres*.7+smoothstep(.6,1.,cs)*.28*th*dm,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=clamp(dm*(spec*1.2+spec2*.5)*uGloss,0.,1.);dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
 la=dm*smoothstep(-2.,0.,dd)*.4;dc=mix(vec3(1.),irid,uIrid)*la+dc*(1.-la);da=la+da*(1.-la);
 c=dc+c*(1.-da);a=da+a*(1.-da);
 gl_FragColor=vec4(c,a);
}`;

/* Repère de la physique : `x` = coordonnée sur l'axe de déplacement (X en horizontal, Y en vertical),
   `cy` = coordonnée transverse. La conversion vers l'écran se fait uniquement à l'affichage. */
type Body = { x: number; v: number };
type Sat = { x: number; y: number; vx: number; vy: number; r: number; k: number };
type Rip = { x: number; y: number; age: number; amp: number };

function makeState() {
  return {
    a: { x: 0, v: 0 } as Body,
    b: { x: 0, v: 0 } as Body,
    sy: { s: 1, v: 0 },
    lead: 0 as 0 | 1,
    lagFrom: 0,
    sats: [] as Sat[],
    rips: [] as Rip[],
    t: { x: 0, cy: 0, q: 0, r: 0 },
    q: 0,
    mouse: { x: 0, y: 0, s: 0, on: false },
    moving: false,
    split: false,
    ready: false,
    vertical: false,
    inset: 0,
    w: 0,
    h: 0,
    visible: true,
    reduce: false,
    calm: false,
    raf: 0,
    last: 0,
    time: 0,
    glc: null as null | { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> },
  };
}

function initGL(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    premultipliedAlpha: true,
    alpha: true,
    antialias: false,
  }) as WebGLRenderingContext | null;
  if (!gl) return null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(p, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u: Record<string, WebGLUniformLocation | null> = {};
  for (const n of [
    'uRes',
    'uDpr',
    'uTime',
    'uPill',
    'uBlob',
    'uSy',
    'uRip',
    'uMouse',
    'uDark',
    'uAmb',
    'uVert',
    'uThick',
    'uRadius',
    'uTintL',
    'uTintD',
    'uRimL',
    'uRimD',
    'uShadow',
    'uIrid',
    'uGloss',
    'uShadowAmt',
  ])
    u[n] = gl.getUniformLocation(p, n);
  return { gl, u };
}

/* ---------- composant ---------- */

type TabsOrientation = 'horizontal' | 'vertical';

/** Orientation du Tabs parent, lue par la liste (le CSS n'en dépend plus par héritage). */
const TabsOrientationContext = React.createContext<TabsOrientation>('horizontal');

type TabsProps = React.ComponentProps<typeof TabsPrimitive.Root> & {
  /** Place la liste avant (`start`, défaut) ou après (`end`) le contenu — au-dessus/dessous en horizontal, à gauche/droite en vertical. */
  listPosition?: 'start' | 'end';
};

function Tabs({ className, orientation = 'horizontal', listPosition = 'start', ...props }: TabsProps) {
  return (
    <TabsOrientationContext.Provider value={orientation}>
      <TabsPrimitive.Root
        data-slot="tabs"
        data-orientation={orientation}
        data-list-position={listPosition}
        orientation={orientation}
        className={cn(
          'group/tabs flex gap-2 data-[orientation=horizontal]:flex-col data-[list-position=end]:data-[orientation=horizontal]:flex-col-reverse data-[list-position=end]:data-[orientation=vertical]:flex-row-reverse',
          className,
        )}
        {...props}
      />
    </TabsOrientationContext.Provider>
  );
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex w-fit items-center justify-center group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
  {
    variants: {
      variant: {
        default: 'egen-liquid-tabs',
        line: 'gap-1 rounded-lg bg-muted p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 data-[variant=line]:rounded-none',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

type TabsListProps = React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants> & {
    /** "light"/"dark" pour le shader — défaut : suit la classe .dark du thème */
    tone?: 'light' | 'dark';
    /** « plip » WebAudio synthétisé au changement d'onglet ; objet = volume/hauteur réglables */
    sound?: boolean | TabsSoundOptions;
    /** icônes seules (labels masqués) */
    compact?: boolean;
    /** hauteur et padding des triggers (tokens button sm/md/lg). Défaut `md`. */
    size?: TabsListSize;
    /** identité de l'eau (teintes, iridescence, reflets). Défaut `aqua` = rendu d'origine. */
    palette?: TabsPaletteName;
    /** surcharge fine des couleurs de la palette */
    colors?: TabsLiquidColors;
    /** surcharge fine de l'iridescence, des reflets et de l'ombre */
    shine?: TabsLiquidShine;
    /** sensation de la goutte (preset physique). Défaut `liquid` = physique d'origine. */
    feel?: TabsFeelName;
    /** surcharge fine de la physique, appliquée par-dessus `feel` */
    physics?: TabsLiquidPhysics;
    /** active/désactive chaque effet d'eau */
    effects?: TabsLiquidEffects;
    /** facteur de vitesse global (physique + houle + scènes icône), 0.25 à 2. Défaut 1. */
    speed?: number;
    /** scène icône par défaut des triggers sans `fx` : `auto` = pop si le trigger contient un svg */
    defaultFx?: TabsFx | 'auto';
    /** `css` force la goutte CSS de secours (sans WebGL). Défaut `auto`. */
    renderer?: 'auto' | 'css';
    /** densité de pixels maximale du canvas WebGL. Défaut 2. */
    maxDpr?: number;
    /** `auto` suit prefers-reduced-motion ; `always` coupe les animations ; `never` les force. */
    reducedMotion?: 'auto' | 'always' | 'never';
    /** la liste occupe tout l'axe disponible et les triggers se partagent l'espace */
    fill?: boolean;
    /** alignement du contenu des triggers (utile en vertical et avec `fill`). Défaut `center`. */
    triggerAlign?: 'start' | 'center' | 'end';
    /** espace entre triggers (nombre = px, ou longueur CSS) */
    gap?: number | string;
    /** marge intérieure de la pilule (nombre = px, ou longueur CSS) */
    inset?: number | string;
    /**
     * Liste collée (position: sticky) : elle ne défile pas tant que le contenu de l'onglet courant
     * n'est pas terminé, quelle que soit l'orientation ou la variante. Défaut `true`.
     * Nécessite qu'aucun ancêtre entre le Tabs et le conteneur de scroll n'ait `overflow` hidden/auto.
     */
    sticky?: boolean;
    /** distance au bord haut du conteneur de scroll quand la liste est collée (nombre = px, ou longueur CSS). Défaut 0. */
    stickyOffset?: number | string;
    /** fond de la liste collée : `none` (défaut, design inchangé), `blur` (verre dépoli) ou `solid` (couleur de fond du thème) */
    backdrop?: 'none' | 'blur' | 'solid';
  };

const cssLength = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

/** Attributs + variables CSS du comportement sticky, partagés par les deux variantes. */
function stickyProps(sticky: boolean, offset: number | string | undefined, backdrop: 'none' | 'blur' | 'solid') {
  const vars: Record<string, string> = {};
  if (offset !== undefined) vars['--egen-lq-sticky-top'] = cssLength(offset);
  return {
    attrs: {
      'data-sticky': sticky ? 'true' : undefined,
      'data-backdrop': backdrop === 'none' ? undefined : backdrop,
    },
    vars,
  };
}

/**
 * `true` quand la liste sticky est réellement collée : son bord haut atteint
 * `stickyOffset` sans que le bas de son parent soit déjà dépassé. Pilote
 * `data-stuck`, qui conditionne le rendu du `backdrop`.
 */
function useTabsListStuck(
  ref: { current: HTMLElement | null } | null,
  sticky: boolean,
  stickyOffset: number | string | undefined,
): boolean {
  const [stuck, setStuck] = React.useState(false);
  React.useEffect(() => {
    if (!sticky || !ref) {
      setStuck(false);
      return;
    }
    const update = () => {
      const el = ref.current;
      if (!el) {
        setStuck(false);
        return;
      }
      const top = typeof stickyOffset === 'number' ? stickyOffset : parseFloat(String(stickyOffset ?? '')) || 0;
      const rect = el.getBoundingClientRect();
      const parentBottom = el.parentElement?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY;
      setStuck(rect.top <= top + 1 && parentBottom > rect.bottom + 1);
    };
    update();
    // `capture` sur window attrape aussi le scroll des conteneurs imbriqués.
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    const ro = new ResizeObserver(update);
    if (ref.current) ro.observe(ref.current);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
      ro.disconnect();
    };
  }, [ref, sticky, stickyOffset]);
  return stuck;
}

function TabsList({
  className,
  variant = 'default',
  sticky = true,
  stickyOffset,
  backdrop = 'none',
  style,
  ...props
}: TabsListProps) {
  const lineRef = React.useRef<HTMLDivElement | null>(null);
  const lineStuck = useTabsListStuck(variant === 'line' ? lineRef : null, sticky, stickyOffset);
  if (variant === 'line') {
    // Variante `line` : liste shadcn d'origine, sans eau — les props liquides sont ignorées.
    const {
      tone: _tone,
      sound: _sound,
      compact: _compact,
      size: _size,
      palette: _palette,
      colors: _colors,
      shine: _shine,
      feel: _feel,
      physics: _physics,
      effects: _effects,
      speed: _speed,
      defaultFx: _defaultFx,
      renderer: _renderer,
      maxDpr: _maxDpr,
      reducedMotion: _reducedMotion,
      fill: _fill,
      triggerAlign: _triggerAlign,
      gap: _gap,
      inset: _inset,
      ...rest
    } = props;
    const sp = stickyProps(sticky, stickyOffset, backdrop);
    return (
      <TabsPrimitive.List
        ref={lineRef}
        data-slot="tabs-list"
        data-variant={variant}
        data-stuck={lineStuck ? 'true' : undefined}
        {...sp.attrs}
        className={cn(tabsListVariants({ variant }), className)}
        style={{ ...sp.vars, ...style } as React.CSSProperties}
        {...rest}
      />
    );
  }
  return (
    <LiquidTabsList
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
      sticky={sticky}
      stickyOffset={stickyOffset}
      backdrop={backdrop}
      style={style}
    />
  );
}

function LiquidTabsList({
  className,
  children,
  style,
  tone,
  sound = false,
  compact,
  size = 'md',
  palette = 'aqua',
  colors,
  shine,
  feel = 'liquid',
  physics,
  effects,
  speed = 1,
  defaultFx = 'auto',
  renderer = 'auto',
  maxDpr = 2,
  reducedMotion = 'auto',
  fill = false,
  triggerAlign,
  gap,
  inset,
  sticky = true,
  stickyOffset,
  backdrop = 'none',
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  ...props
}: Omit<TabsListProps, 'variant'>) {
  const orientation = React.useContext(TabsOrientationContext);
  const vertical = orientation === 'vertical';
  const listRef = React.useRef<HTMLDivElement>(null);
  const stuck = useTabsListStuck(listRef, sticky, stickyOffset);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const dropRef = React.useRef<HTMLSpanElement>(null);
  const audio = React.useRef<AudioContext | null>(null);
  const st = React.useRef(makeState());
  const fxMemory = React.useRef(new WeakMap<HTMLElement, TabsFx>());
  const [gl, setGl] = React.useState<'on' | 'off'>('on');
  const [autoDark, setAutoDark] = React.useState(false);
  const toneResolved = tone ?? (autoDark ? 'dark' : 'light');
  const dark = toneResolved === 'dark' ? 1 : 0;
  const darkRef = React.useRef(dark);
  darkRef.current = dark;

  /* ---- configuration résolue (relue à chaque frame via la ref) ---- */
  const pd = tabsPalettes[palette] ?? tabsPalettes.aqua;
  const soundOpts = typeof sound === 'object' ? sound : {};
  const cfg: ResolvedConfig = {
    vertical,
    pal: {
      tint: toRGB(colors?.tint, pd.tint),
      tintDark: toRGB(colors?.tintDark, pd.tintDark),
      rim: toRGB(colors?.rim, pd.rim),
      rimDark: toRGB(colors?.rimDark, pd.rimDark),
      shadow: toRGB(colors?.shadow, pd.shadow),
      iridescence: shine?.iridescence ?? pd.iridescence,
      gloss: shine?.gloss ?? pd.gloss,
      shadowAmt: shine?.shadow ?? 1,
    },
    physics: { ...(tabsFeels[feel] ?? tabsFeels.liquid), ...physics },
    effects: { ...DEFAULT_EFFECTS, ...effects },
    speed: clamp(speed, 0.25, 2),
    maxDpr: Math.max(1, maxDpr),
    sound: {
      on: sound !== false,
      volume: clamp(soundOpts.volume ?? 0.16, 0.0001, 1),
      pitch: soundOpts.pitch ?? 1,
    },
    defaultFx,
  };
  const cfgRef = React.useRef(cfg);
  cfgRef.current = cfg;
  const accent = colors?.accent ?? pd.accent;

  /* ---- accès aux triggers Radix (DOM, data-state fait foi) ---- */
  const triggers = React.useCallback((): HTMLElement[] => {
    const list = listRef.current;
    if (!list) return [];
    return Array.from(list.querySelectorAll<HTMLElement>('[data-slot="tabs-trigger"]'));
  }, []);
  const activeIndex = React.useCallback(() => {
    const els = triggers();
    return els.findIndex((el) => el.getAttribute('data-state') === 'active');
  }, [triggers]);

  /* ---- drawing ---- */
  const draw = React.useCallback(() => {
    const s = st.current;
    const T = s.t;
    const C = cfgRef.current;
    const v = C.vertical;
    const sep = Math.abs(s.a.x - s.b.x);
    const qm = v ? 0 : s.q; // demi-longueur de la capsule le long du déplacement
    const thin = Math.min(sep / (2 * (qm + T.r) || 1), 1);
    const r = T.r * (1 - 0.3 * thin);
    if (s.glc) {
      const { gl: g, u } = s.glc;
      const dpr = Math.min(window.devicePixelRatio || 1, C.maxDpr);
      g.viewport(0, 0, g.drawingBufferWidth, g.drawingBufferHeight);
      g.uniform2f(u.uRes, s.w + PAD * 2, s.h + PAD * 2);
      g.uniform1f(u.uDpr, dpr);
      g.uniform1f(u.uTime, s.time);
      g.uniform4f(u.uPill, PAD, PAD, s.w, s.h);
      g.uniform1f(u.uVert, v ? 1 : 0);
      g.uniform1f(u.uThick, v ? s.w : s.h);
      // rayon de coin de la pilule : demi-hauteur en horizontal (inchangé) ; en vertical le même rayon de coin
      // que la version horizontale (rayon de la goutte + marge), pas la demi-largeur qui rognerait les coins
      g.uniform1f(u.uRadius, v ? Math.min(T.r + s.inset, s.w / 2) : s.h / 2);
      const blobs = new Float32Array(24);
      const sy = new Float32Array(6).fill(1);
      const head = s.lead === 0 ? s.a : s.b,
        tail = s.lead === 0 ? s.b : s.a;
      const hq = s.q * (1 - 0.25 * thin),
        hr = T.r * (1 - 0.12 * thin),
        tq = s.q * (1 - 0.8 * thin),
        tr = T.r * (1 - 0.5 * thin);
      blobs.set(v ? [T.cy, head.x, hq, hr, T.cy, tail.x, tq, tr] : [head.x, T.cy, hq, hr, tail.x, T.cy, tq, tr], 0);
      sy[0] = sy[1] = s.sy.s;
      s.sats.slice(0, 4).forEach((d, i) => blobs.set(v ? [d.y, d.x, 0, d.r] : [d.x, d.y, 0, d.r], 8 + i * 4));
      g.uniform4fv(u.uBlob, blobs);
      g.uniform1fv(u.uSy, sy);
      const rips = new Float32Array(24);
      s.rips.slice(-6).forEach((p, i) => rips.set([p.x, p.y, p.age, p.amp], i * 4));
      g.uniform4fv(u.uRip, rips);
      g.uniform3f(u.uMouse, s.mouse.x, s.mouse.y, s.mouse.s * C.physics.cursorStrength);
      g.uniform1f(u.uDark, darkRef.current);
      g.uniform1f(u.uAmb, s.calm ? 0 : 1);
      g.uniform3fv(u.uTintL, C.pal.tint);
      g.uniform3fv(u.uTintD, C.pal.tintDark);
      g.uniform3fv(u.uRimL, C.pal.rim);
      g.uniform3fv(u.uRimD, C.pal.rimDark);
      g.uniform3fv(u.uShadow, C.pal.shadow);
      g.uniform1f(u.uIrid, C.pal.iridescence);
      g.uniform1f(u.uGloss, C.pal.gloss);
      g.uniform1f(u.uShadowAmt, C.pal.shadowAmt);
      g.clearColor(0, 0, 0, 0);
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.TRIANGLES, 0, 3);
    } else if (dropRef.current) {
      const ext = qm + r;
      const start = Math.min(s.a.x, s.b.x) - ext - PAD;
      const size = sep + 2 * ext;
      const el = dropRef.current;
      if (v) {
        el.style.width = '';
        el.style.height = `${size}px`;
        el.style.transform = `translateY(${start}px) scaleX(${s.sy.s})`;
      } else {
        el.style.height = '';
        el.style.width = `${size}px`;
        el.style.transform = `translateX(${start}px) scaleY(${s.sy.s})`;
      }
    }
  }, []);

  /* ---- physics ---- */
  const step = React.useCallback((dt: number, now: number) => {
    const s = st.current;
    const T = s.t;
    const C = cfgRef.current;
    const P = C.physics;
    const v = C.vertical;
    const len = v ? s.h : s.w; // longueur de la pilule sur l'axe de déplacement
    s.time += dt;
    s.q += (T.q - s.q) * Math.min(1, dt * 12);
    const qs = v ? 0 : s.q; // demi-longueur animée le long du déplacement
    const qt = v ? 0 : T.q; // demi-longueur cible le long du déplacement
    const cross = v ? T.q + T.r : T.r; // demi-épaisseur transverse de la goutte
    const bodies = [s.a, s.b];
    let still = true;
    if (s.reduce) {
      s.a.x = s.b.x = T.x;
      s.a.v = s.b.v = 0;
      s.sy.s = 1;
      s.sats = [];
    } else {
      bodies.forEach((B, i) => {
        const lead = i === s.lead;
        const k = lead ? P.stiffness : P.tailStiffness;
        const c = lead ? P.damping : P.tailDamping;
        const f = !lead && now < s.lagFrom ? 0.08 : 1;
        B.v += (k * (T.x - B.x) - c * B.v) * dt * f;
        B.x += B.v * dt;
        const lo = PAD + 6 + qs + T.r - 3,
          hi = PAD + len - 6 - qs - T.r + 3;
        if (B.x < lo || B.x > hi) {
          s.sy.v -= Math.min(Math.abs(B.v), 900) * 0.0016 * P.squash;
          B.x = Math.max(lo, Math.min(hi, B.x));
          B.v *= -0.25;
        }
        if (Math.abs(T.x - B.x) > 0.3 || Math.abs(B.v) > 3) still = false;
      });
      const L = bodies[s.lead];
      const syT = 1 - 0.2 * Math.min(Math.abs(L.v) / 1500, 1) * P.squash;
      s.sy.v += (280 * (syT - s.sy.s) - 9 * s.sy.v) * dt;
      s.sy.s += s.sy.v * dt;
      if (Math.abs(s.sy.s - 1) > 0.002 || Math.abs(s.sy.v) > 0.02) still = false;
      // break the neck: spawn droplets between head and tail
      const sep = Math.abs(s.a.x - s.b.x);
      const r = T.r * (1 - 0.3 * Math.min(sep / (2 * (qt + T.r) || 1), 1));
      if (!s.split && s.moving && sep - 2 * qt - 2 * r > -6) {
        s.split = true;
        const count = clamp(Math.round(P.droplets), 0, 4);
        const lo = bodies[1 - s.lead],
          hi = bodies[s.lead];
        const spread = v ? Math.max(10, T.q * 1.2) : 10;
        (DROPLET_T[count] ?? []).forEach((t, j) => {
          s.sats.push({
            x: lo.x + (hi.x - lo.x) * t + (Math.random() - 0.5) * 6,
            y: T.cy + (Math.random() - 0.5) * spread,
            vx: (lo.v + hi.v) * 0.45,
            vy: (Math.random() - 0.5) * 60,
            r: 5 + Math.random() * 3 - j * 0.5,
            k: 70 + Math.random() * 90,
          });
        });
      }
      s.sats = s.sats.filter((d) => {
        d.vx += (d.k * (T.x - d.x) - 9 * d.vx) * dt;
        d.vy += (90 * (T.cy - d.y) - 7 * d.vy) * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.x = Math.max(PAD + 8 + d.r, Math.min(PAD + len - 8 - d.r, d.x));
        d.y = Math.max(T.cy - cross + d.r, Math.min(T.cy + cross - d.r, d.y));
        if (Math.abs(T.x - d.x) < qt + T.r * 0.5) d.r -= dt * 26;
        return d.r > 0.6;
      });
      if (s.sats.length) still = false;
    }
    if (s.moving && still) {
      s.moving = false;
      if ((s.split || !s.reduce) && C.effects.ripples)
        s.rips.push({
          x: v ? T.cy : T.x,
          y: v ? T.x : T.cy,
          age: 0,
          amp: (s.split ? 1.2 : 0.7) * P.rippleStrength,
        });
    }
    s.rips.forEach((p) => (p.age += dt));
    s.rips = s.rips.filter((p) => p.age < 2.4);
    const target = s.mouse.on ? 1 : 0;
    s.mouse.s += (target - s.mouse.s) * Math.min(1, dt * 7);
  }, []);

  const loop = React.useCallback(() => {
    const s = st.current;
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - s.last) / 1000, 1 / 30);
      s.last = now;
      const C = cfgRef.current;
      // sous-pas ≤ 20 ms : le ressort reste stable même à vitesse ×2 ou raideur élevée
      const total = dt * C.speed;
      const n = Math.max(1, Math.ceil(total / (1 / 50)));
      for (let i = 0; i < n; i++) step(total / n, now);
      s.calm = s.reduce || !C.effects.ambient;
      draw();
      const busy = s.moving || s.rips.length || s.sats.length || s.mouse.s > 0.01;
      // ambient water keeps moving while visible; reduced-motion only animates on change
      if (s.visible && (!s.calm || busy)) s.raf = requestAnimationFrame(tick);
      else s.raf = 0;
    };
    s.raf = requestAnimationFrame(tick);
  }, [draw, step]);

  /* ---- layout ---- */
  const measure = React.useCallback(() => {
    const nav = listRef.current;
    const el = nav?.querySelector<HTMLElement>('[data-slot="tabs-trigger"][data-state="active"]');
    if (!nav || !el) return;
    const s = st.current;
    const C = cfgRef.current;
    const v = C.vertical;
    s.vertical = v;
    s.w = nav.offsetWidth;
    s.h = nav.offsetHeight;
    const T = s.t;
    T.r = el.offsetHeight / 2;
    T.q = Math.max(0, el.offsetWidth / 2 - T.r);
    s.inset = v ? (triggers()[0]?.offsetTop ?? 0) : 0; // marge intérieure de la pilule (rayon de coin vertical)
    // axe de déplacement (X en horizontal, Y en vertical) et axe transverse
    T.cy = v ? PAD + el.offsetLeft + el.offsetWidth / 2 : PAD + el.offsetTop + el.offsetHeight / 2;
    const nx = v ? PAD + el.offsetTop + el.offsetHeight / 2 : PAD + el.offsetLeft + el.offsetWidth / 2;
    if (!s.ready) {
      s.a.x = s.b.x = nx;
      s.q = T.q;
      s.ready = true;
    } else if (Math.abs(nx - T.x) > 0.5) {
      s.lead = Math.abs(nx - s.a.x) <= Math.abs(nx - s.b.x) ? 0 : 1;
      s.lagFrom = performance.now() + C.physics.lag;
      s.moving = true;
      s.split = false;
    }
    T.x = nx;
    const cv = canvasRef.current;
    if (cv) {
      const dpr = Math.min(window.devicePixelRatio || 1, C.maxDpr);
      const W = s.w + PAD * 2,
        Hh = s.h + PAD * 2;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(Hh * dpr);
        cv.style.width = `${W}px`;
        cv.style.height = `${Hh}px`;
      }
    }
    loop();
  }, [loop, triggers]);

  /* ---- interaction ---- */
  const local = React.useCallback((clientX: number, clientY: number) => {
    const r = listRef.current!.getBoundingClientRect();
    return { x: clientX - r.left + PAD, y: clientY - r.top + PAD };
  }, []);
  const ripple = React.useCallback(
    (x: number, y: number, amp: number) => {
      const s = st.current;
      const C = cfgRef.current;
      if (s.reduce || !C.effects.ripples) return;
      s.rips.push({ x, y, age: 0, amp: amp * C.physics.rippleStrength });
      loop();
    },
    [loop],
  );
  const iconCenter = React.useCallback(
    (el: HTMLElement) => {
      const b = el.getBoundingClientRect();
      return local(b.left + b.width / 2, b.top + b.height / 2);
    },
    [local],
  );
  const plip = React.useCallback(() => {
    const { on, volume, pitch } = cfgRef.current.sound;
    if (!on) return;
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = (audio.current ||= new AC());
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime((420 + Math.random() * 80) * pitch, t);
      o.frequency.exponentialRampToValueAtTime(1500 * pitch, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.18);
    } catch {
      // AudioContext indisponible ou bloqué : le plip est silencieux.
    }
  }, []);

  /* scène icône + ondulations au changement d'onglet actif */
  const activate = React.useCallback(
    (i: number) => {
      const el = triggers()[i];
      if (!el) return;
      const C = cfgRef.current;
      // scène : prop `fx` du trigger, sinon data-fx posé à la main (mémorisé : l'attribut est
      // retiré après chaque lecture, la scène configurée doit survivre aux activations suivantes)
      let configured = (el.dataset.fxScene as TabsFx | undefined) ?? fxMemory.current.get(el);
      if (!configured && el.dataset.fx) configured = el.dataset.fx as TabsFx;
      if (configured) fxMemory.current.set(el, configured);
      const auto: TabsFx = el.querySelector('svg') ? 'pop' : 'none';
      const kind: TabsFx = !C.effects.iconScenes
        ? 'none'
        : (configured ?? (C.defaultFx === 'auto' ? auto : C.defaultFx));
      if (kind !== 'none') {
        el.removeAttribute('data-fx');
        void el.offsetWidth;
        el.setAttribute('data-fx', kind);
        window.setTimeout(() => el.removeAttribute('data-fx'), FX_MS / C.speed);
      }
      plip();
      const c = iconCenter(el);
      if (c && kind === 'drop') {
        // le ripple naît sur l'axe de déplacement, à la position transverse de la goutte
        const T = st.current.t;
        const x = C.vertical ? T.cy : c.x;
        const y = C.vertical ? c.y : T.cy;
        window.setTimeout(() => ripple(x, y, 1.4), DROP_RIPPLE_MS / C.speed);
      }
      if (c && kind === 'plane') ripple(c.x, c.y, 0.6);
    },
    [triggers, plip, iconCenter, ripple],
  );

  /* suit data-state des triggers : tout changement d'onglet actif
     (clic, clavier, value contrôlée) anime l'eau + la scène icône */
  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let last = activeIndex();
    measure();
    const mo = new MutationObserver(() => {
      const i = activeIndex();
      if (i < 0) return;
      if (i !== last) {
        last = i;
        activate(i);
        measure();
      }
    });
    mo.observe(list, { attributes: true, attributeFilter: ['data-state'], childList: true, subtree: true });
    return () => mo.disconnect();
  }, [activate, measure, activeIndex]);

  /* mouvement réduit : suit prefers-reduced-motion, ou forcé par la prop */
  React.useEffect(() => {
    const s = st.current;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const apply = () => {
      s.reduce = reducedMotion === 'always' ? true : reducedMotion === 'never' ? false : !!mq?.matches;
      loop();
    };
    apply();
    if (reducedMotion !== 'auto' || !mq?.addEventListener) return;
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [reducedMotion, loop]);

  /* rendu WebGL (ou goutte CSS), visibilité, perte de contexte */
  React.useEffect(() => {
    const s = st.current;
    const cv = canvasRef.current;
    s.glc = cv && renderer === 'auto' ? initGL(cv) : null;
    setGl(s.glc ? 'on' : 'off');
    const lost = (e: Event) => {
      e.preventDefault();
      s.glc = null;
      setGl('off');
    };
    cv?.addEventListener('webglcontextlost', lost);
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
      if (s.visible) loop();
    });
    if (listRef.current) io.observe(listRef.current);
    const vis = () => {
      s.visible = document.visibilityState === 'visible';
      if (s.visible) loop();
    };
    document.addEventListener('visibilitychange', vis);
    loop();
    return () => {
      cv?.removeEventListener('webglcontextlost', lost);
      io.disconnect();
      document.removeEventListener('visibilitychange', vis);
      cancelAnimationFrame(st.current.raf);
      st.current.raf = 0;
    };
  }, [loop, renderer]);

  React.useLayoutEffect(() => {
    measure();
  }, [measure, children]);
  const measureRef = React.useRef(measure);
  measureRef.current = measure;

  /* l'orientation change l'axe de déplacement : on repart d'une mesure à neuf */
  React.useLayoutEffect(() => {
    st.current.ready = false;
    st.current.sats = [];
    st.current.moving = false;
    measureRef.current();
  }, [vertical]);

  React.useEffect(() => {
    let lastKey = '';
    const ro = new ResizeObserver(() => {
      const key = `${listRef.current?.offsetWidth ?? 0}x${listRef.current?.offsetHeight ?? 0}`;
      if (key !== lastKey) {
        lastKey = key;
        st.current.ready = false;
        measureRef.current();
      }
    });
    if (listRef.current) ro.observe(listRef.current);
    return () => ro.disconnect();
  }, []);
  /* tout changement de réglage (tone, palette, physique, taille…) redessine */
  React.useEffect(() => {
    loop();
  }, [toneResolved, palette, colors, shine, feel, physics, effects, speed, maxDpr, loop]);

  /* tone : détection auto de la classe .dark (surchargeable via prop) */
  React.useEffect(() => {
    if (tone !== undefined) return;
    const check = () => setAutoDark(document.documentElement.classList.contains('dark'));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, [tone]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse' || !cfgRef.current.effects.cursor) return;
    const p = local(e.clientX, e.clientY);
    const s = st.current;
    s.mouse.x = p.x;
    s.mouse.y = p.y;
    s.mouse.on = true;
    loop();
  };
  const onLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    st.current.mouse.on = false;
    loop();
  };
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    const p = local(e.clientX, e.clientY);
    ripple(p.x, p.y, 0.8);
  };

  const cssVars: Record<string, string> = { '--egen-lq-accent': accent, '--egen-lq-fxs': String(1 / cfg.speed) };
  if (gap !== undefined) {
    cssVars['--egen-lq-gap'] = cssLength(gap);
    cssVars['--egen-lq-gap-compact'] = cssLength(gap);
  }
  if (inset !== undefined) cssVars['--egen-lq-inset'] = cssLength(inset);
  const sp = stickyProps(sticky, stickyOffset, backdrop);
  Object.assign(cssVars, sp.vars);

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant="default"
      data-orientation={orientation}
      data-tone={toneResolved}
      data-gl={gl}
      data-size={size}
      data-palette={palette}
      data-feel={feel}
      data-fill={fill ? 'true' : undefined}
      data-align={triggerAlign}
      {...sp.attrs}
      data-motion={reducedMotion === 'always' ? 'reduce' : reducedMotion === 'never' ? 'full' : undefined}
      data-stuck={stuck ? 'true' : undefined}
      data-compact={compact === undefined ? undefined : String(compact)}
      className={className}
      style={{ ...cssVars, ...style } as React.CSSProperties}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerDown={onDown}
      {...props}
    >
      <canvas className="egen-liquid-water" ref={canvasRef} aria-hidden="true" />
      <span className="egen-liquid-drop" ref={dropRef} aria-hidden="true" />
      {children}
    </TabsPrimitive.List>
  );
}

type TabsTriggerProps = React.ComponentProps<typeof TabsPrimitive.Trigger> & {
  /** scène icône jouée à l'activation de cet onglet (défaut : `defaultFx` de la liste) */
  fx?: TabsFx;
};

function TabsTrigger({ className, children, fx, ...props }: TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      data-fx-scene={fx}
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent',
        'data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground',
        'after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
        className,
      )}
      {...props}
    >
      {children}
      <span className="egen-lq-fx" aria-hidden="true" />
    </TabsPrimitive.Trigger>
  );
}

type TabsContentProps = React.ComponentProps<typeof TabsPrimitive.Content> & {
  /** animation d'entrée du panneau. `slide` suit l'axe de la liste. Défaut `none`. */
  animation?: TabsContentAnimation;
  /** durée de l'animation d'entrée (ms). Défaut 320. */
  duration?: number;
  /** courbe CSS de l'animation d'entrée. Défaut cubic-bezier(.22,1,.36,1). */
  easing?: string;
};

function TabsContent({ className, animation = 'none', duration, easing, style, ...props }: TabsContentProps) {
  const vars: Record<string, string> = {};
  if (duration !== undefined) vars['--egen-tc-dur'] = `${duration}ms`;
  if (easing) vars['--egen-tc-ease'] = easing;
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      data-animation={animation === 'none' ? undefined : animation}
      className={cn('flex-1 outline-none', className)}
      style={{ ...vars, ...style } as React.CSSProperties}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants, tabsPalettes, tabsFeels };
export type {
  TabsProps,
  TabsListProps,
  TabsTriggerProps,
  TabsContentProps,
  TabsFx,
  TabsPaletteName,
  TabsFeelName,
  TabsListSize,
  TabsContentAnimation,
  TabsLiquidColors,
  TabsLiquidShine,
  TabsLiquidPhysics,
  TabsLiquidEffects,
  TabsSoundOptions,
  TabsColorInput,
};
