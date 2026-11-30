import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  const extension = (name: string) => routes.extensions.find((e) => e.name === name);

  it('le logo est une extension globale du slot neutre de la TopBar, à gauche, niveau principal', () => {
    expect(extension('brand-logo')).toEqual(
      expect.objectContaining({
        slot: 'topbar-slot',
        component: 'brandLogo',
        meta: { global: true, topbar: { level: 'main', rank: 10, region: 'left', order: 0 } },
      }),
    );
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
