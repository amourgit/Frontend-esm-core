import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../utils/cn';

const glassButtonVariants = cva('relative isolate all-unset cursor-pointer rounded-(--field-radius) transition-all', {
  variants: {
    size: {
      default: 'text-sm font-medium',
      sm: 'text-sm font-medium',
      lg: 'text-base font-medium',
      icon: 'size-7',
    },
  },
  defaultVariants: { size: 'default' },
});

const glassButtonTextVariants = cva('glass-button-text relative flex items-center justify-center select-none tracking-tighter', {
  variants: {
    size: {
      default: 'h-(--field-h) px-4',
      sm: 'h-8 px-3',
      lg: 'h-10 px-6',
      icon: 'size-7',
    },
  },
  defaultVariants: { size: 'default' },
});

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  contentClassName?: string;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, children, size, contentClassName, onClick, ...props }, ref) => {
    // Rend toute la zone (ombre incluse) cliquable : un clic sur le wrapper déclenche le bouton.
    const handleWrapperClick = (e: React.MouseEvent<HTMLDivElement>) => {
      const button = e.currentTarget.querySelector('button');
      if (button && e.target !== button && !button.disabled) {
        button.click();
      }
    };

    return (
      <div
        className={cn('glass-button-wrap relative cursor-pointer rounded-(--field-radius)', className)}
        onClick={handleWrapperClick}
      >
        <button
          className={cn('glass-button relative z-10', glassButtonVariants({ size }))}
          ref={ref}
          onClick={onClick}
          {...props}
        >
          <span className={cn(glassButtonTextVariants({ size }), contentClassName)}>{children}</span>
        </button>
        <div className="glass-button-shadow pointer-events-none rounded-(--field-radius)" />
      </div>
    );
  },
);
GlassButton.displayName = 'GlassButton';
