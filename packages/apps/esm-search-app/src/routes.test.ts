import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it('la recherche est une extension globale du slot neutre, placée dans la zone outils du niveau principal', () => {
    const [extension] = routes.extensions;
    expect(extension).toEqual(
      expect.objectContaining({
        name: 'search',
        slot: 'region-slot',
        component: 'search',
        order: 0,
      }),
    );
    expect(extension?.meta?.global).toBe(true);
    expect(extension?.meta?.region).toEqual({ parent: 'topbar.main.outils', order: 1 });
    // La sous-région partagée est déclarée par les apps : même clé → une seule région fusionnée.
    const regions = (extension?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.outils']?.parent).toBe('topbar.main');
  });
});
