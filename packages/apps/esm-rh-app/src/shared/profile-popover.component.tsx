import * as React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Button, OverlayPortal } from '@egen/ui-kit';
import { X } from 'lucide-react';

// Comportement et animation repris tels quels du composant de référence :
// morph layoutId déclencheur → panneau, transition spring bounce 0.05 / 0.3s,
// fermeture au clic extérieur et à Échap.
const TRANSITION = {
  type: 'spring',
  bounce: 0.05,
  duration: 0.3,
} as const;

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

interface PopoverContextType {
  isOpen: boolean;
  openPopover: () => void;
  closePopover: () => void;
  uniqueId: string;
  triggerRef: React.MutableRefObject<HTMLDivElement | null>;
}

const PopoverContext = React.createContext<PopoverContextType | undefined>(undefined);

function usePopover() {
  const context = React.useContext(PopoverContext);
  if (!context) {
    throw new Error('usePopover must be used within a PopoverProvider');
  }
  return context;
}

function usePopoverLogic() {
  const uniqueId = React.useId();
  const [isOpen, setIsOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLDivElement | null>(null);

  const openPopover = () => setIsOpen(true);
  const closePopover = () => setIsOpen(false);

  return { isOpen, openPopover, closePopover, uniqueId, triggerRef };
}

interface PopoverRootProps {
  children: React.ReactNode;
  className?: string;
}

const PopoverRoot = React.forwardRef<HTMLDivElement, PopoverRootProps>(({ children, className }, ref) => {
  const popoverLogic = usePopoverLogic();

  return (
    <PopoverContext.Provider value={popoverLogic}>
      <MotionConfig transition={TRANSITION}>
        <div ref={ref} className={cx('relative flex items-center justify-center isolate', className)}>
          {children}
        </div>
      </MotionConfig>
    </PopoverContext.Provider>
  );
});
PopoverRoot.displayName = 'PopoverRoot';

interface PopoverTriggerProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const PopoverTrigger = React.forwardRef<HTMLDivElement, PopoverTriggerProps>(
  ({ children, className, style }, forwardedRef) => {
    const { openPopover, uniqueId, triggerRef } = usePopover();

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        triggerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) (forwardedRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      },
      [forwardedRef, triggerRef],
    );

    return (
      <motion.div
        ref={setRefs}
        key="button"
        layoutId={`popover-${uniqueId}`}
        className={cx('cursor-pointer outline-none', className)}
        style={style}
        role="button"
        tabIndex={0}
        onClick={openPopover}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPopover();
          }
        }}
      >
        {children}
      </motion.div>
    );
  },
);
PopoverTrigger.displayName = 'PopoverTrigger';

/** Texte du déclencheur qui fusionne (layoutId) avec le label du panneau. */
const PopoverTriggerLabel = React.forwardRef<HTMLSpanElement, { children: React.ReactNode; className?: string }>(
  ({ children, className }, ref) => {
    const { uniqueId } = usePopover();

    return (
      <motion.span ref={ref} layoutId={`popover-label-${uniqueId}`} className={className}>
        {children}
      </motion.span>
    );
  },
);
PopoverTriggerLabel.displayName = 'PopoverTriggerLabel';

interface PopoverContentProps {
  children: React.ReactNode;
  className?: string;
}

const VIEWPORT_MARGIN = 8;

const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(({ children, className }, ref) => {
  const { isOpen, closePopover, uniqueId, triggerRef } = usePopover();
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<{ top: number; left: number; maxHeight: number } | null>(null);

  // Le panneau est portalé dans l'enveloppe modale du shell (z-index élevé) :
  // on mesure le déclencheur pour le repositionner en `fixed` sous lui, puis on
  // l'ajuste au viewport — bascule au-dessus du déclencheur si la place manque,
  // recentrage horizontal et hauteur plafonnée (scroll interne si besoin).
  // La position n'est jamais réinitialisée à la fermeture : elle sert encore
  // à l'animation de sortie (le panneau reste monté le temps de l'exit).
  const updatePosition = React.useCallback(() => {
    const triggerRect = triggerRef.current?.getBoundingClientRect();
    const contentEl = contentRef.current;
    if (!triggerRect || !contentEl) return;
    const { innerWidth, innerHeight } = window;
    const maxHeight = innerHeight - VIEWPORT_MARGIN * 2;
    const width = contentEl.offsetWidth;
    const height = Math.min(contentEl.offsetHeight, maxHeight);

    const belowTop = triggerRect.bottom + VIEWPORT_MARGIN;
    const fitsBelow = belowTop + height <= innerHeight - VIEWPORT_MARGIN;
    const aboveTop = triggerRect.top - VIEWPORT_MARGIN - height;
    let top: number;
    if (fitsBelow) {
      top = belowTop;
    } else if (aboveTop >= VIEWPORT_MARGIN) {
      top = aboveTop;
    } else {
      // Ni dessous ni dessus : on plaque en haut du viewport, hauteur plafonnée.
      top = VIEWPORT_MARGIN;
    }

    let left = triggerRect.left;
    if (left + width > innerWidth - VIEWPORT_MARGIN) left = innerWidth - width - VIEWPORT_MARGIN;
    left = Math.max(VIEWPORT_MARGIN, left);

    setPosition({ top, left, maxHeight });
  }, [triggerRef]);

  React.useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (contentRef.current && !contentRef.current.contains(event.target as Node)) {
        closePopover();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closePopover]);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePopover();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closePopover]);

  return (
    <OverlayPortal container=".egen-modals-container">
      <AnimatePresence>
        {isOpen ? (
          <motion.div
            ref={contentRef}
            layoutId={`popover-${uniqueId}`}
            className={cx(
              'fixed z-50 min-w-[200px] overflow-y-auto rounded-md border border-border/60 bg-transparent text-foreground shadow-lg outline-none backdrop-blur-xl',
              className,
            )}
            style={
              position
                ? { top: position.top, left: position.left, maxHeight: position.maxHeight }
                : { top: 0, left: 0, maxHeight: '100vh', visibility: 'hidden' }
            }
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </OverlayPortal>
  );
});
PopoverContent.displayName = 'PopoverContent';

interface PopoverHeaderProps {
  children: React.ReactNode;
  className?: string;
}

const PopoverHeader = React.forwardRef<HTMLDivElement, PopoverHeaderProps>(({ children, className }, ref) => {
  return (
    <div ref={ref} className={cx('border-b px-4 py-2.5 font-medium text-foreground/90', className)}>
      {children}
    </div>
  );
});
PopoverHeader.displayName = 'PopoverHeader';

interface PopoverBodyProps {
  children: React.ReactNode;
  className?: string;
}

const PopoverBody = React.forwardRef<HTMLDivElement, PopoverBodyProps>(({ children, className }, ref) => {
  return (
    <div ref={ref} className={cx('p-4', className)}>
      {children}
    </div>
  );
});
PopoverBody.displayName = 'PopoverBody';

interface PopoverFooterProps {
  children: React.ReactNode;
  className?: string;
}

const PopoverFooter = React.forwardRef<HTMLDivElement, PopoverFooterProps>(({ children, className }, ref) => {
  return (
    <div
      ref={ref}
      key="close"
      className={cx('flex items-center justify-between border-t bg-muted/50 px-4 py-3', className)}
    >
      {children}
    </div>
  );
});
PopoverFooter.displayName = 'PopoverFooter';

interface PopoverCloseButtonProps {
  className?: string;
}

const PopoverCloseButton = React.forwardRef<HTMLButtonElement, PopoverCloseButtonProps>(({ className }, ref) => {
  const { closePopover } = usePopover();

  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      size="icon"
      className={cx('h-8 w-8', className)}
      onClick={closePopover}
      aria-label="Close popover"
    >
      <X className="h-4 w-4" />
    </Button>
  );
});
PopoverCloseButton.displayName = 'PopoverCloseButton';

/** Libellé du panneau : reprend le layoutId du label du déclencheur (morph du texte). */
const PopoverLabel = React.forwardRef<HTMLSpanElement, { children: React.ReactNode; className?: string }>(
  ({ children, className }, ref) => {
    const { uniqueId } = usePopover();

    return (
      <motion.span
        ref={ref}
        layoutId={`popover-label-${uniqueId}`}
        aria-hidden="true"
        className={cx('select-none text-sm', className)}
      >
        {children}
      </motion.span>
    );
  },
);
PopoverLabel.displayName = 'PopoverLabel';

interface PopoverButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

const PopoverButton = React.forwardRef<HTMLButtonElement, PopoverButtonProps>(
  ({ children, onClick, className }, ref) => {
    return (
      <Button
        ref={ref}
        variant="ghost"
        className={cx('w-full justify-start gap-2 px-4 py-2 font-normal', className)}
        onClick={onClick}
      >
        {children}
      </Button>
    );
  },
);
PopoverButton.displayName = 'PopoverButton';

export {
  PopoverRoot,
  PopoverTrigger,
  PopoverTriggerLabel,
  PopoverContent,
  PopoverHeader,
  PopoverLabel,
  PopoverBody,
  PopoverFooter,
  PopoverCloseButton,
  PopoverButton,
};
