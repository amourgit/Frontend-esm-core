import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { getTheme, getThemeMode, toggleThemeMode, type ThemeMode } from '@egen-civitas/esm-theme';
import { OptionButton } from './option-button.component';

/**
 * Bascule clair/sombre branchée sur le runtime de thème EGEN
 * (`@egen-civitas/esm-theme`). Réactive via `getTheme().subscribe`.
 * Toujours affichée : le basculeur de thème est un contrôle permanent de la
 * TopBar (déclaré `persistent` dans routes.json pour survivre à la recherche
 * mobile), et ne dépend d'aucune prop d'état pour être rendu.
 */
/** Props transmises par la TopBar à ses extensions : acceptées pour compatibilité, non utilisées. */
interface TopBarState {
  isDesktop?: boolean;
}

const initialMode = (): ThemeMode => {
  const mode = getThemeMode();
  if (mode) return mode;
  // Runtime pas encore prêt (ou version de shell sans initialisation partagée) :
  // on lit la classe `dark` réellement posée sur <html> — l'icône est correcte
  // dès le premier rendu, sans attendre la souscription.
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

const ThemeToggle: React.FC<TopBarState> = () => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = getTheme().subscribe((e) => {
        if (e.type === 'mode') setMode(e.mode);
      });
    } catch {
      // Thème pas encore initialisé (ex. rendu isolé en test) — état initial conservé.
    }
    return () => unsubscribe?.();
  }, []);

  const isDark = mode === 'dark';

  return (
    <div className="relative flex items-center overflow-visible">
      <OptionButton
        label={isDark ? t('switchToLightMode', 'Passer en mode clair') : t('switchToDarkMode', 'Passer en mode sombre')}
        onClick={() => toggleThemeMode()}
        icon={isDark ? <Sun className="w-4 h-4 sm:w-4.5 sm:h-4.5" /> : <Moon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />}
      />
    </div>
  );
};

export default ThemeToggle;
