// =============================================================================
//  Glass — feuille de style partagée de TOUS les composants « verre dépoli »
//  (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Source unique de l'effet glass : Button (button.tsx), champs
//  input/textarea/native-select/select/radio/switch/slider (glass-field.ts)
//  partagent ici les mêmes primitives visuelles :
//
//
//    surface  : dégradé oklch(from var(--background)…) + 5 box-shadows
//    calque   : ::before = balayage lumineux (sweep) au survol/focus
//    anneau   : ::after  = bordure conique animée (angles --*-angle-1/2)
//    encre    : --*-ink (foreground / primary / destructive selon l'état)
//    tokens   : --spacing, --sizing-control-*, --component-*-*,
//               --radius-component-control, --border-component-control,
//               --typography-scale-*, --icons-size-*, --opacity-disabled,
//               --z-index-raised — aucun backdrop-filter, 100 % thème.
//
//  Usage pour un nouveau composant : reprendre la recette surface +
//  ::before/::after avec les variables --egen-gi-* ci-dessous, ou une des
//  classes prêtes (.egen-glass-input / .egen-glass-select / .egen-glass-control),
//  puis appeler ensureGlassStyles().
//
//  La feuille est injectée UNE fois dans <head> — aucune dépendance bundler.
// =============================================================================

export const GLASS_CSS = `
@property --egen-gb-angle-1 {
  syntax: '<angle>';
  inherits: false;
  initial-value: -75deg;
}
@property --egen-gb-angle-2 {
  syntax: '<angle>';
  inherits: false;
  initial-value: -45deg;
}

.egen-glass-button-wrap {
  --egen-gb-anim-time: 0.4s;
  --egen-gb-anim-ease: cubic-bezier(0.25, 1, 0.5, 1);
  /* Bordure et rayon : tokens « control » du thème (local-theme.json →
     tokens.border.component.control / tokens.radius.component.control).
     Fallbacks : --border-width-thin / --radius-md / --radius. */
  --egen-gb-border-width: var(--border-component-control, var(--border-width-thin, 1px));
  --egen-gb-radius: var(--radius-component-control, var(--radius-md, var(--radius)));
  --egen-gb-ink: var(--foreground);
  position: relative;
  z-index: var(--z-index-raised, 10);
  display: inline-flex;
  transform-style: preserve-3d;
  transition: transform var(--egen-gb-anim-time) var(--egen-gb-anim-ease);
}
.egen-glass-button-wrap--destructive {
  --egen-gb-ink: var(--destructive);
}
/* État « courant » (ex. page active d'une pagination) : encre primaire. */
.egen-glass-button-wrap--active {
  --egen-gb-ink: var(--primary);
}
.egen-glass-button-wrap:has(.egen-glass-button:active) {
  transform: rotateX(25deg);
}

.egen-glass-button-shadow {
  --egen-gb-shadow-cutoff-fix: 2em;
  position: absolute;
  top: calc(0% - var(--egen-gb-shadow-cutoff-fix) / 2);
  left: calc(0% - var(--egen-gb-shadow-cutoff-fix) / 2);
  width: calc(100% + var(--egen-gb-shadow-cutoff-fix));
  height: calc(100% + var(--egen-gb-shadow-cutoff-fix));
  filter: blur(clamp(2px, 0.125em, 12px));
  pointer-events: none;
  transition: filter var(--egen-gb-anim-time) var(--egen-gb-anim-ease);
}
.egen-glass-button-shadow::after {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  top: calc(var(--egen-gb-shadow-cutoff-fix) - 0.5em);
  left: calc(var(--egen-gb-shadow-cutoff-fix) - 0.875em);
  box-sizing: border-box;
  width: calc(100% - var(--egen-gb-shadow-cutoff-fix) - 0.25em);
  height: calc(100% - var(--egen-gb-shadow-cutoff-fix) - 0.25em);
  padding: 0.125em;
  border-radius: var(--egen-gb-radius);
  background: linear-gradient(
    180deg,
    oklch(from var(--egen-gb-ink) l c h / 20%),
    oklch(from var(--egen-gb-ink) l c h / 10%)
  );
  opacity: 1;
  transition: all var(--egen-gb-anim-time) var(--egen-gb-anim-ease);
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-position: 0 0, 0 0;
  mask-position: 0 0, 0 0;
  -webkit-mask-size: auto, auto;
  mask-size: auto, auto;
  -webkit-mask-repeat: repeat, repeat;
  mask-repeat: repeat, repeat;
  -webkit-mask-clip: content-box, border-box;
  mask-clip: content-box, border-box;
  -webkit-mask-origin: content-box, border-box;
  mask-origin: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}

.egen-glass-button {
  all: unset;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--component-button-gap, calc(var(--spacing, 0.25rem) * 2));
  border-radius: var(--egen-gb-radius);
  cursor: pointer;
  font-weight: var(--component-button-font-weight);
  white-space: nowrap;
  color: oklch(from var(--egen-gb-ink) l c h / 90%);
  text-shadow: 0em 0.25em 0.05em oklch(from var(--egen-gb-ink) l c h / 10%);
  -webkit-tap-highlight-color: transparent;
  -webkit-backdrop-filter: blur(clamp(1px, 0.125em, 4px));
  backdrop-filter: blur(clamp(1px, 0.125em, 4px));
  background: linear-gradient(
    -75deg,
    oklch(from var(--background) l c h / 5%),
    oklch(from var(--background) l c h / 20%),
    oklch(from var(--background) l c h / 5%)
  );
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%),
    0 0 oklch(from var(--background) l c h);
  transition: all var(--egen-gb-anim-time) var(--egen-gb-anim-ease);
}
.egen-glass-button svg {
  pointer-events: none;
  flex-shrink: 0;
}
.egen-glass-button svg:not([class*='size-']) {
  width: var(--icons-size-sm, 1rem);
  height: var(--icons-size-sm, 1rem);
}
.egen-glass-button:hover {
  -webkit-backdrop-filter: blur(0.01em);
  backdrop-filter: blur(0.01em);
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%),
    0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%),
    0 0 oklch(from var(--background) l c h);
  text-shadow: 0.025em 0.025em 0.025em oklch(from var(--egen-gb-ink) l c h / 12%);
  transform: scale(0.975);
}
.egen-glass-button:active {
  transform: scale(0.975);
}
.egen-glass-button:disabled {
  cursor: default;
  opacity: var(--opacity-disabled, 0.5);
}
.egen-glass-button:focus-visible {
  outline: var(--border-ring-width, 2px) solid var(--ring);
  outline-offset: var(--border-ring-offset, 2px);
}

/* Balayage lumineux balayant le bouton au survol/actif. */
.egen-glass-button::before {
  content: '';
  position: absolute;
  z-index: 1;
  top: calc(var(--egen-gb-border-width) / 2);
  left: calc(var(--egen-gb-border-width) / 2);
  width: calc(100% - var(--egen-gb-border-width));
  height: calc(100% - var(--egen-gb-border-width));
  box-sizing: border-box;
  border-radius: var(--egen-gb-radius);
  background: linear-gradient(
    var(--egen-gb-angle-2),
    transparent 0%,
    oklch(from var(--background) l c h / 50%) 40% 50%,
    transparent 55%
  );
  background-position: 0%;
  background-size: 200% 200%;
  mix-blend-mode: screen;
  pointer-events: none;
  overflow: clip;
  transition:
    background-position calc(var(--egen-gb-anim-time) * 1.25) var(--egen-gb-anim-ease),
    --egen-gb-angle-2 calc(var(--egen-gb-anim-time) * 1.25) var(--egen-gb-anim-ease);
}
.egen-glass-button:hover::before {
  background-position: 25%;
}
.egen-glass-button:active::before {
  --egen-gb-angle-2: -15deg;
  background-position: 50% 15%;
}

/* Bordure conique animée (anneau masqué en dehors du padding). */
.egen-glass-button::after {
  content: '';
  position: absolute;
  z-index: 2;
  top: calc(0% - var(--egen-gb-border-width) / 2);
  left: calc(0% - var(--egen-gb-border-width) / 2);
  width: calc(100% + var(--egen-gb-border-width));
  height: calc(100% + var(--egen-gb-border-width));
  padding: var(--egen-gb-border-width);
  box-sizing: border-box;
  border-radius: var(--egen-gb-radius);
  background:
    conic-gradient(
      from var(--egen-gb-angle-1) at 50% 50%,
      oklch(from var(--egen-gb-ink) l c h / 50%) 0%,
      transparent 5% 40%,
      oklch(from var(--egen-gb-ink) l c h / 50%) 50%,
      transparent 60% 95%,
      oklch(from var(--egen-gb-ink) l c h / 50%) 100%
    ),
    linear-gradient(
      180deg,
      oklch(from var(--background) l c h / 50%),
      oklch(from var(--background) l c h / 50%)
    );
  box-shadow: inset 0 0 0 calc(var(--egen-gb-border-width) / 2) oklch(from var(--background) l c h / 50%);
  transition:
    all var(--egen-gb-anim-time) var(--egen-gb-anim-ease),
    --egen-gb-angle-1 0.5s ease;
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-position: 0 0, 0 0;
  mask-position: 0 0, 0 0;
  -webkit-mask-size: auto, auto;
  mask-size: auto, auto;
  -webkit-mask-repeat: repeat, repeat;
  mask-repeat: repeat, repeat;
  -webkit-mask-clip: content-box, border-box;
  mask-clip: content-box, border-box;
  -webkit-mask-origin: content-box, border-box;
  mask-origin: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}
.egen-glass-button:hover::after {
  --egen-gb-angle-1: -125deg;
}
.egen-glass-button:active::after {
  --egen-gb-angle-1: -75deg;
}

/* Contenu : au-dessus du balayage, sous la bordure conique. */
.egen-glass-button-text {
  position: relative;
  z-index: var(--z-index-raised, 10);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: inherit;
  user-select: none;
  letter-spacing: var(--typography-tracking-tight, -0.025em);
}

/* Tailles — tokens sizing/component/typography/icons du thème. */
.egen-glass-button--xs {
  height: var(--sizing-control-xs);
  padding: 0 calc(var(--component-button-padding-x, calc(var(--spacing, 0.25rem) * 4)) / 2);
  font-size: var(--typography-scale-caption-size);
  gap: calc(var(--component-button-gap, calc(var(--spacing, 0.25rem) * 2)) / 2);
}
.egen-glass-button--xs svg:not([class*='size-']) {
  width: var(--icons-size-xs);
  height: var(--icons-size-xs);
}
.egen-glass-button--sm {
  height: var(--component-button-height-sm);
  padding: 0 calc(var(--spacing, 0.25rem) * 3);
  font-size: var(--typography-scale-button-size);
  gap: calc(var(--spacing, 0.25rem) * 1.5);
}
.egen-glass-button--default {
  height: var(--component-button-height-md);
  padding: 0 var(--component-button-padding-x, calc(var(--spacing, 0.25rem) * 4));
  font-size: var(--typography-scale-button-size);
}
.egen-glass-button--lg {
  height: var(--component-button-height-lg);
  padding: 0 calc(var(--component-button-padding-x, calc(var(--spacing, 0.25rem) * 4)) * 1.5);
  font-size: var(--typography-scale-body-size);
}
.egen-glass-button--icon {
  width: var(--sizing-control-md);
  height: var(--sizing-control-md);
  padding: 0;
}
.egen-glass-button--icon-xs {
  width: var(--sizing-control-xs);
  height: var(--sizing-control-xs);
  padding: 0;
}
.egen-glass-button--icon-xs svg:not([class*='size-']) {
  width: var(--icons-size-xs);
  height: var(--icons-size-xs);
}
.egen-glass-button--icon-sm {
  width: var(--sizing-control-sm);
  height: var(--sizing-control-sm);
  padding: 0;
}
.egen-glass-button--icon-lg {
  width: var(--sizing-control-lg);
  height: var(--sizing-control-lg);
  padding: 0;
}

/* Réactions de l'ombre portée aux états du bouton. */
.egen-glass-button-wrap:has(.egen-glass-button:hover) .egen-glass-button-shadow {
  filter: blur(clamp(2px, 0.0625em, 6px));
}
.egen-glass-button-wrap:has(.egen-glass-button:hover) .egen-glass-button-shadow::after {
  top: calc(var(--egen-gb-shadow-cutoff-fix) - 0.875em);
  opacity: 1;
}
.egen-glass-button-wrap:has(.egen-glass-button:active) .egen-glass-button-shadow {
  filter: blur(clamp(2px, 0.125em, 12px));
}
.egen-glass-button-wrap:has(.egen-glass-button:active) .egen-glass-button-shadow::after {
  top: calc(var(--egen-gb-shadow-cutoff-fix) - 0.5em);
  opacity: 0.75;
}
.egen-glass-button-wrap:has(.egen-glass-button:active) .egen-glass-button {
  text-shadow: 0.025em 0.25em 0.05em oklch(from var(--egen-gb-ink) l c h / 12%);
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.125em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%),
    0 0.225em 0.05em oklch(from var(--foreground) l c h / 5%),
    0 0.25em oklch(from var(--background) l c h / 75%),
    inset 0 0.25em 0.05em oklch(from var(--foreground) l c h / 15%);
}

/* Tactile : pas d'animations d'angle sur les appareils sans survol précis. */
@media (hover: none) and (pointer: coarse) {
  .egen-glass-button::after,
  .egen-glass-button:hover::after,
  .egen-glass-button:active::after {
    --egen-gb-angle-1: -75deg;
  }
  .egen-glass-button::before,
  .egen-glass-button:active::before {
    --egen-gb-angle-2: -45deg;
  }
}

@property --egen-gi-angle-1 {
  syntax: '<angle>';
  inherits: false;
  initial-value: -75deg;
}
@property --egen-gi-angle-2 {
  syntax: '<angle>';
  inherits: false;
  initial-value: -45deg;
}

/* Variables partagées : wrap input/textarea, select et petits contrôles. */
.egen-glass-input-wrap,
.egen-glass-select,
.egen-glass-control {
  --egen-gi-anim-time: 0.4s;
  --egen-gi-anim-ease: cubic-bezier(0.25, 1, 0.5, 1);
  /* Bordure et rayon : tokens « control » du thème (local-theme.json →
     tokens.border.component.control / tokens.radius.component.control).
     Fallbacks : --border-width-thin / --radius-md / --radius. */
  --egen-gi-border-width: var(--border-component-control, var(--border-width-thin, 1px));
  --egen-gi-ink: var(--foreground);
  /* Hauteur : tokens sizing/component du thème (control-md = h-9). */
  --egen-gi-field-h: var(--component-input-height, var(--sizing-control-md, calc(var(--spacing, 0.25rem) * 9)));
  /* Typo du champ : échelle body/body-sm du thème. */
  --egen-gi-font-size: var(--typography-scale-body-size);
  --egen-gi-font-size-sm: var(--typography-scale-body-sm-size);
  --egen-gi-line-height: var(--typography-scale-body-line-height);
  --egen-gi-line-height-sm: var(--typography-scale-body-sm-line-height);
  --egen-gi-radius: var(--radius-component-control, var(--radius-md, var(--radius)));
}

/* Contrôles intrinsèquement ronds (radio, switch, thumb) : radius full. */
.egen-glass-control--full {
  --egen-gi-radius: var(--radius-full, 9999px);
}

.egen-glass-input-wrap {
  position: relative;
  z-index: var(--z-index-raised, 10);
  display: flex;
  min-width: 0;
  transform-style: preserve-3d;
}
.egen-glass-input-wrap--sm {
  --egen-gi-field-h: var(--sizing-control-sm, calc(var(--spacing, 0.25rem) * 8));
  --egen-gi-font-size: var(--egen-gi-font-size-sm);
  --egen-gi-line-height: var(--egen-gi-line-height-sm);
}

/* Select (Radix) : le trigger EST la surface glass — un seul élément,
   ::before = balayage, ::after = bordure conique (comme le bouton). */
.egen-glass-select {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: calc(var(--spacing, 0.25rem) * 2);
  height: var(--egen-gi-field-h);
  padding: 0 var(--component-input-padding-x, calc(var(--spacing, 0.25rem) * 3));
  border: 0;
  border-radius: var(--egen-gi-radius);
  background: linear-gradient(
    -75deg,
    oklch(from var(--background) l c h / 5%),
    oklch(from var(--background) l c h / 20%),
    oklch(from var(--background) l c h / 5%)
  );
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%),
    0 0 0 oklch(from var(--background) l c h);
  color: oklch(from var(--foreground) l c h / 90%);
  font-family: inherit;
  font-size: var(--egen-gi-font-size-sm);
  line-height: var(--egen-gi-line-height-sm);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: all var(--egen-gi-anim-time) var(--egen-gi-anim-ease);
}
.egen-glass-select > * {
  position: relative;
  z-index: var(--z-index-raised, 10);
}
.egen-glass-select[data-size='sm'] {
  --egen-gi-field-h: var(--sizing-control-sm, calc(var(--spacing, 0.25rem) * 8));
  font-size: var(--typography-scale-caption-size, var(--egen-gi-font-size-sm));
  line-height: var(--egen-gi-line-height-sm);
}
.egen-glass-select:hover,
.egen-glass-select:focus-visible {
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%),
    0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%),
    0 0 0 oklch(from var(--background) l c h);
}
.egen-glass-select:disabled {
  cursor: not-allowed;
  opacity: var(--opacity-disabled, 0.5);
}

/* Balayage lumineux au survol/focus — select et petits contrôles. */
.egen-glass-select::before,
.egen-glass-control::before {
  content: '';
  position: absolute;
  z-index: 1;
  top: calc(var(--egen-gi-border-width) / 2);
  left: calc(var(--egen-gi-border-width) / 2);
  width: calc(100% - var(--egen-gi-border-width));
  height: calc(100% - var(--egen-gi-border-width));
  box-sizing: border-box;
  border-radius: var(--egen-gi-radius);
  overflow: clip;
  background: linear-gradient(
    var(--egen-gi-angle-2),
    transparent 0%,
    oklch(from var(--background) l c h / 50%) 40% 50%,
    transparent 55%
  );
  mix-blend-mode: screen;
  pointer-events: none;
  background-size: 200% 200%;
  background-position: 0% 50%;
  transition:
    background-position calc(var(--egen-gi-anim-time) * 1.25) var(--egen-gi-anim-ease),
    --egen-gi-angle-2 calc(var(--egen-gi-anim-time) * 1.25) var(--egen-gi-anim-ease);
}
.egen-glass-select:hover::before,
.egen-glass-select:focus-visible::before,
.egen-glass-control:hover::before,
.egen-glass-control:focus-visible::before {
  background-position: 25% 50%;
}

/* Bordure conique animée — identique au ::after du bouton glass. */
.egen-glass-select::after,
.egen-glass-control::after {
  content: '';
  position: absolute;
  z-index: 2;
  inset: 0;
  border-radius: var(--egen-gi-radius);
  width: calc(100% + var(--egen-gi-border-width));
  height: calc(100% + var(--egen-gi-border-width));
  top: calc(0% - var(--egen-gi-border-width) / 2);
  left: calc(0% - var(--egen-gi-border-width) / 2);
  padding: var(--egen-gi-border-width);
  box-sizing: border-box;
  background:
    conic-gradient(
      from var(--egen-gi-angle-1) at 50% 50%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 0%,
      transparent 5% 40%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 50%,
      transparent 60% 95%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 100%
    ),
    linear-gradient(
      180deg,
      oklch(from var(--background) l c h / 50%),
      oklch(from var(--background) l c h / 50%)
    );
  box-shadow: inset 0 0 0 calc(var(--egen-gi-border-width) / 2) oklch(from var(--background) l c h / 50%);
  transition:
    all var(--egen-gi-anim-time) var(--egen-gi-anim-ease),
    --egen-gi-angle-1 0.5s ease;
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-position: 0 0, 0 0;
  mask-position: 0 0, 0 0;
  -webkit-mask-size: auto, auto;
  mask-size: auto, auto;
  -webkit-mask-repeat: repeat, repeat;
  mask-repeat: repeat, repeat;
  -webkit-mask-clip: content-box, border-box;
  mask-clip: content-box, border-box;
  -webkit-mask-origin: content-box, border-box;
  mask-origin: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
.egen-glass-select:hover::after,
.egen-glass-select:focus-visible::after,
.egen-glass-control:hover::after,
.egen-glass-control:focus-visible::after {
  --egen-gi-angle-1: -125deg;
}
.egen-glass-select:active::after,
.egen-glass-control:active::after {
  --egen-gi-angle-1: -75deg;
}
.egen-glass-select[aria-invalid='true'] {
  --egen-gi-ink: var(--destructive);
}

/* Petits contrôles de sélection (radio, switch, thumb de slider) : même verre
   en version compacte — surface + bordure conique + balayage, rayon pilule.
   L'état « on/checked » teinte l'encre en primaire et le fond en primary 30 %. */
.egen-glass-control {
  position: relative;
  border: 0;
  border-radius: var(--egen-gi-radius);
  background: linear-gradient(
    -75deg,
    oklch(from var(--background) l c h / 5%),
    oklch(from var(--background) l c h / 20%),
    oklch(from var(--background) l c h / 5%)
  );
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%),
    0 0 0 oklch(from var(--background) l c h);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: all var(--egen-gi-anim-time) var(--egen-gi-anim-ease);
}
.egen-glass-control > * {
  position: relative;
  z-index: var(--z-index-raised, 10);
}
.egen-glass-control[data-state='checked'],
.egen-glass-control[data-state='on'] {
  --egen-gi-ink: var(--primary);
  background: linear-gradient(
    -75deg,
    color-mix(in srgb, var(--primary) 25%, transparent),
    color-mix(in srgb, var(--primary) 50%, transparent),
    color-mix(in srgb, var(--primary) 25%, transparent)
  );
}
.egen-glass-control:hover,
.egen-glass-control:focus-visible,
.egen-glass-control[data-state='checked'],
.egen-glass-control[data-state='on'] {
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%),
    0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%),
    0 0 0 oklch(from var(--background) l c h);
}
.egen-glass-control:disabled {
  cursor: not-allowed;
  opacity: var(--opacity-disabled, 0.5);
}

.egen-glass-input {
  position: relative;
  display: flex;
  align-items: center;
  gap: calc(var(--spacing, 0.25rem) * 2);
  width: 100%;
  height: var(--egen-gi-field-h);
  padding: 0 var(--component-input-padding-x, calc(var(--spacing, 0.25rem) * 3));
  border-radius: var(--egen-gi-radius);
  -webkit-tap-highlight-color: transparent;
  background: linear-gradient(
    -75deg,
    oklch(from var(--background) l c h / 5%),
    oklch(from var(--background) l c h / 20%),
    oklch(from var(--background) l c h / 5%)
  );
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.25em 0.125em -0.125em oklch(from var(--foreground) l c h / 20%),
    0 0 0.1em 0.25em inset oklch(from var(--background) l c h / 20%),
    0 0 0 oklch(from var(--background) l c h);
  transition: all var(--egen-gi-anim-time) var(--egen-gi-anim-ease);
}
.egen-glass-input-wrap:hover .egen-glass-input,
.egen-glass-input-wrap:focus-within .egen-glass-input {
  box-shadow:
    var(--shadow-sm, 0 0 0 transparent),
    inset 0 0.125em 0.125em oklch(from var(--foreground) l c h / 5%),
    inset 0 -0.125em 0.125em oklch(from var(--background) l c h / 50%),
    0 0.15em 0.05em -0.1em oklch(from var(--foreground) l c h / 25%),
    0 0 0.05em 0.1em inset oklch(from var(--background) l c h / 50%),
    0 0 0 oklch(from var(--background) l c h);
}
/* Bordure conique animée — identique au ::after du bouton glass. */
.egen-glass-input::after {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  border-radius: var(--egen-gi-radius);
  width: calc(100% + var(--egen-gi-border-width));
  height: calc(100% + var(--egen-gi-border-width));
  top: calc(0% - var(--egen-gi-border-width) / 2);
  left: calc(0% - var(--egen-gi-border-width) / 2);
  padding: var(--egen-gi-border-width);
  box-sizing: border-box;
  background:
    conic-gradient(
      from var(--egen-gi-angle-1) at 50% 50%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 0%,
      transparent 5% 40%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 50%,
      transparent 60% 95%,
      oklch(from var(--egen-gi-ink) l c h / 50%) 100%
    ),
    linear-gradient(
      180deg,
      oklch(from var(--background) l c h / 50%),
      oklch(from var(--background) l c h / 50%)
    );
  box-shadow: inset 0 0 0 calc(var(--egen-gi-border-width) / 2) oklch(from var(--background) l c h / 50%);
  transition:
    all var(--egen-gi-anim-time) var(--egen-gi-anim-ease),
    --egen-gi-angle-1 0.5s ease;
  -webkit-mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  mask-image: linear-gradient(#000 0 0), linear-gradient(#000 0 0);
  -webkit-mask-position: 0 0, 0 0;
  mask-position: 0 0, 0 0;
  -webkit-mask-size: auto, auto;
  mask-size: auto, auto;
  -webkit-mask-repeat: repeat, repeat;
  mask-repeat: repeat, repeat;
  -webkit-mask-clip: content-box, border-box;
  mask-clip: content-box, border-box;
  -webkit-mask-origin: content-box, border-box;
  mask-origin: content-box, border-box;
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
.egen-glass-input-wrap:hover .egen-glass-input::after,
.egen-glass-input-wrap:focus-within .egen-glass-input::after {
  --egen-gi-angle-1: -125deg;
}
.egen-glass-input-wrap:active .egen-glass-input::after {
  --egen-gi-angle-1: -75deg;
}

/* Balayage lumineux — équivalent du ::before du texte du bouton glass. */
.egen-glass-input-text-area {
  position: absolute;
  inset: 0;
  border-radius: var(--egen-gi-radius);
  pointer-events: none;
}
.egen-glass-input-text-area::after {
  content: '';
  display: block;
  position: absolute;
  width: calc(100% - var(--egen-gi-border-width));
  height: calc(100% - var(--egen-gi-border-width));
  top: calc(0% + var(--egen-gi-border-width) / 2);
  left: calc(0% + var(--egen-gi-border-width) / 2);
  box-sizing: border-box;
  border-radius: var(--egen-gi-radius);
  overflow: clip;
  background: linear-gradient(
    var(--egen-gi-angle-2),
    transparent 0%,
    oklch(from var(--background) l c h / 50%) 40% 50%,
    transparent 55%
  );
  z-index: 3;
  mix-blend-mode: screen;
  pointer-events: none;
  background-size: 200% 200%;
  background-position: 0% 50%;
  transition:
    background-position calc(var(--egen-gi-anim-time) * 1.25) var(--egen-gi-anim-ease),
    --egen-gi-angle-2 calc(var(--egen-gi-anim-time) * 1.25) var(--egen-gi-anim-ease);
}
.egen-glass-input-wrap:hover .egen-glass-input-text-area::after,
.egen-glass-input-wrap:focus-within .egen-glass-input-text-area::after {
  background-position: 25% 50%;
}

/* Contrôle natif : transparent, au-dessus des calques du verre. */
.egen-glass-input-field {
  position: relative;
  z-index: var(--z-index-raised, 10);
  display: block;
  width: 100%;
  min-width: 0;
  flex: 1;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: oklch(from var(--foreground) l c h / 90%);
  font-family: inherit;
  font-size: var(--egen-gi-font-size);
  line-height: var(--egen-gi-line-height);
  -webkit-tap-highlight-color: transparent;
}
@media (min-width: 768px) {
  .egen-glass-input-field {
    font-size: var(--egen-gi-font-size-sm);
    line-height: var(--egen-gi-line-height-sm);
  }
}
.egen-glass-input-field::placeholder {
  color: oklch(from var(--foreground) l c h / 60%);
}
.egen-glass-input-field:focus {
  outline: none;
}

/* Autofill navigateur — même mécanisme de préservation du design que le
   GlassInput du login (esm-login-app/tailwind.tw.css) : le navigateur peint
   son propre fond (jaune/bleu) et sa couleur de texte sur les champs reconnus ;
   on les neutralise pour conserver le verre et l'encre du thème.
   - background-color transparent !important + background-clip: content-box
   - box-shadow inset énorme transparent : masque le remplissage peint en
     box-shadow par WebKit
   - transition très longue : le fond auto-fill met ~10000 ans à apparaître
   - text-fill-color / ::first-line : Chrome repeint le texte auto-rempli via
     ::first-line — il faut le couvrir aussi
   - :autofill / :-moz-autofill : pseudos standard (Firefox, futur Chrome) */
.egen-glass-input-field:-webkit-autofill,
.egen-glass-input-field:-webkit-autofill:hover,
.egen-glass-input-field:-webkit-autofill:focus,
.egen-glass-input-field:-webkit-autofill:active,
.egen-glass-input-field:autofill,
.egen-glass-input-field:-moz-autofill {
  -webkit-box-shadow: 0 0 0 1000px transparent inset !important;
  box-shadow: 0 0 0 1000px transparent inset !important;
  -webkit-text-fill-color: oklch(from var(--foreground) l c h / 90%) !important;
  background-color: transparent !important;
  background-clip: content-box !important;
  transition: background-color 9999s ease-in-out 0s !important;
  color: oklch(from var(--foreground) l c h / 90%) !important;
  caret-color: oklch(from var(--foreground) l c h / 90%) !important;
}
.egen-glass-input-field:-webkit-autofill::first-line {
  color: oklch(from var(--foreground) l c h / 90%) !important;
  -webkit-text-fill-color: oklch(from var(--foreground) l c h / 90%) !important;
}

/* Boutons natifs de révélation / autofill du navigateur sur les passwords :
   masqués pour ne pas percer le verre (comme dans le login). */
.egen-glass-input-field[type='password']::-ms-reveal,
.egen-glass-input-field[type='password']::-ms-clear,
.egen-glass-input-field[type='password']::-webkit-credentials-auto-fill-button,
.egen-glass-input-field[type='password']::-webkit-strong-password-auto-fill-button {
  display: none !important;
}
.egen-glass-input-field:disabled {
  cursor: not-allowed;
}
.egen-glass-input-field::file-selector-button {
  display: inline-flex;
  height: var(--sizing-control-sm);
  margin-right: calc(var(--spacing, 0.25rem) * 2);
  border: 0;
  background: transparent;
  font-family: inherit;
  font-size: var(--egen-gi-font-size-sm);
  font-weight: var(--component-button-font-weight);
  color: inherit;
  cursor: pointer;
}

/* Textarea : hauteur libre, même rayon « control » que les autres champs. */
.egen-glass-input--area {
  height: auto;
  min-height: calc(var(--egen-gi-field-h) * 1.75);
}
.egen-glass-input-field--area {
  height: auto;
  min-height: calc(var(--egen-gi-field-h) * 1.75 - calc(var(--spacing, 0.25rem) * 2));
  padding: calc(var(--spacing, 0.25rem) * 1.5) 0;
  resize: vertical;
}

/* Select natif : appearance gérée par la field, place pour le chevron. */
.egen-glass-input-field--select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: calc(var(--spacing, 0.25rem) * 9);
  cursor: pointer;
}

/* États : invalide (aria-invalid → encre destructive, comme le bouton) et désactivé. */
.egen-glass-input-wrap:has(.egen-glass-input-field[aria-invalid='true']) {
  --egen-gi-ink: var(--destructive);
}
.egen-glass-input-wrap:has(.egen-glass-input-field:disabled) .egen-glass-input {
  opacity: var(--opacity-disabled, 0.5);
  pointer-events: none;
}

/* Tactile : pas d'animations d'angle sur les appareils sans survol précis. */
@media (hover: none) and (pointer: coarse) {
  .egen-glass-input::after,
  .egen-glass-input-wrap:hover .egen-glass-input::after,
  .egen-glass-input-wrap:focus-within .egen-glass-input::after,
  .egen-glass-input-wrap:active .egen-glass-input::after,
  .egen-glass-select::after,
  .egen-glass-select:hover::after,
  .egen-glass-select:focus-visible::after,
  .egen-glass-select:active::after,
  .egen-glass-control::after,
  .egen-glass-control:hover::after,
  .egen-glass-control:focus-visible::after,
  .egen-glass-control:active::after {
    --egen-gi-angle-1: -75deg;
  }
  .egen-glass-input-text-area::after,
  .egen-glass-input-wrap:hover .egen-glass-input-text-area::after,
  .egen-glass-input-wrap:focus-within .egen-glass-input-text-area::after,
  .egen-glass-select::before,
  .egen-glass-select:hover::before,
  .egen-glass-select:focus-visible::before,
  .egen-glass-control::before,
  .egen-glass-control:hover::before,
  .egen-glass-control:focus-visible::before {
    --egen-gi-angle-2: -45deg;
  }
}

`;

let glassStylesInjected = false;
export function ensureGlassStyles() {
  if (glassStylesInjected || typeof document === 'undefined') return;
  glassStylesInjected = true;
  const style = document.createElement('style');
  style.dataset.egenUiKit = 'glass';
  style.textContent = GLASS_CSS;
  document.head.appendChild(style);
}
