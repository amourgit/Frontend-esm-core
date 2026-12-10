'use client';

import React, {
  useState,
  useRef,
  useEffect,
  useId,
  useMemo,
  useCallback,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import { motion } from 'motion/react';
import { cn } from '../utils/cn';
import { X } from 'lucide-react';
import { Button } from '@egen-civitas/ui-kit/components/ui/button';
import { Input } from '@egen-civitas/ui-kit/components/ui/input';

// =============================================================================
//  GooeyInput — champ de recherche de la TopBar (app esm-search-app)
//
//  Animations d'origine conservées : spring de largeur (capsule effondrée →
//  étendue), morph `layoutId` de l'icône loupe entre la capsule et la bulle
//  détachée, bulle qui se détache à l'ouverture.
//
//  Surface et contrôles : `Input` et `Button` « verre dépoli » de @egen-civitas/ui-kit
//  — couleurs 100 % tokens du thème, héritées automatiquement (clair/sombre,
//  surcharges runtime). La couche gooey SVG d'origine est retirée : le verre
//  ui-kit la remplace.
// =============================================================================

function SearchIcon({ layoutId, className }: { layoutId: string; className?: string }) {
  return (
    <motion.svg
      layoutId={layoutId}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      className={cn('shrink-0', className)}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </motion.svg>
  );
}

const transition = {
  duration: 0.4,
  type: 'spring' as const,
  bounce: 0.25,
};

const iconBubbleVariants = {
  collapsed: { scale: 0, opacity: 0 },
  expanded: { scale: 1, opacity: 1 },
};

export interface GooeyInputClassNames {
  root?: string;
  filterWrap?: string;
  buttonRow?: string;
  trigger?: string;
  input?: string;
  bubble?: string;
  bubbleSurface?: string;
}

export interface GooeyInputProps {
  placeholder?: string;
  className?: string;
  classNames?: GooeyInputClassNames;
  /** Collapsed control width in px */
  collapsedWidth?: number;
  /** Expanded control width in px */
  expandedWidth?: number;
  /** Horizontal offset when expanded (px), aligns detached bubble */
  expandedOffset?: number;
  /** @deprecated gooey SVG filter removed — prop kept for API compatibility. */
  gooeyBlur?: number;
  value?: string;
  defaultValue?: string;
  expanded?: boolean;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onSubmit?: (value: string) => void;
  onClick?: () => void;
  disabled?: boolean;
}

export function GooeyInput({
  placeholder = 'Rechercher...',
  className,
  classNames,
  collapsedWidth = 115,
  expandedWidth = 220,
  expandedOffset = 40,
  value: valueProp,
  defaultValue = '',
  expanded: expandedProp,
  onValueChange,
  onOpenChange,
  onKeyDown,
  onSubmit,
  onClick,
  disabled = false,
}: GooeyInputProps) {
  const reactId = useId();
  const safeId = reactId.replace(/:/g, '');
  const iconLayoutId = `gooey-input-icon-${safeId}`;

  const inputRef = useRef<HTMLInputElement>(null);
  const prevExpandedRef = useRef(false);
  const [internalExpanded, setInternalExpanded] = useState(false);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      setWindowWidth(w);
      setIsSmallScreen(w < 640);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isControlledExpanded = expandedProp !== undefined;
  const isExpanded = isControlledExpanded ? expandedProp : internalExpanded;

  const isControlled = valueProp !== undefined;
  const searchText = isControlled ? valueProp : uncontrolledValue;

  const setSearchText = useCallback(
    (next: string) => {
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const setExpanded = useCallback(
    (next: boolean) => {
      if (!isControlledExpanded) {
        setInternalExpanded(next);
      }
      onOpenChange?.(next);
    },
    [isControlledExpanded, onOpenChange],
  );

  useEffect(() => {
    if (isExpanded) {
      inputRef.current?.focus();
    } else if (prevExpandedRef.current) {
      setSearchText('');
    }
    prevExpandedRef.current = isExpanded;
  }, [isExpanded, setSearchText]);

  const isMobileOrTablet = windowWidth < 1024;
  const effectiveCollapsedWidth = isSmallScreen ? 34 : collapsedWidth;
  const effectiveExpandedWidth = isSmallScreen
    ? Math.max(120, Math.min(195, windowWidth - 110))
    : isMobileOrTablet
      ? Math.min(300, windowWidth - 140)
      : expandedWidth;
  const effectiveOffset = isSmallScreen ? 34 : expandedOffset;

  const buttonVariants = useMemo(
    () => ({
      collapsed: { width: effectiveCollapsedWidth, marginLeft: 0 },
      expanded: { width: effectiveExpandedWidth, marginLeft: effectiveOffset },
    }),
    [effectiveCollapsedWidth, effectiveExpandedWidth, effectiveOffset],
  );

  const handleExpand = useCallback(() => {
    if (!disabled) {
      setExpanded(true);
      onClick?.();
    }
  }, [disabled, setExpanded, onClick]);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      setSearchText(e.target.value);
    },
    [setSearchText],
  );

  const handleBlur = useCallback(() => {
    if (!searchText) setExpanded(false);
  }, [searchText, setExpanded]);

  const handleKeyDownInternal = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        onSubmit?.(searchText);
      } else if (e.key === 'Escape') {
        setExpanded(false);
      }
      onKeyDown?.(e);
    },
    [onSubmit, searchText, setExpanded, onKeyDown],
  );

  const handleBubbleClick = useCallback(() => {
    if (searchText.trim()) {
      onSubmit?.(searchText);
    } else {
      inputRef.current?.focus();
    }
  }, [searchText, onSubmit]);

  const handleClear = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      if (searchText) {
        setSearchText('');
        inputRef.current?.focus();
      } else {
        setExpanded(false);
      }
    },
    [searchText, setSearchText, setExpanded],
  );

  return (
    <div
      className={cn(
        'relative flex items-center justify-center select-none overflow-visible',
        className,
        classNames?.root,
      )}
    >
      {/* Contenu interactif — Input et Button « verre dépoli » (@egen-civitas/ui-kit).
          Aucune dimension fixe : le Input glass et les Button définissent
          eux-mêmes leur boîte via les tokens du thème. */}
      <div className="relative flex items-center overflow-visible">
        {/* Bulle détachée : Button glass, icône animée par layoutId */}
        <motion.div
          className={cn(
            'absolute top-1/2 left-0 -translate-y-1/2 flex items-center justify-center z-10',
            classNames?.bubble,
          )}
          variants={iconBubbleVariants}
          initial="collapsed"
          animate={isExpanded ? 'expanded' : 'collapsed'}
          transition={transition}
        >
          <Button type="button" size="icon-sm" aria-label="Rechercher" title="Rechercher" onClick={handleBubbleClick}>
            <SearchIcon
              layoutId={iconLayoutId}
              className="text-(--primary) drop-shadow-[0_1px_2px_var(--shadow-color)]"
            />
          </Button>
        </motion.div>

        {/* Capsule interactive : Input glass + bouton effacer */}
        <motion.div
          className={cn('flex items-center justify-center overflow-visible', classNames?.buttonRow)}
          variants={buttonVariants}
          initial="collapsed"
          animate={isExpanded ? 'expanded' : 'collapsed'}
          transition={transition}
        >
          <div
            data-testid="gooey-input-trigger"
            onClick={handleExpand}
            className={cn('flex w-full cursor-pointer items-center gap-1.5', classNames?.trigger)}
          >
            {isSmallScreen && !isExpanded ? (
              /* Mobile replié : bouton glass compact, l'icône fait le morph layoutId */
              <Button type="button" size="icon-sm" aria-label="Rechercher" title="Rechercher" className="shrink-0">
                <SearchIcon layoutId={iconLayoutId} />
              </Button>
            ) : (
              <>
                {!isExpanded && (
                  <SearchIcon
                    layoutId={iconLayoutId}
                    className="size-3.5 text-(--primary) shrink-0 drop-shadow-[0_1px_2px_var(--shadow-color)] sm:size-4"
                  />
                )}

                <Input
                  ref={inputRef}
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={searchText}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDownInternal}
                  disabled={disabled}
                  readOnly={!isExpanded}
                  tabIndex={isExpanded ? undefined : -1}
                  placeholder={placeholder}
                  wrapperClassName="egen-glass-input-wrap--sm h-full min-w-0 flex-1"
                  className={cn(
                    '[&::-webkit-search-cancel-button]:hidden',
                    isExpanded ? 'cursor-text' : 'pointer-events-none select-none cursor-pointer',
                    classNames?.input,
                  )}
                />

                {isExpanded && (
                  <Button
                    type="button"
                    size="icon-sm"
                    onClick={handleClear}
                    className="shrink-0"
                    aria-label={searchText ? 'Effacer' : 'Fermer la recherche'}
                    title={searchText ? 'Effacer' : 'Fermer la recherche'}
                  >
                    <X />
                  </Button>
                )}
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default GooeyInput;
