import { describe, expect, it } from 'vitest';
import { sanitizeRegionsDocument } from '@egen-civitas/esm-framework';
import routes from './routes.json';

const regions = routes.regions.regions as Record<string, { parent?: string }>;

describe('ossature par défaut de la page', () => {
  it('est de rang le plus bas : toute autre proposition la surcharge', () => {
    expect(routes.regionsRank).toBeLessThan(0);
  });

  it('est un document de régions valide, sans rien perdre au nettoyage', () => {
    const clean = sanitizeRegionsDocument(routes.regions);
    expect(Object.keys(clean.regions).sort()).toEqual(Object.keys(regions).sort());
  });

  it('forme un arbre enraciné en `page` : parents existants, aucun cycle', () => {
    for (const [id, node] of Object.entries(regions)) {
      if (id === 'page') {
        expect(node.parent).toBeUndefined();
        continue;
      }
      const seen = new Set<string>();
      let current: string | undefined = id;
      while (current && current !== 'page') {
        expect(seen.has(current), `cycle en ${current}`).toBe(false);
        seen.add(current);
        current = regions[current]?.parent;
        expect(current, `parent manquant pour ${id}`).toBeDefined();
      }
      expect(current).toBe('page');
    }
  });

  it('range les zones de la page dans l’ordre fond, haut, corps, bas, pied', () => {
    const order = (parent: string) =>
      Object.entries(regions)
        .filter(([, n]) => n.parent === parent)
        .sort(([, a], [, b]) => (a as { order: number }).order - (b as { order: number }).order)
        .map(([id]) => id);
    expect(order('page')).toEqual(['page.fond', 'page.haut', 'page.corps', 'page.bas']);
    expect(order('page.bas')).toEqual(['page.pied']);
  });

  it('met la bande des zones dans le corps : rails et workspaces de part et d’autre, zone basse sous les zones', () => {
    const order = (parent: string) =>
      Object.entries(regions)
        .filter(([, n]) => n.parent === parent)
        .sort(([, a], [, b]) => (a as { order: number }).order - (b as { order: number }).order)
        .map(([id]) => id);
    expect(order('page.corps')).toEqual(['page.rail-gauche', 'page.zone', 'page.rail-droite', 'page.espace-travail']);
    expect(order('page.zone')).toEqual(['page.zone.ligne', 'page.zone-bas']);
    expect(order('page.zone.ligne')).toEqual(['page.zone-gauche', 'page.principal', 'page.zone-droite']);
  });

  it('la page de login est nue : le chrome porte la règle de route `notRoute: /login*`, la zone principale non', () => {
    const clean = sanitizeRegionsDocument(routes.regions).regions;
    for (const id of [
      'page.haut',
      'page.bas',
      'page.rail-gauche',
      'page.rail-droite',
      'page.zone-gauche',
      'page.zone-droite',
      'page.zone-bas',
      'page.espace-travail',
    ]) {
      expect(clean[id]?.visibility?.rule, id).toEqual({ notRoute: ['/login*'] });
    }
    for (const id of ['page', 'page.corps', 'page.zone', 'page.zone.ligne', 'page.principal', 'page.fond']) {
      expect(clean[id]?.visibility, id).toBeUndefined();
    }
  });
});
