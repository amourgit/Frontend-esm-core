import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  const extension = (name: string) => routes.extensions.find((e) => e.name === name);

  it('le lanceur est une extension globale du slot neutre, à droite, sans emplacement imposé (30)', () => {
    expect(extension('app-launcher')).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'launcher',
        order: 30,
        meta: { global: true },
      }),
    );
  });

  it('le séparateur est placé dans la zone session du niveau principal, avant le profil (3)', () => {
    const divider = extension('topbar-divider');
    expect(divider).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'divider',
      }),
    );
    expect(divider?.meta?.global).toBe(true);
    expect(divider?.meta?.region).toEqual({ parent: 'topbar.main.session', order: 3 });
    const regions = (divider?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.session']?.parent).toBe('topbar.main');
  });

  it('chaque composant déclaré est exporté par `index.ts`', () => {
    const index = readFileSync(join(process.cwd(), 'src', 'index.ts'), 'utf-8');
    for (const { component } of [...routes.pages, ...routes.extensions])
      expect(index).toContain(`export const ${component} =`);
  });
});
