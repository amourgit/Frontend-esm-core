import { describe, expect, it, vi } from 'vitest';

const setState = vi.fn();
vi.mock('@egen/core-contracts', () => ({ getExternalAppsStore: () => ({ setState }) }));

import { parseExternalApps, publishExternalApps } from './external-apps';

const config = {
  version: 1,
  apps: [
    {
      name: '@acme/studio',
      version: '1.2.0',
      route: 'studio',
      manifest: {
        title: 'Studio',
        description: 'Création',
        publisher: { name: 'Acme' },
        placement: { icon: 'Layers' },
      },
      config: { secret: 'non publié' },
      contributions: [{ name: 'nav', slot: 'topbar-nav-slot' }],
    },
    { name: 'incomplet' },
  ],
};

describe('applications externes', () => {
  it('ne publie que les informations publiques des entrées complètes', () => {
    const [app, ...rest] = parseExternalApps(config);
    expect(rest).toEqual([]);
    expect(app).toMatchObject({ title: 'Studio', publisher: 'Acme', icon: 'Layers', hasNavEntry: true });
    expect(JSON.stringify(app)).not.toContain('secret');
  });

  it('lit le fichier à la racine du SPA ; son absence donne une liste vide', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ status: 404, ok: false });
    await publishExternalApps('/egen', fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith('/egen/embed-apps.json', expect.anything());
    expect(setState).toHaveBeenLastCalledWith({ status: 'ready', apps: [] });
  });

  it('signale une erreur sans interrompre le démarrage', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await publishExternalApps('/egen/', vi.fn().mockRejectedValue(new Error('réseau')));
    expect(setState).toHaveBeenLastCalledWith({ status: 'error', apps: [] });
  });
});
