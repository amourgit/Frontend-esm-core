import React, {
  createContext,
  useContext,
  useState,
  isValidElement,
  cloneElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CardModal } from '@egen/ui-kit/internal';

/**
 * Remplaçant drop-in des primitives `Dialog` de `@egen/ui-kit` (Radix),
 * monté sur `CardModal` — la modale officielle du shell, portalée dans
 * `.egen-modals-container` pour un empilement correct au-dessus de l'app.
 *
 * API compatible avec l'usage existant :
 *   <Dialog open={open} onOpenChange={setOpen}>          // contrôlé
 *   <Dialog>                                             // non contrôlé
 *     <DialogTrigger asChild><Button>…</Button></DialogTrigger>
 *     <DialogContent className="sm:max-w-lg">
 *       <DialogHeader><DialogTitle/><DialogDescription/></DialogHeader>
 *       …
 *       <DialogFooter><DialogClose asChild><Button>…</Button></DialogClose></DialogFooter>
 *     </DialogContent>
 *   </Dialog>
 */

interface RhDialogContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const RhDialogContext = createContext<RhDialogContextValue | null>(null);

function useRhDialogContext(component: string): RhDialogContextValue {
  const ctx = useContext(RhDialogContext);
  if (!ctx) {
    throw new Error(`${component} doit être utilisé à l'intérieur de <Dialog>.`);
  }
  return ctx;
}

interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

export function Dialog({ open, defaultOpen = false, onOpenChange, children }: DialogProps) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const value: RhDialogContextValue = {
    open: isControlled ? open : innerOpen,
    setOpen: (next) => {
      if (!isControlled) setInnerOpen(next);
      onOpenChange?.(next);
    },
  };
  return <RhDialogContext.Provider value={value}>{children}</RhDialogContext.Provider>;
}

interface TriggerCloseProps {
  asChild?: boolean;
  children?: ReactNode;
  onClick?: (event: React.MouseEvent) => void;
}

export function DialogTrigger({ asChild, children, onClick, ...props }: TriggerCloseProps) {
  const { setOpen } = useRhDialogContext('DialogTrigger');
  const handleOpen = () => setOpen(true);
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ onClick?: (event: React.MouseEvent) => void }>;
    return cloneElement(child, {
      onClick: (event: React.MouseEvent) => {
        child.props.onClick?.(event);
        if (!event.defaultPrevented) handleOpen();
      },
    });
  }
  return (
    <button type="button" onClick={(event) => { onClick?.(event); handleOpen(); }} {...props}>
      {children}
    </button>
  );
}

interface DialogContentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'draggable'> {
  children?: ReactNode;
}

export function DialogContent({ className, children, ...props }: DialogContentProps) {
  const { open, setOpen } = useRhDialogContext('DialogContent');
  return (
    <CardModal
      container=".egen-modals-container"
      open={open}
      onOpenChange={setOpen}
      cardVariant="default"
      animation="scale"
      className={['w-full', className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </CardModal>
  );
}

export function DialogClose({ asChild, children, onClick, ...props }: TriggerCloseProps) {
  const { setOpen } = useRhDialogContext('DialogClose');
  const handleClose = () => setOpen(false);
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ onClick?: (event: React.MouseEvent) => void }>;
    return cloneElement(child, {
      onClick: (event: React.MouseEvent) => {
        child.props.onClick?.(event);
        if (!event.defaultPrevented) handleClose();
      },
    });
  }
  return (
    <button type="button" onClick={(event) => { onClick?.(event); handleClose(); }} {...props}>
      {children}
    </button>
  );
}

export function DialogHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={['flex flex-col gap-2 text-center sm:text-left', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
}

export function DialogFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={['flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  );
}

export function DialogTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2 className={['text-lg font-semibold leading-none tracking-tight', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </h2>
  );
}

export function DialogDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={['text-sm text-muted-foreground', className].filter(Boolean).join(' ')} {...props}>
      {children}
    </p>
  );
}
