import React from 'react';
import { ChangeLanguageDropdown } from './change-language-dropdown.component';

interface LanguagePanelState {
  /** Élément auquel le panneau s'accroche. */
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}

/**
 * Panneau de langue offert aux autres apps (slot `language-panel-slot`) : une app ne peut pas importer celle-ci, elle
 * affiche le slot en lui donnant l'élément d'ancrage. Même panneau que celui de la TopBar et du menu du profil.
 */
export default function LanguagePanelExtension({ anchorRef, onClose }: LanguagePanelState) {
  return <ChangeLanguageDropdown anchorRef={anchorRef} onClose={onClose} />;
}
