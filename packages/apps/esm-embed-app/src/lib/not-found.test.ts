import { describe, expect, it, vi } from 'vitest';
import { CORE_NOT_FOUND_ROUTE, coreNotFoundUrl, redirectToCoreNotFound } from './not-found';

describe('coreNotFoundUrl : URL de la 404 du Core', () => {
  it('sous la base du Shell, route réservée, origine du signalement en `from`', () => {
    expect(CORE_NOT_FOUND_ROUTE).toBe('not-found');
    expect(coreNotFoundUrl('/egen/spa/', 'studio', '/themes/inconnu?a=1')).toBe('/egen/spa/not-found?from=studio%2Fthemes%2Finconnu%3Fa%3D1');
    expect(coreNotFoundUrl('/egen/spa', 'studio', null)).toBe('/egen/spa/not-found?from=studio');
    expect(coreNotFoundUrl('/', 'penpot', '/x')).toBe('/not-found?from=penpot%2Fx');
  });

  it('un chemin hostile ne sort jamais de la base ni ne change la route (encodé)', () => {
    const url = coreNotFoundUrl('/egen/spa/', 'studio', '/../../evil?x=#y');
    expect(url.startsWith('/egen/spa/not-found?from=')).toBe(true);
    expect(url).not.toContain('#');
    expect(new URL(url, 'https://core.exemple.org').pathname).toBe('/egen/spa/not-found');
  });
});

describe('redirectToCoreNotFound : remplace l’entrée d’historique', () => {
  it('replaceState (jamais pushState) avec la base du Shell ; single-spa re-route seul', () => {
    const replaceState = vi.fn();
    const pushState = vi.fn();
    const win = { getEgenSpaBase: () => '/egen/spa/', history: { state: { k: 1 }, replaceState, pushState } } as unknown as Window;
    redirectToCoreNotFound('studio', '/themes/inconnu', win);
    expect(replaceState).toHaveBeenCalledWith({ k: 1 }, '', '/egen/spa/not-found?from=studio%2Fthemes%2Finconnu');
    expect(pushState).not.toHaveBeenCalled();
  });

  it('sans getEgenSpaBase : base racine', () => {
    const replaceState = vi.fn();
    redirectToCoreNotFound('studio', null, { history: { state: null, replaceState } } as unknown as Window);
    expect(replaceState).toHaveBeenCalledWith(null, '', '/not-found?from=studio');
  });
});
