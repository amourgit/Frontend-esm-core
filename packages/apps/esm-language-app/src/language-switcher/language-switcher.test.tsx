import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSession } from '@egen-civitas/esm-framework';

vi.mock('@egen-civitas/esm-framework', () => import('@egen-civitas/esm-framework/mock'));
import { FLAG_BY_LOCALE } from './locale-flags';
import LanguageSwitcher from './language-switcher.component';
// Le panneau est chargé à la demande (`lazy`) par le composant. On le précharge ici : sa transformation par Vite,
// lente à froid sur un runner chargé, est alors comptée à la collecte et non dans les 5 s du test.
import '../change-language/change-language-panel.component';

const mockUseSession = vi.mocked(useSession);

describe('LanguageSwitcher', () => {
  it('affiche le drapeau de la locale de la session', () => {
    mockUseSession.mockReturnValue({ locale: 'fr' } as never);
    render(<LanguageSwitcher />);

    expect(screen.getByRole('button', { name: /langue/i })).toHaveTextContent(FLAG_BY_LOCALE.fr);
  });

  it("retombe sur l'anglais sans session, et n'affiche pas de drapeau pour une locale inconnue", () => {
    mockUseSession.mockReturnValue(null as never);
    const { unmount } = render(<LanguageSwitcher />);
    expect(screen.getByRole('button')).toHaveTextContent(FLAG_BY_LOCALE.en);
    unmount();

    mockUseSession.mockReturnValue({ locale: 'xx' } as never);
    render(<LanguageSwitcher />);
    expect(screen.getByRole('button')).toHaveTextContent('');
  });

  it('ouvre le panneau de langue juste à côté du bouton au clic, et le referme au second clic', async () => {
    mockUseSession.mockReturnValue({ locale: 'fr', allowedLocales: ['fr', 'en'] } as never);
    render(<LanguageSwitcher />);
    expect(screen.queryByTestId('change-language-panel')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('radio', { name: /english/i })).toBeInTheDocument();

    await userEvent.click(screen.getByTitle('Changer de langue'));
    expect(screen.queryByTestId('change-language-panel')).not.toBeInTheDocument();
  });

  it("s'efface quand la recherche s'ouvre sur un écran tactile, pas sur un grand écran", () => {
    mockUseSession.mockReturnValue({ locale: 'fr' } as never);
    const { container, unmount } = render(<LanguageSwitcher searchOpen isDesktop={false} />);
    expect(container).toBeEmptyDOMElement();
    unmount();

    render(<LanguageSwitcher searchOpen isDesktop />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
