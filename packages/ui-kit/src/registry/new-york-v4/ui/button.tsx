import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// =============================================================================
//  Button — « verre dépoli » (@egen/ui-kit, registry new-york-v4)
//
//  Le Button de base EST le bouton glass : plus d'ancien style plein.
//  Structure : wrap > button > text (+ shadow). Bordure conique animée
//  (::after), balayage lumineux (::before), ombre portée réactive (:has()).
//
//  Couleurs 100 % thème : oklch(from var(--foreground)/var(--background)…)
//  — suit clair/sombre et les surcharges à l'exécution. `variant` n'a plus
//  d'effet visuel propre : tous les variants rendent le même verre ;
//  `destructive` ne teinte que l'encre via --gb-ink (sécurité conservée).
//
//  Livraison du CSS : feuille injectée une fois dans <head> à l'import —
//  aucune dépendance au bundler, classes préfixées `egen-glass-button*`
//  pour ne pas percuter un `.glass-button*` local à une application.
// =============================================================================

const GLASS_BUTTON_CSS = `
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
  --egen-gb-border-width: clamp(1px, 0.0625em, 4px);
  --egen-gb-ink: var(--foreground);
  position: relative;
  z-index: 2;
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
  border-radius: 9999px;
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
  gap: 0.5rem;
  border-radius: 9999px;
  cursor: pointer;
  font-weight: 500;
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
  width: 1rem;
  height: 1rem;
}
.egen-glass-button:hover {
  -webkit-backdrop-filter: blur(0.01em);
  backdrop-filter: blur(0.01em);
  box-shadow:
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
  opacity: 0.5;
}
.egen-glass-button:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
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
  border-radius: 9999px;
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
  border-radius: 9999px;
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
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: inherit;
  user-select: none;
  letter-spacing: -0.025em;
}

/* Tailles — métriques du Button shadcn (h-6 → h-10), pilule glass. */
.egen-glass-button--xs {
  height: 1.5rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  gap: 0.25rem;
}
.egen-glass-button--xs svg:not([class*='size-']) {
  width: 0.75rem;
  height: 0.75rem;
}
.egen-glass-button--sm {
  height: 2rem;
  padding: 0 0.75rem;
  font-size: 0.875rem;
  gap: 0.375rem;
}
.egen-glass-button--default {
  height: 2.25rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  gap: 0.5rem;
}
.egen-glass-button--lg {
  height: 2.5rem;
  padding: 0 1.5rem;
  font-size: 1rem;
  gap: 0.5rem;
}
.egen-glass-button--icon {
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
}
.egen-glass-button--icon-xs {
  width: 1.5rem;
  height: 1.5rem;
  padding: 0;
}
.egen-glass-button--icon-xs svg:not([class*='size-']) {
  width: 0.75rem;
  height: 0.75rem;
}
.egen-glass-button--icon-sm {
  width: 2rem;
  height: 2rem;
  padding: 0;
}
.egen-glass-button--icon-lg {
  width: 2.5rem;
  height: 2.5rem;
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
`;

let glassStylesInjected = false;
function ensureGlassButtonStyles() {
  if (glassStylesInjected || typeof document === 'undefined') return;
  glassStylesInjected = true;
  const style = document.createElement('style');
  style.dataset.egenUiKit = 'glass-button';
  style.textContent = GLASS_BUTTON_CSS;
  document.head.appendChild(style);
}
ensureGlassButtonStyles();

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40',
        outline:
          'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
        'icon-xs': "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps extends React.ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Classes du wrapper glass (ex. `w-full` quand le bouton doit remplir sa cellule). */
  wrapperClassName?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, wrapperClassName, variant = 'default', size = 'default', asChild = false, children, ...props },
    ref,
  ) => {
    // size={null} explicite = pas de classe de taille (le parent dimensionne,
    // ex. cellules de calendrier) ; undefined = 'default'.
    const buttonClass = cn('egen-glass-button', size ? `egen-glass-button--${size}` : null, className);
    return (
      <div
        className={cn(
          'egen-glass-button-wrap',
          variant === 'destructive' && 'egen-glass-button-wrap--destructive',
          wrapperClassName,
        )}
        data-variant={variant}
        data-size={size}
      >
        {asChild ? (
          <Slot.Root
            ref={ref}
            data-slot="button"
            data-variant={variant}
            data-size={size}
            className={buttonClass}
            {...props}
          >
            {children}
          </Slot.Root>
        ) : (
          <button
            ref={ref}
            data-slot="button"
            data-variant={variant}
            data-size={size}
            className={buttonClass}
            {...props}
          >
            <span className="egen-glass-button-text">{children}</span>
          </button>
        )}
        <div className="egen-glass-button-shadow" aria-hidden="true" />
      </div>
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
