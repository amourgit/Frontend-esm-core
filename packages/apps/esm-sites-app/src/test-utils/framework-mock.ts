import { vi } from 'vitest';

// Mock du framework pour les tests de rendu : on garde les VRAIS composants de
// @egen-civitas/ui-kit utilisés par l'app (FilterBar, composants `sites`, système de fond
// de page) et on ne remplace que ce qui touche à l'audio / aux toasts. L'alias
// `@egen-test/ui-kit-dist` est défini dans vitest.config.ts (résolu depuis node_modules).
export async function frameworkMock() {
  const dist = '@egen-test/ui-kit-dist';
  const filters = await import(/* @vite-ignore */ `${dist}/registry/new-york-v4/forms/filters/index.js`);
  const bg = await import(/* @vite-ignore */ `${dist}/registry/new-york-v4/layout/page-background/index.js`);
  const sites = await import(/* @vite-ignore */ `${dist}/registry/new-york-v4/data/sites/index.js`);
  return { ...filters, ...bg, ...sites, playXboxSound: vi.fn(), showToast: vi.fn() };
}
