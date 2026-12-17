import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { capitalize } from 'lodash-es';
import { ChevronRightIcon, TranslateIcon } from '@egen/ui-kit/internal';
import { useSession } from '@egen-civitas/esm-framework';
import { PanelItem } from '@egen/ui-kit';
import { ChangeLanguageDropdown } from './change-language-dropdown.component';

/**
 * Normalizes an Egen locale string to a valid BCP 47 language tag.
 * Egen stores locales with underscores (e.g. "en_GB", "fr_FR") but the
 * Web Intl API requires hyphens (e.g. "en-GB", "fr-FR"). Passing an underscore
 * form directly to `new Intl.DisplayNames(...)` throws a RangeError.
 */
function toBCP47(locale: string): string {
  return locale.replace(/_/g, '-');
}

/** Option « Langue » du panneau utilisateur (slot `user-panel-slot`) : valeur courante + panneau de changement, ouvert juste en dessous. */
function ChangeLanguageLink() {
  const { t } = useTranslation();
  const session = useSession();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const rawLocale = session?.locale;
  const bcp47Locale = rawLocale ? toBCP47(rawLocale) : 'en';

  let displayName: string;
  try {
    displayName = capitalize(new Intl.DisplayNames([bcp47Locale], { type: 'language' }).of(bcp47Locale) ?? bcp47Locale);
  } catch {
    // Fallback: show the raw locale string if Intl still rejects it
    displayName = rawLocale ?? 'en';
  }

  return (
    <div ref={anchorRef}>
      <PanelItem
        aria-label={t('changeLanguage', 'Change language')}
        icon={TranslateIcon}
        label={t('changeLanguage', 'Change language')}
        value={displayName}
        onSelect={() => setOpen((value) => !value)}
        trailing={<ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />}
      />
      {open && <ChangeLanguageDropdown anchorRef={anchorRef} onClose={() => setOpen(false)} />}
    </div>
  );
}

export default ChangeLanguageLink;
