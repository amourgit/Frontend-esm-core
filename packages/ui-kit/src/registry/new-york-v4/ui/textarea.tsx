import * as React from 'react';
import { cn } from 'cn';
import { ensureGlassFieldStyles } from './glass-field';

// =============================================================================
//  Textarea — « verre dépoli » (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Même verre que Input (voir input.tsx / glass-field.ts) ; la surface passe
//  en hauteur libre (--egen-gi-field-h = hauteur min) et le texte garde son
//  inset via .egen-glass-input-field--area.
//
//  `glass={false}` rend le contrôle nu (classes historiques) : à utiliser dans
//  les composites qui fournissent déjà leur propre contour (InputGroup…).
// =============================================================================

const LEGACY_TEXTAREA_CLASS =
  'flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40';

export interface TextareaProps extends React.ComponentProps<'textarea'> {
  /** Classes du wrap glass (ex. `w-64`, `mt-2`). */
  wrapperClassName?: string;
  /** `false` = rendu nu sans verre (composites : InputGroup…). */
  glass?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, wrapperClassName, glass = true, ...props }, ref) => {
    if (!glass) {
      return <textarea ref={ref} data-slot="textarea" className={cn(LEGACY_TEXTAREA_CLASS, className)} {...props} />;
    }
    ensureGlassFieldStyles();
    return (
      <div className={cn('egen-glass-input-wrap', wrapperClassName)} data-slot="textarea-wrapper">
        <div className="egen-glass-input egen-glass-input--area">
          <span className="egen-glass-input-text-area" aria-hidden="true" />
          <textarea
            ref={ref}
            data-slot="textarea"
            className={cn('egen-glass-input-field egen-glass-input-field--area field-sizing-content', className)}
            {...props}
          />
        </div>
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';

export { Textarea };
