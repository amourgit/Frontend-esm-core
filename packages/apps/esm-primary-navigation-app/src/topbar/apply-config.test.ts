import { beforeEach, describe, expect, it, vi } from 'vitest';

const { registerComposition, getConfig, setRegionsRootOptions } = vi.hoisted(() => ({
  registerComposition: vi.fn(() => vi.fn()),
  getConfig: vi.fn(),
  setRegionsRootOptions: vi.fn(),
}));

vi.mock('@egen-civitas/esm-framework', () => ({ registerComposition, getConfig }));
vi.mock('@egen/ui-kit/internal', () => ({
  setRegionsRootOptions,
  adoptTopBarRoots: (doc: { regions: Record<string, { parent?: string }> }) => ({
    regions: Object.fromEntries(
      Object.entries(doc.regions).map(([id, n]) => [
        id,
        n.parent === undefined ? { ...n, parent: id === 'topbar.principal' ? 'page.haut' : 'topbar.principal' } : n,
      ]),
    ),
  }),
  offsetMinutes: () => ({ _type: 'validator' }),
}));

import { applyTopBarConfig, DEPLOYMENT_RANK, DEPLOYMENT_SOURCE, loadTopBarConfig } from './apply-config';

const topbar = {
  layout: {
    regions: {
      'topbar.principal': { name: 'TopBar' },
      'topbar.main': { name: 'Principale' },
    },
  },
  sortShortcut: 'Control+ShiftLeft',
  announcements: { defaultOffset: 5 },
};

beforeEach(() => vi.clearAllMocks());

describe('configuration de la barre dans l’arbre global', () => {
  it('propose la disposition du déploiement au rang 10 : topbar.principal sous page.haut, les niveaux sous lui', () => {
    applyTopBarConfig(topbar as never);
    expect(registerComposition).toHaveBeenCalledWith(
      DEPLOYMENT_SOURCE,
      {
        regions: {
          'topbar.principal': { name: 'TopBar', parent: 'page.haut' },
          'topbar.main': { name: 'Principale', parent: 'topbar.principal' },
        },
      },
      DEPLOYMENT_RANK,
    );
    expect(DEPLOYMENT_RANK).toBe(10);
  });

  it('transmet le raccourci de tri et les règles d’annonces à la racine', () => {
    applyTopBarConfig(topbar as never);
    expect(setRegionsRootOptions).toHaveBeenCalledWith({
      sortChord: 'Control+ShiftLeft',
      announcements: { defaultOffset: 5 },
    });
  });

  it('lit la configuration du module avant de l’appliquer', async () => {
    getConfig.mockResolvedValue({ topbar });
    await loadTopBarConfig();
    expect(getConfig).toHaveBeenCalledWith('@egen/esm-primary-navigation-app');
    expect(registerComposition).toHaveBeenCalledOnce();
  });
});
