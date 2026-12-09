import { afterEach, describe, expect, it, vi } from 'vitest';

const provide = vi.fn();
vi.mock('@egen-civitas/esm-framework/src/internal', () => ({ provide, interpolateUrl: (url: string) => url }));

const { createConfigLoader } = await import('./configs.js');

describe('createConfigLoader', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fournit les configurations dans l’ordre déclaré, `{}` pour un fichier illisible', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url === 'ko.json' ? Promise.reject(new Error('404')) : Promise.resolve({ json: () => ({ a: 1 }) }),
      ),
    );

    await createConfigLoader(['ok.json', 'ko.json'])();

    expect(provide.mock.calls).toEqual([
      [{ a: 1 }, 'ok.json'],
      [{}, 'ko.json'],
    ]);
  });
});
