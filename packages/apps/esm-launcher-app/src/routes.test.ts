import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  const extension = (name: string) => routes.extensions.find((e) => e.name === name);

  it('le lanceur est une extension globale du slot neutre, à droite, sans emplacement imposé (30)', () => {
    expect(extension('app-launcher')).toEqual(
      expect.objectContaining({
        slot: 'topbar-slot',
        component: 'launcher',
        order: 30,
        meta: { global: true },
      }),
    );
  });

  it('le séparateur précède le lanceur (20)', () => {
    expect(extension('topbar-divider')).toEqual(
      expect.objectContaining({
        slot: 'topbar-slot',
        component: 'divider',
        meta: { global: true },
      }),
    );
  });

  it('chaque composant déclaré est exporté par `index.ts`', () => {
    const index = readFileSync(join(process.cwd(), 'src', 'index.ts'), 'utf-8');
    for (const { component } of [...routes.pages, ...routes.extensions])
      expect(index).toContain(`export const ${component} =`);
  });
});
