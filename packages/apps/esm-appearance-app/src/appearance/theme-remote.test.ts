import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchThemeJson, ThemeFetchError } from './theme-remote';

const okJson = (data: unknown) => ({ ok: true, json: () => Promise.resolve(data) }) as Response;

const ko = () => Promise.reject(new TypeError('Failed to fetch'));

describe('fetchThemeJson', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('retourne le JSON quand le fetch direct réussit (CDN compatible CORS)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson({ light: { primary: '#fff' } })));

    await expect(fetchThemeJson('https://cdn.jsdelivr.net/gh/x/y/theme.json')).resolves.toEqual({
      light: { primary: '#fff' },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith('https://cdn.jsdelivr.net/gh/x/y/theme.json');
  });

  it('bascule sur un proxy CORS quand le fetch direct échoue', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation((target: string) =>
          Promise.resolve(
            target.startsWith('https://api.allorigins.win/')
              ? okJson({ dark: { primary: '#000' } })
              : Promise.reject(new TypeError('Failed to fetch')),
          ),
        ),
    );

    await expect(fetchThemeJson('https://example.com/theme.json')).resolves.toEqual({
      dark: { primary: '#000' },
    });
  });

  it('essaie tous les proxies puis lève ThemeFetchError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(ko));

    await expect(fetchThemeJson('https://example.com/theme.json')).rejects.toBeInstanceOf(ThemeFetchError);
    // 1 direct + 3 proxies
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('traite une réponse HTTP non-OK comme un échec et tente les proxies', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation((target: string) =>
          target === 'https://example.com/missing.json'
            ? Promise.resolve({ ok: false, status: 404 } as Response)
            : Promise.resolve(okJson({ tokens: {} })),
        ),
    );

    await expect(fetchThemeJson('https://example.com/missing.json')).resolves.toEqual({ tokens: {} });
  });
});
