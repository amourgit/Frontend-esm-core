import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it.each([
    ['fullscreen-toggle', 'fullscreenToggle'],
    ['theme-toggle', 'themeToggle'],
  ])('%s : extension du slot neutre de la TopBar, sans emplacement imposé', (name, component) => {
    const ext = routes.extensions.find((e) => e.name === name);
    expect(ext).toEqual(expect.objectContaining({ slot: 'region-slot', component, meta: { global: true } }));
  });
});
