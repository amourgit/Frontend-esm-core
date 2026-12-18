import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it("la recherche est une extension globale du slot neutre de la TopBar, à droite, sans emplacement imposé", () => {
    expect(routes.extensions).toEqual([
      expect.objectContaining({
        name: 'search',
        slot: 'region-slot',
        component: 'search',
        order: 0,
        meta: { global: true },
      }),
    ]);
  });
});
