import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', () => ({
  clearCurrentUser: vi.fn(),
  getConfigStore: vi.fn(),
  sessionEndpoint: '/egen/ws/rest/v1/session',
  sessionStore: { getState: vi.fn(() => ({})), setState: vi.fn(), subscribe: vi.fn() },
  setAuthorizationProvider: vi.fn(),
}));

import { interceptOidcSessionFetch } from './keycloak-auth';

const LOCALE_KEY = 'egen.oidc.locale';
const post = (url: string, body: unknown) =>
  window.fetch(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });

describe('interceptOidcSessionFetch — choix de la langue', () => {
  const network = vi.fn(async () => new Response('backend', { status: 502 }));

  // L'intercepteur ne s'installe qu'une fois par page : on l'installe de même ici.
  beforeAll(() => {
    window.fetch = network as unknown as typeof window.fetch;
    interceptOidcSessionFetch({} as never);
  });
  beforeEach(() => window.localStorage.clear());
  afterEach(() => network.mockClear());

  it('mémorise la langue envoyée par le modal (POST /user/<uuid>) sans appeler le backend', async () => {
    const response = await post('/egen/ws/rest/v1/user/abc-123', { userProperties: { defaultLocale: 'en' } });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ uuid: 'abc-123', userProperties: { defaultLocale: 'en' } });
    expect(window.localStorage.getItem(LOCALE_KEY)).toBe('en');
    expect(network).not.toHaveBeenCalled();
  });

  it('mémorise aussi la langue de session (POST /session)', async () => {
    await post('/egen/ws/rest/v1/session', { locale: 'fr' });
    expect(window.localStorage.getItem(LOCALE_KEY)).toBe('fr');
  });

  it('laisse passer une mise à jour d’utilisateur qui ne change pas la langue', async () => {
    await post('/egen/ws/rest/v1/user/abc-123', { userProperties: { theme: 'dark' } });
    expect(network).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(LOCALE_KEY)).toBeNull();
  });
});
