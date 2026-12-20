import { afterEach, describe, expect, it } from 'vitest';
import { arrangeRailGroups, railGroupLabel, railGroupsStore, registerRailGroup } from './rail-groups';
import {
  applyRailMove,
  parseRailGroupKey,
  parseRailLayout,
  proposedRailPosition,
  resolveRailGroups,
} from './rail-layout';
import { buildToolWindows } from './use-tool-windows';
import { buildRailMenu } from './rail-menu';
import { parseZoneOpening } from './zone-opening';

const layout = { placements: {}, modes: {}, order: {} };
const declare = (name: string, meta: Record<string, unknown> = {}) => ({ name, moduleName: '@egen/test', meta: { title: name, ...meta } });

describe('groupes libres des rails', () => {
  afterEach(() => railGroupsStore.setState({ declared: {} }, true));

  it('meta.group range une option dans un groupe nommé, du rail de son slot', () => {
    expect(proposedRailPosition('left', { group: 'outils' })).toEqual({ rail: 'left', group: 'outils' });
    expect(proposedRailPosition('bottom', { rail: 'right', group: 'ia' })).toEqual({ rail: 'right', group: 'ia' });
    expect(proposedRailPosition('left', { group: 'a:b' })).toEqual({ rail: 'left', group: 'top' });
    expect(proposedRailPosition('left', {})).toEqual({ rail: 'left', group: 'top' });
  });

  it('la clé d’un groupe libre se relit', () => {
    expect(parseRailGroupKey('right:outils')).toEqual({ rail: 'right', group: 'outils' });
    expect(parseRailGroupKey('up:outils')).toBeNull();
    expect(parseRailGroupKey('left:')).toBeNull();
  });

  it('les groupes par défaut existent toujours, les libres dès qu’une option y est', () => {
    const { groups } = buildToolWindows(
      { left: [declare('a'), declare('b', { group: 'outils' })], right: [], bottom: [] },
      layout,
    );
    expect(Object.keys(groups).sort()).toEqual(['left:bottom', 'left:outils', 'left:top', 'right:bottom', 'right:top']);
    expect(groups['left:outils'].map((t) => t.id)).toEqual(['b']);
    expect(groups['left:top'].map((t) => t.id)).toEqual(['a']);
  });

  it('un groupe déclaré existe même vide, et retirer la déclaration le retire', () => {
    const off = registerRailGroup({ rail: 'right', id: 'ia', label: 'IA' });
    expect(Object.keys(resolveRailGroups([], layout, ['right:ia']))).toContain('right:ia');
    expect(railGroupLabel('right:ia')).toBe('Droite · IA');
    off();
    expect(railGroupsStore.getState().declared).toEqual({});
    expect(() => registerRailGroup({ rail: 'left', id: 'a:b' })).toThrow();
  });

  it('ancrage : début avant l’espace libre, fin après ; rang puis nom', () => {
    const declared = {
      'left:z': { rail: 'left', id: 'z', order: 2 },
      'left:a': { rail: 'left', id: 'a', order: 5 },
      'left:pied': { rail: 'left', id: 'pied', anchor: 'end', order: -5 },
    } as const;
    const keys = ['left:bottom', 'left:a', 'left:top', 'left:z', 'left:pied', 'right:top'] as const;
    expect(arrangeRailGroups(keys, 'left', declared)).toEqual({
      start: ['left:top', 'left:z', 'left:a'],
      end: ['left:pied', 'left:bottom'],
    });
  });

  it('placement, ordre mémorisé et ouverture relisent les groupes libres', () => {
    expect(
      parseRailLayout({ version: 1, placements: { a: { rail: 'left', group: 'outils' } }, modes: {}, order: { 'left:outils': ['a'], 'bad': ['x'] } }),
    ).toEqual({ placements: { a: { rail: 'left', group: 'outils' } }, modes: {}, order: { 'left:outils': ['a'] } });
    expect(parseZoneOpening({ version: 1, options: {}, groups: { 'right:ia': 'bottom', nope: 'left' } }).groups).toEqual({
      'right:ia': 'bottom',
    });
    const moved = applyRailMove(layout, {
      id: 'a',
      proposed: { rail: 'left', group: 'top' },
      to: { rail: 'left', group: 'outils' },
      groups: { 'left:top': [], 'left:outils': ['a'], 'left:bottom': [], 'right:top': [], 'right:bottom': [] },
    });
    expect(moved.placements.a).toEqual({ rail: 'left', group: 'outils' });
    expect(moved.order['left:outils']).toEqual(['a']);
  });

  it('le menu propose les groupes libres existants', () => {
    const { tools, groups } = buildToolWindows({ left: [declare('a', { group: 'outils' })], right: [], bottom: [] }, layout);
    const ids = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.map((t) => t.id)]));
    const move = buildRailMenu({ tool: tools.get('a')!, groups: ids as never }).find((s) => s.id === 'placement')!;
    expect(move.items.map((i) => i.id)).toContain('move:left:outils');
    expect(move.items.find((i) => i.id === 'move:left:outils')).toMatchObject({ label: 'Gauche · outils', disabled: true });
  });
});
