import { beforeEach, describe, expect, it } from 'vitest';
import { buildToolWindows, resolveToolWindow } from './use-tool-windows';
import {
  emptyZoneOpening,
  parseZoneOpening,
  readOpeningProposal,
  resolveOpening,
  resetZoneOpening,
  withGroupOpening,
  withOptionOpening,
  zoneOpeningStore,
  ZONE_REGION_IDS,
} from './zone-opening';
import { buildRailGroupMenu, buildRailMenu } from './rail-menu';
import { setGroupOpeningZone, setToolWindowOpeningZone, workbenchStore } from './workbench.store';
import { railLayoutStore } from './rail-layout';

const layout = { placements: {}, modes: {}, order: {} };
const declare = (name: string, meta: Record<string, unknown> = {}) => ({
  name,
  moduleName: '@egen/test',
  meta: { title: name, ...meta },
});

describe("ouverture de zones (système distinct des régions et du placement)", () => {
  beforeEach(() => {
    resetZoneOpening();
    window.localStorage.clear();
  });

  it('sans configuration : la zone suit la position (compatibilité)', () => {
    const { tools } = buildToolWindows(
      { left: [declare('a')], right: [declare('b')], bottom: [declare('c', { rail: 'right' })] },
      layout,
    );
    expect(tools.get('a')).toMatchObject({ zone: 'left', zoneSource: 'position' });
    expect(tools.get('b')).toMatchObject({ zone: 'right', zoneSource: 'position' });
    expect(tools.get('c')).toMatchObject({ zone: 'bottom', zoneSource: 'position' });
  });

  it("l'app déclare la zone : une option du rail gauche peut ouvrir la zone droite", () => {
    const { tools } = buildToolWindows(
      { left: [declare('a', { opening: { zone: 'right' } })], right: [], bottom: [] },
      layout,
    );
    expect(tools.get('a')).toMatchObject({ zone: 'right', zoneSource: 'declared', position: { rail: 'left' } });
  });

  it('une déclaration invalide est ignorée', () => {
    expect(readOpeningProposal({ opening: { zone: 'haut' } })).toBeUndefined();
    expect(readOpeningProposal({ opening: 'right' })).toBeUndefined();
    expect(readOpeningProposal({ opening: { zone: 'bottom', mode: 'separate' } })).toEqual({
      zone: 'bottom',
      mode: 'separate',
    });
  });

  it('le mode déclaré dans opening est le mode proposé', () => {
    const { tools } = buildToolWindows(
      { left: [declare('a', { opening: { zone: 'left', mode: 'separate' } })], right: [], bottom: [] },
      layout,
    );
    expect(tools.get('a')).toMatchObject({ proposedMode: 'separate', openMode: 'separate' });
    expect(tools.get('a')!.compartment).not.toBeNull();
  });

  it("ordre : choix pour l'option > choix pour le groupe > déclaration de l'app > position", () => {
    const base = {
      id: 'a',
      position: { rail: 'left', group: 'top' } as const,
      groupKey: 'left:top' as const,
      proposal: { zone: 'right' as const },
    };
    expect(resolveOpening({ ...base, opening: emptyZoneOpening() })).toEqual({ zone: 'right', source: 'declared' });
    const grouped = withGroupOpening(emptyZoneOpening(), 'left:top', 'bottom');
    expect(resolveOpening({ ...base, opening: grouped })).toEqual({ zone: 'bottom', source: 'group' });
    const own = withOptionOpening(grouped, 'a', 'left');
    expect(resolveOpening({ ...base, opening: own })).toEqual({ zone: 'left', source: 'option' });
    expect(resolveOpening({ ...base, proposal: undefined, opening: emptyZoneOpening() })).toEqual({
      zone: 'left',
      source: 'position',
    });
  });

  it('un choix de groupe ne touche que les options de ce groupe', () => {
    const opening = withGroupOpening(emptyZoneOpening(), 'left:top', 'right');
    const { tools } = buildToolWindows(
      { left: [declare('a'), declare('b')], right: [declare('c')], bottom: [] },
      layout,
      undefined,
      opening,
    );
    expect(tools.get('a')!.zone).toBe('right');
    expect(tools.get('b')!.zone).toBe('right');
    expect(tools.get('c')!.zone).toBe('right');
    const other = buildToolWindows({ left: [declare('a')], right: [], bottom: [declare('z')] }, layout, undefined, opening);
    expect(other.tools.get('z')!.zone).toBe('bottom');
  });

  it('retirer un choix rend la valeur précédente', () => {
    const set = withOptionOpening(emptyZoneOpening(), 'a', 'bottom');
    expect(withOptionOpening(set, 'a', null)).toEqual(emptyZoneOpening());
    expect(withGroupOpening(withGroupOpening(emptyZoneOpening(), 'left:top', 'left'), 'left:top', null)).toEqual(
      emptyZoneOpening(),
    );
  });

  it('relit un état mémorisé en écartant le invalide', () => {
    expect(parseZoneOpening({ version: 1, options: { a: 'right', b: 'nord' }, groups: { 'left:top': 'bottom', x: 'left' } })).toEqual({
      options: { a: 'right' },
      groups: { 'left:top': 'bottom' },
    });
    expect(parseZoneOpening({ version: 99, options: { a: 'right' } })).toEqual(emptyZoneOpening());
    expect(parseZoneOpening(null)).toEqual(emptyZoneOpening());
  });

  it('chaque zone est portée par une région de l’arbre global', () => {
    expect(ZONE_REGION_IDS).toEqual({ left: 'page.zone-gauche', right: 'page.zone-droite', bottom: 'page.zone-bas' });
  });

  it('menus : une section par option, une pour le groupe, cochées selon le choix', () => {
    const { tools } = buildToolWindows({ left: [declare('a')], right: [], bottom: [] }, layout);
    const tool = tools.get('a')!;
    const groups = { 'left:top': ['a'], 'left:bottom': [], 'right:top': [], 'right:bottom': [] };
    const section = buildRailMenu({ tool, groups }).find((s) => s.id === 'opening-zone')!;
    expect(section.items.map((i) => i.id)).toEqual(['zone:auto', 'zone:left', 'zone:right', 'zone:bottom']);
    expect(section.items.find((i) => i.checked)!.id).toBe('zone:auto');
    zoneOpeningStore.setState(withGroupOpening(emptyZoneOpening(), 'left:top', 'right'));
    const group = buildRailGroupMenu({ key: 'left:top', tools: [tool] })[0];
    expect(group.items.find((i) => i.checked)!.id).toBe('zone:right');
  });

  it('actions : une option ouverte se rouvre dans sa nouvelle zone, et un groupe aussi', () => {
    railLayoutStore.setState({ placements: {}, modes: {}, order: {} }, true);
    workbenchStore.setState({ active: { left: 'a', right: null, bottom: null } });
    const movable = { id: 'a', proposed: { rail: 'left', group: 'top' }, position: { rail: 'left', group: 'top' }, proposedMode: 'default', openMode: 'default', zone: 'left' } as const;
    setToolWindowOpeningZone(movable, 'bottom');
    expect(zoneOpeningStore.getState().options.a).toBe('bottom');
    expect(workbenchStore.getState().active).toMatchObject({ left: null, bottom: 'a' });
    setToolWindowOpeningZone({ ...movable, zone: 'bottom' }, null);
    expect(zoneOpeningStore.getState().options.a).toBeUndefined();
    setGroupOpeningZone('left:top', 'right', []);
    expect(zoneOpeningStore.getState().groups['left:top']).toBe('right');
    setGroupOpeningZone('left:top', null, []);
    expect(zoneOpeningStore.getState().groups['left:top']).toBeUndefined();
    expect(resolveToolWindow('a')).toBeUndefined();
  });
});
