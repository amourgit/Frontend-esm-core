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

  it('forme un arbre enraciné en `page` (et `page.fond`, derrière les apps) : parents existants, aucun cycle', () => {
    for (const [id, node] of Object.entries(regions)) {
      if (id === 'page') {
        expect(node.parent).toBeUndefined();
        continue;
      }
      const seen = new Set<string>();
      let current: string | undefined = id;
      // `page.fond` reste sans parent tant que la grille historique existe (voir docs/SUIVI-SHELL-REGIONS.md).
      while (current && current !== 'page' && current !== 'page.fond') {
        expect(seen.has(current), `cycle en ${current}`).toBe(false);
        seen.add(current);
        current = regions[current]?.parent;
        expect(current, `parent manquant pour ${id}`).toBeDefined();
      }
      expect(['page', 'page.fond']).toContain(current);
    }
  });

  it('range les zones de la page dans l’ordre haut, corps, bas, pied et les rails autour du principal', () => {
    const order = (parent: string) =>
      Object.entries(regions)
        .filter(([, n]) => n.parent === parent)
        .sort(([, a], [, b]) => ((a as { order: number }).order - (b as { order: number }).order))
        .map(([id]) => id);
    expect(order('page')).toEqual(['page.haut', 'page.corps', 'page.bas', 'page.pied']);
    expect(order('page.corps')).toEqual([
      'page.rail-gauche',
      'page.zone-gauche',
      'page.principal',
      'page.espace-travail',
      'page.zone-droite',
      'page.rail-droite',
    ]);
  });
});
