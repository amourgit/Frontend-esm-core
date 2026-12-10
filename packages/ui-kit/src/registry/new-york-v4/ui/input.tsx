import * as React from 'react';
import { cn } from 'cn';
import { ensureGlassFieldStyles } from './glass-field';

// =============================================================================
//  Input — « verre dépoli » (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Structure : wrap > surface (.egen-glass-input) > input (.egen-glass-input-field).
//  La surface porte tout le verre (background, backdrop-filter, ombres,
//  bordure conique animée, balayage au focus) ; l'input natif reste transparent.
//  Hauteur/couleurs/thème : voir glass-field.ts — design tokens uniquement.
//
//  `className` s'applique au contrôle natif (comportement, data-*, aria-*),
//  `wrapperClassName` au wrap (layout : w-*, mt-*, etc.). La hauteur vient de
//  --egen-gi-field-h (h-9 par défaut) — surchargeable via style ou classe
//  arbitraire sur le wrap.
//
//  `glass={false}` rend le contrôle nu (classes historiques) : à utiliser dans
//  les composites qui fournissent déjà leur propre contour (InputGroup, Sidebar).
// =============================================================================

const LEGACY_INPUT_CLASS =
  'h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40';

export interface InputProps extends React.ComponentProps<'input'> {
  /** Classes du wrap glass (ex. `w-64`, `mt-2`). */
  wrapperClassName?: string;
  /** `false` = rendu nu sans verre (composites : InputGroup, Sidebar…). */
  glass?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, wrapperClassName, glass = true, type, ...props }, ref) => {
    if (!glass) {
      return <input ref={ref} type={type} data-slot="input" className={cn(LEGACY_INPUT_CLASS, className)} {...props} />;
    }
    ensureGlassFieldStyles();
    return (
      <div className={cn('egen-glass-input-wrap', wrapperClassName)} data-slot="input-wrapper">
        <div className="egen-glass-input">
          <span className="egen-glass-input-text-area" aria-hidden="true" />
          <input
            ref={ref}
            type={type}
            data-slot="input"
            className={cn('egen-glass-input-field', className)}
            {...props}
          />
        </div>
      </div>
    );
  },
);
Input.displayName = 'Input';

export { Input };
