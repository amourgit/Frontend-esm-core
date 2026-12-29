import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it('le panneau latéral est une extension globale du slot neutre, dernière de la zone session du niveau principal', () => {
    const panel = routes.extensions[0];
    expect(panel).toEqual(
      expect.objectContaining({
        name: 'side-panel',
        slot: 'region-slot',
        component: 'sidePanel',
        order: 110,
      }),
    );
    expect(panel?.meta?.global).toBe(true);
    expect(panel?.meta?.region).toEqual({ parent: 'topbar.main.session', order: 5 });
    const regions = (panel?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.session']?.parent).toBe('topbar.main');
  });

  it('le composant déclaré est exporté par `index.ts`', () => {
    const index = readFileSync(join(process.cwd(), 'src', 'index.ts'), 'utf-8');
    expect(index).toContain('export const sidePanel =');
  });
});
