// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { getRegionSystem } from '@egen-civitas/esm-regions';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('ossature de la page (esm-layout-app)', () => {
  it('la bande des zones est dans le corps et zone-bas sous les zones', () => {
    const routes = JSON.parse(readFileSync(join(process.cwd(), '../apps/esm-layout-app/src/routes.json'), 'utf8'));
    const system = getRegionSystem();
    system.propose('composition:@egen/esm-layout-app', routes.regions, routes.regionsRank);
    system.propose('composition:page:x', { elements: { 'page:x-0': { parent: 'page.principal' } } });
    system.setElements([{ id: 'page:x-0', label: 'x', app: 'x' }]);
    const tree = system.resolve({ viewport: { width: 1400 } } as any);
    const parentOf = (kind: string, id: string) => tree.index.get(`${kind}:${id}`)?.parent;
    expect(parentOf('region', 'page.principal')).toBe('page.zone.ligne');
    expect(parentOf('region', 'page.zone.ligne')).toBe('page.zone');
    expect(parentOf('region', 'page.zone-bas')).toBe('page.zone');
    expect(parentOf('region', 'page.zone')).toBe('page.corps');
    expect(parentOf('region', 'page.corps')).toBe('page');
    expect(parentOf('element', 'page:x-0')).toBe('page.principal');
    expect(parentOf('region', 'page.pied')).toBe('page.bas');
    expect(tree.orphans).toHaveLength(0);
  });
});
