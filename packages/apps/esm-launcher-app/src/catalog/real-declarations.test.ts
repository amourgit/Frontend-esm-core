import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', () => ({
  isNavEntryMeta: (meta: { section?: string; label?: string; route?: string }) =>
    Boolean(meta?.section && meta.label && meta.route),
  isSafeToolWindowIconUrl: () => true,
  TOPBAR_NAV_SLOT: 'topbar-nav-slot',
}));
vi.mock('@egen/core-contracts', () => ({ getExternalAppsStore: () => ({}) }));

import { buildApplicationCatalog } from './application-catalog';

// Les vraies déclarations des apps du dépôt : le catalogue doit toujours produire des applications nommées.
const appsDir = join(process.cwd(), '..');
const declared = (slot: string) =>
  readdirSync(appsDir).flatMap((app) => {
    try {
      const routes = JSON.parse(readFileSync(join(appsDir, app, 'src/routes.json'), 'utf8'));
      return (routes.extensions ?? [])
        .filter((extension: { slot?: string }) => extension.slot === slot)
        .map((extension: { name: string; meta?: Record<string, unknown> }) => ({
          name: extension.name,
          moduleName: `@egen/${app}`,
          meta: extension.meta ?? {},
        }));
    } catch {
      return [];
    }
  });

describe('catalogue des applications : déclarations réelles', () => {
  const apps = buildApplicationCatalog({
    navEntries: declared('topbar-nav-slot'),
    tiles: declared('app-menu-slot'),
    externalApps: [],
    links: [],
    t: (_module, _key, fallback) => fallback,
  });

  it('chaque application a un nom et une destination', () => {
    expect(apps.length).toBeGreaterThan(3);
    for (const app of apps) {
      expect(typeof app.name, JSON.stringify(app)).toBe('string');
      expect(app.route ?? app.url, app.name).toBeTruthy();
    }
  });
});
