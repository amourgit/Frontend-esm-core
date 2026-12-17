import React from 'react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import { showSnackbar } from '@egen/ui-kit/internal';
import { type LoggedInUser, type Session, useSession } from '@egen-civitas/esm-framework';
import ChangeLanguagePanel from './change-language-panel.component';

const mockUser = {
  uuid: 'uuid',
  userProperties: {
    defaultLocale: 'fr',
  },
};

const mockUpdateUserProperties = vi.fn((...args) => Promise.resolve());
const mockUpdateSessionLocale = vi.fn((...args) => Promise.resolve());

vi.mock('@egen-civitas/esm-framework', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const actual = await importOriginal<typeof import('@egen-civitas/esm-framework')>();
  return {
    ...actual,
    useSession: vi.fn(),
  };
});

vi.mock('@egen/ui-kit/internal', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const actual = await importOriginal<typeof import('@egen/ui-kit/internal')>();
  return {
    ...actual,
    showSnackbar: vi.fn(),
  };
});

vi.mock('./change-language.resource', () => ({
  updateUserProperties: (...args) => mockUpdateUserProperties(...args),
  updateSessionLocale: (...args) => mockUpdateSessionLocale(...args),
}));

const mockUseSession = vi.mocked(useSession);
const mockShowSnackbar = vi.mocked(showSnackbar);

describe(`Change Language Panel`, () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({
      authenticated: true,
      user: mockUser as unknown as LoggedInUser,
      allowedLocales: ['en', 'fr', 'it', 'pt'],
      locale: 'fr',
    } as Session);
  });

  it('should correctly displays all allowed locales', () => {
    render(<ChangeLanguagePanel close={vi.fn()} />);

    expect(screen.getByRole('radio', { name: /english/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /français/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /italiano/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /português/i })).toBeInTheDocument();
  });

  it('should close the panel when the cancel button is clicked', async () => {
    const user = userEvent.setup();
    const mockClose = vi.fn();

    render(<ChangeLanguagePanel close={mockClose} />);

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(mockClose).toHaveBeenCalled();
  });

  it('should change user locale when the submit button is clicked', async () => {
    const user = userEvent.setup();

    render(<ChangeLanguagePanel close={vi.fn()} />);

    expect(screen.getByRole('radio', { name: /français/i })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: /english/i }));
    await user.click(screen.getByRole('button', { name: /change/i }));

    expect(mockUpdateUserProperties).toHaveBeenCalledWith(mockUser.uuid, { defaultLocale: 'en' }, expect.anything());
  });

  it('should show a loading indicator in the submit button while language change is in progress', async () => {
    const user = userEvent.setup();
    mockUpdateUserProperties.mockImplementation(() => new Promise(() => {}));

    render(<ChangeLanguagePanel close={vi.fn()} />);

    await user.click(screen.getByRole('radio', { name: /english/i }));
    await user.click(screen.getByRole('button', { name: /change/i }));

    expect(screen.getByText(/changing language.../i)).toBeInTheDocument();
  });

  it('should display the "Save as my default language" checkbox checked by default', () => {
    render(<ChangeLanguagePanel close={vi.fn()} />);

    const checkbox = screen.getByRole('checkbox', { name: /Save as my default language/i });
    expect(checkbox).toBeChecked();
  });

  it('should call updateSessionLocale when checkbox is unchecked and user changes locale', async () => {
    const user = userEvent.setup();

    render(<ChangeLanguagePanel close={vi.fn()} />);

    // Uncheck the checkbox to only update session locale
    const checkbox = screen.getByRole('checkbox', { name: /Save as my default language/i });
    await user.click(checkbox);

    // Change locale
    await user.click(screen.getByRole('radio', { name: /english/i }));
    await user.click(screen.getByRole('button', { name: /change/i }));

    expect(mockUpdateSessionLocale).toHaveBeenCalledWith('en', expect.anything());
    expect(mockUpdateUserProperties).not.toHaveBeenCalled();
  });

  it('should disable submit button when selected locale is same as current locale', () => {
    render(<ChangeLanguagePanel close={vi.fn()} />);

    const submitButton = screen.getByRole('button', { name: /change/i });
    expect(submitButton).toBeDisabled();
  });

  it('should use the session-only endpoint when the default-language checkbox is unchecked', async () => {
    const user = userEvent.setup();
    mockUpdateUserProperties.mockClear();
    mockUpdateSessionLocale.mockClear();

    render(<ChangeLanguagePanel close={vi.fn()} />);

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('radio', { name: /english/i }));
    await user.click(screen.getByRole('button', { name: /change/i }));

    expect(mockUpdateSessionLocale).toHaveBeenCalledWith('en', expect.anything());
    expect(mockUpdateUserProperties).not.toHaveBeenCalled();
  });

  it('should stop loading and report the error when the language change fails', async () => {
    const user = userEvent.setup();
    mockShowSnackbar.mockClear();
    mockUpdateUserProperties.mockReset();
    mockUpdateUserProperties.mockRejectedValueOnce(new Error('Network down'));

    render(<ChangeLanguagePanel close={vi.fn()} />);

    await user.click(screen.getByRole('radio', { name: /english/i }));
    await user.click(screen.getByRole('button', { name: /change/i }));

    // Avant le correctif, le bouton restait indéfiniment sur « Changing language... » sans aucun message.
    expect(await screen.findByRole('button', { name: /^change$/i })).toBeEnabled();
    expect(screen.queryByText(/changing language.../i)).not.toBeInTheDocument();
    expect(mockShowSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'error', subtitle: 'Network down' }));
  });

  it('affiche le drapeau du pays devant le nom de chaque langue', () => {
    render(<ChangeLanguagePanel close={vi.fn()} />);

    expect(screen.getByRole('radio', { name: /english/i }).closest('div')).toHaveTextContent('🇬🇧');
    expect(screen.getByRole('radio', { name: /français|french/i }).closest('div')).toHaveTextContent('🇫🇷');
  });
});
