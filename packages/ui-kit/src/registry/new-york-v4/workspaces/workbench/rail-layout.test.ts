import { describe, expect, it } from 'vitest';
import {
  applyOpenMode,
  parseRailLayout,
  positionOfGroupRegion,
  proposedOpenMode,
  withoutOverrides,
  zoneForPosition,
} from './rail-layout';
import { groupRegionId, isGroupName, proposedGroupName, proposedGroupRegion, proposedSide } from './rail-regions';

describe('réglages des options de rail (mode d’ouverture)', () => {
  it('le mode proposé vient de meta.opening.mode, sinon de meta.compartment', () => {
    expect(proposedOpenMode({})).toBe('default');
    expect(proposedOpenMode({ compartment: {} })).toBe('separate');
    expect(proposedOpenMode({ compartment: 'default' })).toBe('default');
    expect(proposedOpenMode({ compartment: {}, opening: { zone: 'left', mode: 'default' } })).toBe('default');
  });

  it('seule la différence avec la proposition est retenue', () => {
    const changed = applyOpenMode({ modes: {} }, 'a', 'default', 'separate');
    expect(changed.modes).toEqual({ a: 'separate' });
    expect(applyOpenMode(changed, 'a', 'default', 'default').modes).toEqual({});
    expect(withoutOverrides(changed, 'a').modes).toEqual({});
  });

  it('relit un état mémorisé en ignorant le reste (anciens placements compris)', () => {
    expect(
      parseRailLayout({
        version: 1,
        placements: { a: { rail: 'left', group: 'top' } },
        order: {},
        modes: { a: 'separate', b: 'x' },
      }),
    ).toEqual({
      modes: { a: 'separate' },
    });
    expect(parseRailLayout(null)).toEqual({ modes: {} });
  });
});

describe('position des options : celle des régions', () => {
  it('lit le côté et le nom du groupe dans l’id de la région', () => {
    expect(positionOfGroupRegion('page.rail-droite.groupe.outils')).toEqual({ rail: 'right', group: 'outils' });
    expect(positionOfGroupRegion('page.haut')).toBeNull();
    expect(positionOfGroupRegion(undefined)).toBeNull();
  });

  it('zone par défaut : groupe bas → zone basse, sinon la zone du côté', () => {
    expect(zoneForPosition({ rail: 'left', group: 'bas' })).toBe('bottom');
    expect(zoneForPosition({ rail: 'right', group: 'haut' })).toBe('right');
    expect(zoneForPosition({ rail: 'left', group: 'outils' })).toBe('left');
  });

  it('propose le groupe et le côté d’une option (anciens noms top/bottom acceptés)', () => {
    expect(proposedGroupName('left', undefined)).toBe('haut');
    expect(proposedGroupName('bottom', undefined)).toBe('bas');
    expect(proposedGroupName('left', 'bottom')).toBe('bas');
    expect(proposedGroupName('left', 'outils')).toBe('outils');
    expect(proposedGroupName('left', 'a:b')).toBe('haut');
    expect(proposedSide('bottom', 'right')).toBe('right');
    expect(proposedSide('bottom', undefined)).toBe('left');
    expect(proposedGroupRegion('right', { group: 'ia' })).toBe('page.rail-droite.groupe.ia');
    expect(groupRegionId('left', 'haut')).toBe('page.rail-gauche.groupe.haut');
    expect(isGroupName('mon-groupe')).toBe(true);
    expect(isGroupName('a.b')).toBe(false);
  });
});
