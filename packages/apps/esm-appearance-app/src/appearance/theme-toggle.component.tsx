import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Palette } from 'lucide-react';
import { getThemeMode, setThemeMode, type ThemeMode } from '@egen-civitas/esm-theme';
import { OptionButton } from './option-button.component';
import ThemeModal from './theme-modal.component';

/** Props transmises par la TopBar à ses extensions : acceptées pour compatibilité, non utilisées. */
interface TopBarState {
  isDesktop?: boolean;
}

/** Durée d'appui long (ms) avant l'ouverture du modal d'apparence. */
const LONG_PRESS_MS = 3000;

const currentMode = (): ThemeMode => {
  const mode = getThemeMode();
  if (mode) return mode;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

/**
 * Bouton « Apparence » de la TopBar :
 * - clic simple → bascule clair/sombre directe ;
 * - appui long (3 s) → modal d'apparence (tokens + surcharge JSON).
 * Toujours affiché — contrôle permanent (`persistent` dans routes.json).
 */
const ThemeToggle: React.FC<TopBarState> = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressedRef = useRef(false);

  const startPress = () => {
    longPressedRef.current = false;
    timerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      setOpen(true);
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
        label={t('themeModalOpen', 'Apparence et thème')}
        onClick={handleClick}
        onMouseDown={startPress}
        onMouseUp={endPress}
        onMouseLeave={endPress}
        onTouchStart={startPress}
        onTouchEnd={endPress}
        onTouchCancel={endPress}
        icon={<Palette className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
      />
      <ThemeModal open={open} onOpenChange={setOpen} />
    </div>
  );
};

export default ThemeToggle;
