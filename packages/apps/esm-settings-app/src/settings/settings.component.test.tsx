import React from 'react';
import '@testing-library/jest-dom/vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { toggleThemeMode } from '@egen-civitas/esm-theme';
import SettingsPanel from './settings-panel.component';
import AppearanceSection from './appearance-section.component';
import LanguageSection from './language-section.component';

vi.mock('@egen-civitas/esm-framework', () => ({
  ExtensionSlot: ({ name }: { name: string }) => <div data-testid={`slot-${name}`} />,
  useSession: () => ({ locale: 'fr' }),
}));
vi.mock('@egen-civitas/esm-theme', () => ({
  getThemeMode: () => 'dark',
  getTheme: () => ({ subscribe: () => () => undefined }),
  toggleThemeMode: vi.fn(),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }),
}));

describe('Panneau Paramètres', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('héberge les sections injectées dans global-settings-slot', () => {
    render(<SettingsPanel />);
    expect(screen.getByTestId('slot-global-settings-slot')).toBeInTheDocument();
  });

  it('Apparence : bascule le thème seulement si le mode choisi diffère du mode courant', () => {
    render(<AppearanceSection />);
    fireEvent.click(screen.getByRole('button', { name: 'Sombre' }));
    expect(toggleThemeMode).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Clair' }));
    expect(toggleThemeMode).toHaveBeenCalledTimes(1);
  });

  it('Langue : ouvre le panneau de langue sous le bouton, et le referme au clic ailleurs', () => {
    render(<LanguageSection />);
    expect(screen.getByText('FR')).toBeInTheDocument();
    expect(screen.queryByTestId('slot-language-panel-slot')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Changer de langue/ }));
    expect(screen.getByTestId('slot-language-panel-slot')).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId('slot-language-panel-slot')).not.toBeInTheDocument();
  });
});
