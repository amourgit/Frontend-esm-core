import { getSyncLifecycle } from '@egen-civitas/esm-framework';
import ChangeLanguageLinkComponent from './change-language/change-language-link.extension';
import LanguagePanelComponent from './change-language/language-panel.extension';
import LanguageSwitcherComponent from './language-switcher/language-switcher.component';

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export const moduleName = '@egen/esm-language-app';

const options = {
  featureName: 'language',
  moduleName,
};

// Bouton de langue : extension posée dans l'arbre de régions (`region-slot`) (masqué tant qu'on ne le place pas à l'écran).
export const languageSwitcher = getSyncLifecycle(LanguageSwitcherComponent, options);

// Lien « Changer de langue » du menu utilisateur (slot `user-panel-slot`, alimenté par @egen/esm-user-profile-app).
export const changeLanguageLink = getSyncLifecycle(ChangeLanguageLinkComponent, options);

// Panneau de langue pour les autres apps (slot `language-panel-slot`, ex. la page Paramètres).
export const languagePanel = getSyncLifecycle(LanguagePanelComponent, options);
