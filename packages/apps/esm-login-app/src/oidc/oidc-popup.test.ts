import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', () => ({
  clearCurrentUser: vi.fn(),
  getConfigStore: vi.fn(),
  sessionEndpoint: '/egen/ws/rest/v1/session',
  sessionStore: { getState: vi.fn(() => ({})), setState: vi.fn(), subscribe: vi.fn() },
  setAuthorizationProvider: vi.fn(),
}));

import { oidcPopupLogin } from './keycloak-auth';

const provider = {
  clientId: 'esm-core',
  tokenUrl: 'http://auth.test/realms/egen/protocol/openid-connect/token',
} as never;
const fakePopup = () => ({ closed: false, focus: vi.fn(), close: vi.fn() });

describe('oidcPopupLogin', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('ouvre une petite fenêtre et échange le code qu’elle renvoie', async () => {
    const popup = fakePopup();
    const open = vi.spyOn(window, 'open').mockReturnValue(popup as never);
    const fetchMock = vi.spyOn(window, 'fetch').mockResolvedValue(new Response('{"access_token":"a.b.c"}'));

    const result = oidcPopupLogin(provider);
    const [url, , features] = open.mock.calls[0];
    expect(features).toContain('popup=yes');
    const state = new URL(String(url)).searchParams.get('state');
    const event = new MessageEvent('message', {
      origin: window.location.origin,
      data: { source: 'egen-oidc-callback', state, code: 'c1' },
    });
    Object.defineProperty(event, 'source', { value: popup });
    window.dispatchEvent(event);

    await expect(result).resolves.toBe('signed-in');
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('code=c1');
    expect(popup.close).toHaveBeenCalled();
  });

  it('signale l’abandon quand la fenêtre est fermée', async () => {
    vi.useFakeTimers();
    const popup = fakePopup();
    vi.spyOn(window, 'open').mockReturnValue(popup as never);

    const result = oidcPopupLogin(provider);
    popup.closed = true;
    vi.advanceTimersByTime(500);

    await expect(result).resolves.toBe('cancelled');
  });
});
