import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it('injecte le bouton dans le slot neutre de la TopBar, dans la zone session du niveau principal', () => {
    const switcher = routes.extensions.find((e) => e.name === 'language-switcher');
    expect(switcher).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'languageSwitcher',
      }),
    );
    expect(switcher?.meta?.global).toBe(true);
    expect(switcher?.meta?.region).toEqual({ parent: 'topbar.main.session', order: 0 });
    const regions = (switcher?.meta?.regions as { regions?: Record<string, { parent?: string }> })?.regions;
    expect(regions?.['topbar.main.session']?.parent).toBe('topbar.main');
  });

  it('alimente le menu utilisateur (slot user-panel-slot)', () => {
    expect(routes.extensions.find((e) => e.name === 'change-language')).toEqual(
      expect.objectContaining({ slot: 'user-panel-slot', component: 'changeLanguageLink', order: 1 }),
    );
    // La fenêtre de langue est un CardModal local aux déclencheurs — plus de route `modals`.
    expect('modals' in routes).toBe(false);
  });
});
