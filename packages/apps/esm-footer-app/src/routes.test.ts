import { describe, expect, it } from 'vitest';
import routes from './routes.json';

describe('footer : placement par région', () => {
  it('se pose dans `page.pied`, plus dans un conteneur à identifiant fixe', () => {
    const [page] = routes.pages as Array<Record<string, unknown>>;
    expect(page.region).toEqual({ parent: 'page.pied', name: 'footer' });
    expect(page.containerDomId).toBeUndefined();
  });
});
