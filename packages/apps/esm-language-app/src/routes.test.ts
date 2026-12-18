import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('routes.json', () => {
  it("injecte le bouton dans le slot neutre de la TopBar, au niveau, à la région et à l'ordre historiques", () => {
    expect(routes.extensions.find((e) => e.name === 'language-switcher')).toEqual(
      expect.objectContaining({
        slot: 'region-slot',
        component: 'languageSwitcher',
        meta: { global: true },
      }),
    );
  });

  it('alimente le menu utilisateur (slot user-panel-slot)', () => {
    expect(routes.extensions.find((e) => e.name === 'change-language')).toEqual(
      expect.objectContaining({ slot: 'user-panel-slot', component: 'changeLanguageLink', order: 1 }),
    );
    // La fenêtre de langue est un CardModal local aux déclencheurs — plus de route `modals`.
    expect('modals' in routes).toBe(false);
  });
});
