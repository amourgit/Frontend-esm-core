import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  const extension = (name: string) => routes.extensions.find((e) => e.name === name);

  it('le logo est une extension globale du slot neutre, placée dans la zone marque du niveau principal', () => {
    const logo = extension('brand-logo');
    expect(logo).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'brandLogo',
      }),
    );
    expect(logo?.meta?.global).toBe(true);
    expect(logo?.meta?.region).toEqual({ parent: 'topbar.main.marque', order: 0 });
    // La sous-région « marque » est déclarée par l'app : même clé → une seule région fusionnée.
    const regions = (logo?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.marque']?.parent).toBe('topbar.main');
  });

  it("l'écran de chargement est une extension globale du slot du shell, en ligne comme hors ligne", () => {
    expect(extension('loading-screen')).toEqual(
      expect.objectContaining({
        slot: 'loading-screen-slot',
        component: 'loadingScreen',
        online: true,
        offline: true,
        meta: { global: true },
      }),
    );
  });

  it('chaque composant déclaré est exporté par `index.ts`', () => {
    const index = readFileSync(join(process.cwd(), 'src', 'index.ts'), 'utf-8');
    for (const { component } of routes.extensions) expect(index).toContain(`export const ${component} =`);
  });
});
