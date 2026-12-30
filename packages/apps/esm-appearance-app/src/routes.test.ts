import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it.each([
    ['fullscreen-toggle', 'fullscreenToggle', 1],
    ['theme-toggle', 'themeToggle', 2],
  ])('%s : extension globale du slot neutre, dans la zone session du niveau principal', (name, component, order) => {
    const ext = routes.extensions.find((e) => e.name === name);
    expect(ext).toEqual(expect.objectContaining({ slot: 'region-slot', component }));
    expect(ext?.meta?.global).toBe(true);
    expect(ext?.meta?.region).toEqual({ parent: 'topbar.main.session', order });
    const regions = (ext?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.session']?.parent).toBe('topbar.main');
  });
});
