import * as React from 'react';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';
import { ensureGlassFieldStyles } from './glass-field';

// =============================================================================
//  NativeSelect — « verre dépoli » (@egen-civitas/ui-kit, registry new-york-v4)
//
//  Même verre que Input/Textarea (voir glass-field.ts). Le <select> natif reste
//  la field ; le chevron est un sibling absolu au-dessus de la surface.
//  `size="sm"` réduit la hauteur via --egen-gi-field-h (h-8).
// =============================================================================

function NativeSelect({
  className,
  wrapperClassName,
  size = 'default',
  ...props
}: Omit<React.ComponentProps<'select'>, 'size'> & {
  size?: 'sm' | 'default';
  /** Classes du wrap glass (ex. `w-64`). */
  wrapperClassName?: string;
}) {
  ensureGlassFieldStyles();
  return (
    <div
      className={cn(
        'egen-glass-input-wrap group/native-select relative w-fit',
        size === 'sm' && 'egen-glass-input-wrap--sm',
        wrapperClassName,
      )}
      data-slot="native-select-wrapper"
    >
      <div className="egen-glass-input">
        <span className="egen-glass-input-text-area" aria-hidden="true" />
        <select
          data-slot="native-select"
          data-size={size}
          className={cn('egen-glass-input-field egen-glass-input-field--select', className)}
          {...props}
        />
      </div>
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground opacity-50 select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

function NativeSelectOption({ className, ...props }: React.ComponentProps<'option'>) {
  return (
    <option data-slot="native-select-option" className={cn('bg-[Canvas] text-[CanvasText]', className)} {...props} />
  );
}

function NativeSelectOptGroup({ className, ...props }: React.ComponentProps<'optgroup'>) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn('bg-[Canvas] text-[CanvasText]', className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
