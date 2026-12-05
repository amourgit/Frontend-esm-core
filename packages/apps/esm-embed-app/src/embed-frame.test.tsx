import React from 'react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const created: any[] = [];
vi.mock('@egen-civitas/esm-embed-host', () => ({
  createEmbedHost: vi.fn((opts: any) => {
    created.push(opts);
    return { iframe: document.createElement('iframe'), mount: vi.fn(), destroy: vi.fn() };
  }),
}));

import EmbedFrame from './embed-frame.component';

const entry: any = {
  name: 'studio',
  manifest: {
    name: 'studio',
    title: 'Studio',
    url: 'https://studio.exemple.org',
    route: 'studio',
    navigation: { mode: 'history' },
    capabilities: {},
  },
  approved: {},
  config: {},
  limits: {},
};
const core: any = {};

afterEach(() => {
  created.length = 0;
  vi.restoreAllMocks();
});

describe('EmbedFrame : contrat « page introuvable »', () => {
  it('page : onNotFound remplace l’URL du Core par sa 404 (jamais la 404 de l’app)', () => {
    const replaceState = vi.spyOn(window.history, 'replaceState');
    (window as Window & { getEgenSpaBase?: () => string }).getEgenSpaBase = () => '/egen/spa/';
    render(<EmbedFrame entry={entry} core={core} />);
    expect(typeof created[0].onNotFound).toBe('function');
    created[0].onNotFound({ path: '/themes/inconnu' });
    expect(replaceState).toHaveBeenCalledWith(
      window.history.state,
      '',
      '/egen/spa/not-found?from=studio%2Fthemes%2Finconnu',
    );
  });

  it('vue d’extension (widget dans un slot) : le signalement ne détourne pas la page hôte', () => {
    render(<EmbedFrame entry={entry} core={core} view={{ path: '/widget', height: 120 }} />);
    expect(created[0].onNotFound).toBeUndefined();
  });
});

describe('EmbedFrame : intents approuvés par l’opérateur', () => {
  const intents = { 'dossier-ouvrir': { app: 'dossiers', route: 'dossiers', path: '/dossiers/:id', query: [] } };

  it('page avec table : navigation.intent est servie et résout vers la page de l’app fournisseuse', async () => {
    render(<EmbedFrame entry={entry} core={core} intents={intents} />);
    expect(typeof created[0].intents).toBe('function');
    expect(await created[0].intents('dossier-ouvrir', { id: 7 })).toBe('/dossiers/dossiers/7');
    expect(await created[0].intents('autre-chose', {})).toBeNull();
  });

  it('sans table (ancien embed-apps.json) ou en vue d’extension : non servie', () => {
    render(<EmbedFrame entry={entry} core={core} />);
    render(<EmbedFrame entry={entry} core={core} intents={intents} view={{ path: '/_egen/chip' }} />);
    expect(created[0].intents).toBeUndefined();
    expect(created[1].intents).toBeUndefined();
  });
});
