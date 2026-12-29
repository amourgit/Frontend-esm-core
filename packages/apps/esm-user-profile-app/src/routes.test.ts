import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  const extension = (name: string) => routes.extensions.find((e) => e.name === name);

  it('le menu utilisateur est une extension globale du slot neutre, dans la zone session du niveau principal', () => {
    const menu = extension('user-menu');
    expect(menu).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'userMenu',
        order: 90,
      }),
    );
    expect(menu?.meta?.global).toBe(true);
    expect(menu?.meta?.region).toEqual({ parent: 'topbar.main.session', order: 4 });
    const regions = (menu?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.session']?.parent).toBe('topbar.main');
  });

  it("l'identité de la session est la première ligne du panneau utilisateur", () => {
    expect(extension('default-user-panel')).toEqual(
      expect.objectContaining({ slot: 'user-panel-slot', component: 'userPanel', order: 0 }),
    );
  });

  it('le garde couvre tout sauf login, logout et change-password ; la redirection ne couvre que la racine', () => {
    const [guard, redirect] = routes.pages;
    expect(guard.component).toBe('sessionGuard');
    const guardRegex = new RegExp(guard.routeRegex);
    expect(['home', 'annuaire/contacts', 'sites'].every((r) => guardRegex.test(r))).toBe(true);
    expect(['login', 'logout', 'change-password'].some((r) => guardRegex.test(r))).toBe(false);

    expect(redirect.component).toBe('rootRedirect');
    const redirectRegex = new RegExp(redirect.routeRegex);
    expect(redirectRegex.test('')).toBe(true);
    expect(redirectRegex.test('home')).toBe(false);
  });
});
