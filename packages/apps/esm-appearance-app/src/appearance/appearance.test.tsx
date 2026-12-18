import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getTheme, getThemeMode, setThemeMode } from '@egen-civitas/esm-theme';
import FullscreenToggle from './fullscreen-toggle.component';
import ThemeToggle from './theme-toggle.component';

vi.mock('@egen-civitas/esm-theme', () => ({
  getTheme: vi.fn(),
  getThemeMode: vi.fn(),
  setThemeMode: vi.fn(),
  toggleThemeMode: vi.fn(),
}));

vi.mock('@egen/ui-kit', () => ({
  OverlayPortal: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  StaggeredDropdown: ({ children }: { children?: React.ReactNode }) => <div data-testid="theme-modal">{children}</div>,
}));

vi.mock('@egen/ui-kit/components/ui/card', () => ({
  Card: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('@egen/ui-kit/internal', () => ({
  applyThemeOverride: vi.fn(() => ({ ok: true, document: {} })),
  baseThemeDocument: { meta: { name: 'test-theme' }, light: {}, dark: {}, tokens: {} },
  exportActiveThemeOverride: vi.fn(),
  exportBaseThemeDocument: vi.fn(),
  getStoredThemeOverrideRaw: vi.fn(() => null),
  hasThemeOverride: vi.fn(() => false),
  mergeThemeDocuments: vi.fn((a: object, b: object) => ({ ...a, ...b })),
  resetThemeOverride: vi.fn(),
  validateThemeOverride: vi.fn(() => ({ ok: true, document: {} })),
}));

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    vi.mocked(getThemeMode).mockReturnValue('dark');
    vi.mocked(getTheme).mockReturnValue({ subscribe: vi.fn(() => () => {}) } as never);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const toggleButton = () => screen.getByRole('button', { name: /apparence/i });

  /** Appui long d'1 s : mousedown → attente → mouseup → click (comme le navigateur). */
  const longPress = () => {
    const button = toggleButton();
    fireEvent.mouseDown(button);
    act(() => void vi.advanceTimersByTime(1000));
    fireEvent.mouseUp(button);
    fireEvent.click(button);
  };

  it('bascule directement le mode clair/sombre au clic simple, sans ouvrir le modal', () => {
    render(<ThemeToggle />);

    fireEvent.click(toggleButton());
    expect(setThemeMode).toHaveBeenCalledWith('light');
    expect(screen.queryByTestId('theme-modal')).not.toBeInTheDocument();

    vi.mocked(getThemeMode).mockReturnValue('light');
    fireEvent.click(toggleButton());
    expect(setThemeMode).toHaveBeenCalledWith('dark');
  });

  it('ouvre le panneau d’apparence après un appui long d’1 s, avec bascule de mode et tokens', () => {
    render(<ThemeToggle />);

    longPress();

    expect(screen.getByTestId('theme-modal')).toBeInTheDocument();
    expect(setThemeMode).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /clair/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sombre/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/document de thème json/i)).toBeInTheDocument();
  });

  it('un appui relâché avant 1 s ne fait que basculer le mode', () => {
    render(<ThemeToggle />);

    const button = toggleButton();
    fireEvent.mouseDown(button);
    act(() => void vi.advanceTimersByTime(999));
    fireEvent.mouseUp(button);
    fireEvent.click(button);

    expect(setThemeMode).toHaveBeenCalledWith('light');
    expect(screen.queryByTestId('theme-modal')).not.toBeInTheDocument();
  });

  it("démarre en mode sombre quand le thème n'est pas initialisé, sans planter", () => {
    vi.mocked(getThemeMode).mockReturnValue(null);
    vi.mocked(getTheme).mockImplementation(() => {
      throw new Error('thème non initialisé');
    });
    document.documentElement.classList.add('dark');
    render(<ThemeToggle />);

    longPress();
    expect(screen.getByTestId('theme-modal')).toBeInTheDocument();
    document.documentElement.classList.remove('dark');
  });

  it('reste visible quelle que soit la taille d’écran : contrôle permanent de la TopBar', () => {
    render(<ThemeToggle isDesktop={false} />);
    expect(toggleButton()).toBeInTheDocument();
  });
});

describe('FullscreenToggle', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null });
    document.documentElement.requestFullscreen = vi.fn().mockResolvedValue(undefined);
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined);
  });

  it("entre en plein écran au clic quand on n'y est pas", async () => {
    render(<FullscreenToggle />);

    await userEvent.click(screen.getByRole('button', { name: /plein écran/i }));

    expect(document.documentElement.requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('quitte le plein écran au clic, et le libellé suit l’état réel du navigateur', async () => {
    render(<FullscreenToggle />);

    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: document.documentElement });
    act(() => void document.dispatchEvent(new Event('fullscreenchange')));
    await userEvent.click(screen.getByRole('button', { name: /quitter le plein écran/i }));

    expect(document.exitFullscreen).toHaveBeenCalledTimes(1);
  });

  it("s'efface sous le desktop", () => {
    const { container } = render(<FullscreenToggle isDesktop={false} />);
    expect(container).toBeEmptyDOMElement();
  });
});
