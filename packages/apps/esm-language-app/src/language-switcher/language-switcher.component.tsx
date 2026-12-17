import React, { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@egen-civitas/esm-framework';
import { ChangeLanguageDropdown } from '../change-language/change-language-dropdown.component';
import { FLAG_BY_LOCALE } from './locale-flags';
import { OptionButton } from './option-button.component';

// =============================================================================
//  BOUTON DE LANGUE — extension de la TopBar
//
//  Affiche le drapeau de la locale de la session et ouvre, juste en dessous, le panneau de langue (voir
//  change-language/), comme les panneaux du profil et du lanceur. La TopBar lui
//  passe un `state` (reçu ici comme props) : recherche ouverte, type d'écran. Sur écran tactile, la place revient à la
//  recherche quand elle s'ouvre.
// =============================================================================

/** Identifiant du panneau auprès de la TopBar (ouverture exclusive avec les autres panneaux). */
const PANEL_ID = 'languagePanel';

interface TopBarState {
  isActivePanel?: (panelId: string) => boolean;
  togglePanel?: (panelId: string) => void;
  searchOpen?: boolean;
  isDesktop?: boolean;
  isMobile?: boolean;
}

const LanguageSwitcher: React.FC<TopBarState> = ({ isActivePanel, togglePanel, searchOpen, isDesktop, isMobile }) => {
  const { t } = useTranslation();
  const session = useSession();
  const locale = session?.locale ?? 'en';
  const flag = useMemo(() => FLAG_BY_LOCALE[locale] ?? '', [locale]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [localOpen, setLocalOpen] = useState(false);
  const open = isActivePanel ? isActivePanel(PANEL_ID) : localOpen;
  const toggle = () => (togglePanel ? togglePanel(PANEL_ID) : setLocalOpen((value) => !value));
  const close = () => (togglePanel ? open && togglePanel(PANEL_ID) : setLocalOpen(false));

  if (isMobile) return null;
  if (searchOpen && isDesktop === false) return null;

  return (
    <div className="relative flex items-center overflow-visible">
      <OptionButton
        label={t('changeLanguage', 'Changer de langue')}
        ref={buttonRef}
        active={open}
        onClick={toggle}
        icon={
          <span className="text-[1.05rem] leading-none" aria-hidden="true">
            {flag}
          </span>
        }
      />
      {open && <ChangeLanguageDropdown anchorRef={buttonRef} onClose={close} />}
    </div>
  );
};

export default LanguageSwitcher;
