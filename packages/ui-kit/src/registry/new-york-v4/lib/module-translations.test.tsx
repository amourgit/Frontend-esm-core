import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-translations', () => ({ translateFrom: vi.fn() }));
import { useModuleTranslations } from './module-translations';

type Listener = () => void;
function fakeI18n(loaded: string[] = []) {
  const listeners = new Map<string, Set<Listener>>();
  const i18n = {
    on: vi.fn(
      (event: string, fn: Listener) =>
        void (listeners.get(event) ?? listeners.set(event, new Set()).get(event)!).add(fn),
    ),
    off: vi.fn((event: string, fn: Listener) => void listeners.get(event)?.delete(fn)),
    hasLoadedNamespace: vi.fn((ns: string) => loaded.includes(ns)),
    loadNamespaces: vi.fn(() => Promise.resolve()),
    emit: (event: string) => listeners.get(event)?.forEach((fn) => fn()),
    count: (event: string) => listeners.get(event)?.size ?? 0,
  };
  window.i18next = i18n as never;
  return i18n;
}

afterEach(() => void delete (window as { i18next?: unknown }).i18next);

describe('useModuleTranslations', () => {
  it('charge seulement les espaces de noms manquants, sans doublon', async () => {
    const i18n = fakeI18n(['@egen/esm-a']);
    renderHook(() => useModuleTranslations(['@egen/esm-a', '@egen/esm-b', '@egen/esm-b', '']));
    await waitFor(() => expect(i18n.loadNamespaces).toHaveBeenCalledWith(['@egen/esm-b']));
  });

  it('refait un rendu au changement de langue puis se désabonne', async () => {
    const i18n = fakeI18n(['@egen/esm-a']);
    let passes = 0;
    const { unmount } = renderHook(() => {
      passes += 1;
      useModuleTranslations(['@egen/esm-a']);
    });
    const initialPasses = passes;
    i18n.emit('languageChanged');
    await waitFor(() => expect(passes).toBeGreaterThan(initialPasses));
    unmount();
    expect(i18n.count('languageChanged')).toBe(0);
  });

  it('attend qu’i18next soit créé par le shell, puis charge les espaces de noms', async () => {
    renderHook(() => useModuleTranslations(['@egen/esm-late']));
    const i18n = fakeI18n();
    await waitFor(() => expect(i18n.loadNamespaces).toHaveBeenCalledWith(['@egen/esm-late']));
  });

  it('ne casse rien sans i18next', () => {
    expect(() => renderHook(() => useModuleTranslations(['@egen/esm-a']))).not.toThrow();
  });
});

describe('translateModule', () => {
  it('rend toujours une chaîne : le texte déclaré tant qu’i18next ou la clé manque', async () => {
    const { translateFrom } = await import('@egen-civitas/esm-translations');
    const { translateModule } = await import('./module-translations');
    vi.mocked(translateFrom)
      .mockReturnValueOnce(undefined as never)
      .mockReturnValueOnce('' as never)
      .mockReturnValueOnce('Hello' as never);
    expect(translateModule('@egen/esm-a', 'k', 'Bonjour')).toBe('Bonjour');
    expect(translateModule('@egen/esm-a', 'k', 'Bonjour')).toBe('Bonjour');
    expect(translateModule('@egen/esm-a', 'k', 'Bonjour')).toBe('Hello');
    expect(translateModule('@egen/esm-a', undefined, 'Bonjour')).toBe('Bonjour');
  });
});
