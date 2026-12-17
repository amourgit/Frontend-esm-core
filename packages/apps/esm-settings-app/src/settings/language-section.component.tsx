import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { ExtensionSlot, useSession } from '@egen-civitas/esm-framework';
import { SettingsSection } from './settings-section.component';
import styles from './settings.module.css';

/** Slot du panneau de langue, fourni par @egen/esm-language-app (même panneau que la TopBar). */
const LANGUAGE_PANEL_SLOT = 'language-panel-slot';

// Langue : le panneau s'ouvre juste sous le bouton.
const LanguageSection: React.FC = () => {
  const { t } = useTranslation();
  const session = useSession();
  const locale = session?.locale ?? 'en';
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  // Un clic ailleurs referme le panneau.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <SettingsSection title={t('language', 'Langue')}>
      <div ref={wrapperRef}>
        <button
          ref={buttonRef}
          type="button"
          className={styles.action}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Languages size={14} aria-hidden="true" />
          <span>{t('changeLanguage', 'Changer de langue')}</span>
          <span className={styles.actionValue}>{locale.toUpperCase()}</span>
        </button>
        {open && (
          <ExtensionSlot name={LANGUAGE_PANEL_SLOT} state={{ anchorRef: buttonRef, onClose: () => setOpen(false) }} />
        )}
      </div>
    </SettingsSection>
  );
};

export default LanguageSection;
