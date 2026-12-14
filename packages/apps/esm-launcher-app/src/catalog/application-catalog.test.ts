import { describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', () => ({
  isNavEntryMeta: (meta: { section?: string; label?: string; route?: string }) =>
    Boolean(meta?.section && meta.label && meta.route),
  isSafeToolWindowIconUrl: () => true,
  TOPBAR_NAV_SLOT: 'topbar-nav-slot',
}));
vi.mock('@egen/core-contracts', () => ({ getExternalAppsStore: () => ({}) }));

import { buildApplicationCatalog } from './application-catalog';

const base = { navMetas: [], tiles: [], externalApps: [], links: [], t: (_key: string, value: string) => value };
const entry = (section: string, label: string, route: string, extra = {}) => ({
  section,
  sectionLabel: section.toUpperCase(),
  label,
  route,
  ...extra,
});
const studio = { name: '@acme/studio', title: 'Studio', version: '1.0.0', route: 'studio', hasNavEntry: true };

describe('catalogue des applications', () => {
  it('regroupe les entrées par section : une application par section', () => {
    const apps = buildApplicationCatalog({
      ...base,
      navMetas: [
        entry('annuaire', 'Contacts', 'annuaire/contacts'),
        entry('annuaire', 'Organigramme', 'annuaire/organigramme'),
        entry('admin', 'Dimensions', 'dimensions'),
        { invalide: true },
      ],
    });
    expect(apps.map(({ name, route, source }) => [name, route, source])).toEqual([
      ['ANNUAIRE', 'annuaire/contacts', 'internal'],
      ['Dimensions', 'dimensions', 'internal'],
    ]);
  });

  it('enrichit une app externe avec ses informations publiques, sans doublon', () => {
    const apps = buildApplicationCatalog({
      ...base,
      navMetas: [entry('studio', 'Studio', 'studio', { embed: { app: '@acme/studio' } })],
      externalApps: [{ ...studio, description: 'Création' }],
    });
    expect(apps).toEqual([
      expect.objectContaining({ id: 'external:@acme/studio', description: 'Création', source: 'external' }),
    ]);
  });

  it('respecte une entrée non visible, mais liste une app externe qui n’en déclare aucune', () => {
    const apps = buildApplicationCatalog({
      ...base,
      externalApps: [studio, { ...studio, name: '@acme/wiki', title: 'Wiki', route: 'wiki', hasNavEntry: false }],
    });
    expect(apps.map((app) => app.name)).toEqual(['Wiki']);
  });

  it('ajoute tuiles et liens, et masque les identifiants configurés', () => {
    const apps = buildApplicationCatalog({
      ...base,
      tiles: [{ name: 'stats', meta: { title: 'Statistiques', route: '/stats' } }],
      links: [{ title: 'Docs', redirect: 'https://docs.test' }],
      hidden: ['tile:stats'],
    });
    expect(apps).toEqual([expect.objectContaining({ name: 'Docs', url: 'https://docs.test', source: 'link' })]);
  });
});
