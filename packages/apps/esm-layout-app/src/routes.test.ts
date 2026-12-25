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

type Placement = { parent?: string; order?: number; props?: Record<string, unknown> };
const extensions = routes.extensions as Array<{
  name: string;
  component: string;
  meta?: { global?: boolean; region?: Placement };
}>;
const inBackground = extensions.filter((extension) => extension.meta?.region?.parent === 'page.fond');

describe('fonds de la page : la région page.fond', () => {
  it('est la première région de la page, donc sous les autres, et ne se démonte jamais', () => {
    const background = routes.regions.regions['page.fond'] as {
      parent: string;
      order: number;
      rules?: { keep?: boolean };
    };
    expect(background.parent).toBe('page');
    expect(background.rules?.keep).toBe(true);
    const siblings = Object.entries(regions)
      .filter(([id, node]) => node.parent === 'page' && id !== 'page.fond')
      .map(([, node]) => (node as { order: number }).order);
    expect(Math.min(...siblings)).toBeGreaterThan(background.order);
  });

  it('reçoit, par la configuration seule, le fond du système puis les niveaux app et page, du plus bas au plus haut', () => {
    const orders = Object.fromEntries(inBackground.map((extension) => [extension.name, extension.meta!.region!.order]));
    expect(orders).toEqual({
      'egen-fond-noel-logo': 0,
      'egen-fond-niveau-app': 10,
      'egen-fond-niveau-page': 30,
    });
  });

  it('pose le fond de neige avec des réglages venus de la configuration (props), non du code', () => {
    const system = inBackground.find((extension) => extension.name === 'egen-fond-noel-logo')!;
    expect(system.meta!.region!.props).toMatchObject({ initial: 0.2, wind: 16 });
  });

  it('chaque fond est global : sans cela le moteur le masque tant que l’app d’ossature n’est pas la page active', () => {
    for (const extension of extensions) expect(extension.meta?.global, extension.name).toBe(true);
  });

  it('propose aussi des fonds prêts à poser, non placés d’office', () => {
    const spare = extensions.filter((extension) => !extension.meta?.region?.parent).map((extension) => extension.name);
    expect(spare.sort()).toEqual([
      'egen-fond-glass-tiles',
      'egen-fond-image',
      'egen-fond-mesh-gradient',
      'egen-fond-particle-agent',
    ]);
  });
});
