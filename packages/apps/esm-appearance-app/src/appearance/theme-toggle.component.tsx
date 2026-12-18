import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Palette } from 'lucide-react';
import { getThemeMode, setThemeMode, type ThemeMode } from '@egen-civitas/esm-theme';
import { OverlayPortal, StaggeredDropdown } from '@egen/ui-kit';
import { Card } from '@egen/ui-kit/components/ui/card';
import { OptionButton } from './option-button.component';
import ThemePanel from './theme-panel.component';

/** Props transmises par la TopBar à ses extensions : acceptées pour compatibilité, non utilisées. */
interface TopBarState {
  isActivePanel?: (panelId: string) => boolean;
  togglePanel?: (panelId: string) => void;
  isDesktop?: boolean;
}

/** Identifiant du panneau auprès de la TopBar (ouverture exclusive avec les autres panneaux). */
const PANEL_ID = 'themePanel';

/** Durée d'appui long (ms) avant l'ouverture du panneau d'apparence. */
const LONG_PRESS_MS = 1000;

const currentMode = (): ThemeMode => {
  const mode = getThemeMode();
  if (mode) return mode;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

/**
 * Bouton « Apparence » de la TopBar :
 * - clic simple → bascule clair/sombre directe ;
 * - appui long (1 s) → panneau d'apparence (tokens + surcharge JSON), affiché
 *   sous le bouton via `StaggeredDropdown` comme les panneaux du lanceur et du
 *   menu utilisateur.
 * Toujours affiché — contrôle permanent (`persistent` dans routes.json).
 */
const ThemeToggle: React.FC<TopBarState> = ({ isActivePanel, togglePanel }) => {
  const { t } = useTranslation();
  const [localOpen, setLocalOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressedRef = useRef(false);

  const open = isActivePanel ? isActivePanel(PANEL_ID) : localOpen;
  const openPanel = () => {
    if (togglePanel) {
      if (!open) togglePanel(PANEL_ID);
    } else {
      setLocalOpen(true);
    }
  };

  const closePanel = () => {
    if (togglePanel) {
      if (open) togglePanel(PANEL_ID);
    } else {
      setLocalOpen(false);
    }
  };

  const startPress = () => {
    longPressedRef.current = false;
    timerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      openPanel();
    }, LONG_PRESS_MS);
  };

  const endPress = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleClick = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    setThemeMode(currentMode() === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="relative flex items-center overflow-visible">
      <OptionButton
        ref={buttonRef}
        label={t('themeModalOpen', 'Apparence et thème')}
        active={open}
        onClick={handleClick}
        onMouseDown={startPress}
        onMouseUp={endPress}
        onMouseLeave={endPress}
        onTouchStart={startPress}
        onTouchEnd={endPress}
        onTouchCancel={endPress}
        icon={<Palette className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
      />{' '}
      {open && (
        <OverlayPortal container=".egen-modals-container" onClose={closePanel} anchorRef={buttonRef}>
          <StaggeredDropdown
            panelOnly
            defaultOpen
            anchorRef={buttonRef}
            renderPanel={(content: React.ReactNode) => (
              <Card
                variant="glass"
                padding="none"
                gap="none"
                className="w-[calc(100vw-16px)] sm:w-96 max-h-[80vh] overflow-y-auto"
              >
                {content}
              </Card>
            )}
          >
            <ThemePanel />
          </StaggeredDropdown>
        </OverlayPortal>
      )}
    </div>
  );
};

export default ThemeToggle;
