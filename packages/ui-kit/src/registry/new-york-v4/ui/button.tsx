import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';
import { ensureGlassStyles } from './glass';

// =============================================================================
//  Button — « verre dépoli » (@egen-civitas/ui-kit, registry new-york-v4)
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

ensureGlassStyles();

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
