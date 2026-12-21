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
import { indexRails, isRailGroupRegion } from './rail-regions';

const layout = { modes: {} };
const TOP = 'page.rail-gauche.groupe.haut';
const declare = (name: string, meta: Record<string, unknown> = {}) => ({
  name,
  moduleName: '@egen/test',
  meta: { title: name, ...meta },
});

describe('ouverture de zones (système distinct des régions et du placement)', () => {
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
      position: { rail: 'left', group: 'haut' } as const,
      groupId: TOP,
      proposal: { zone: 'right' as const },
    };
    expect(resolveOpening({ ...base, opening: emptyZoneOpening() })).toEqual({ zone: 'right', source: 'declared' });
    const grouped = withGroupOpening(emptyZoneOpening(), TOP, 'bottom');
    expect(resolveOpening({ ...base, opening: grouped })).toEqual({ zone: 'bottom', source: 'group' });
    const own = withOptionOpening(grouped, 'a', 'left');
    expect(resolveOpening({ ...base, opening: own })).toEqual({ zone: 'left', source: 'option' });
    expect(resolveOpening({ ...base, proposal: undefined, opening: emptyZoneOpening() })).toEqual({
      zone: 'left',
      source: 'position',
    });
  });

  it('un choix de groupe ne touche que les options de ce groupe (région `groupe.*`)', () => {
    const outils = 'page.rail-gauche.groupe.outils';
    const opening = withGroupOpening(emptyZoneOpening(), TOP, 'right');
    const index = { groups: { left: [TOP, outils], right: [] }, groupOf: { a: TOP, b: TOP, d: outils }, present: [] };
    const { tools } = buildToolWindows(
      { left: [declare('a'), declare('b'), declare('d')], right: [], bottom: [] },
      layout,
      undefined,
      opening,
      index,
    );
    expect(tools.get('a')).toMatchObject({ zone: 'right', zoneSource: 'group', groupId: TOP });
    expect(tools.get('b')!.zone).toBe('right');
    expect(tools.get('d')).toMatchObject({ zone: 'left', zoneSource: 'position' });
  });

  it("l'option suit la région où l'arbre la place : groupe du bas → zone basse", () => {
    const bas = 'page.rail-gauche.groupe.bas';
    const { tools } = buildToolWindows(
      { left: [declare('a')], right: [], bottom: [] },
      layout,
      undefined,
      emptyZoneOpening(),
      { groups: { left: [bas], right: [] }, groupOf: { a: bas }, present: [] },
    );
    expect(tools.get('a')).toMatchObject({ zone: 'bottom', position: { rail: 'left', group: 'bas' } });
  });

  it("une option soumise à une règle n'est disponible que si le moteur la garde dans l'arbre", () => {
    const declared = {
      left: [declare('r', { visibility: { rule: { role: 'admin' } } }), declare('libre')],
      right: [],
      bottom: [],
    };
    const absent = buildToolWindows(declared, layout);
    expect(absent.tools.get('r')!.available).toBe(false);
    expect(absent.tools.get('libre')!.available).toBe(true);
    const present = buildToolWindows(declared, layout, undefined, emptyZoneOpening(), {
      groups: { left: [], right: [] },
      groupOf: {},
      present: ['r'],
    });
    expect(present.tools.get('r')!.available).toBe(true);
    expect(
      buildToolWindows(
        { left: [declare('h', { visibility: { hidden: true } })], right: [], bottom: [] },
        layout,
      ).tools.get('h')!.available,
    ).toBe(false);
  });

  it("l'index retient les options présentes, même hors d'un groupe", () => {
    const index = indexRails([
      {
        kind: 'region',
        id: 'page.rail-gauche',
        parent: 'page',
        children: [{ kind: 'element', id: 'rail.option.libre', parent: 'page.rail-gauche' }],
      },
    ]);
    expect(index.present).toEqual(['libre']);
    expect(index.groupOf).toEqual({});
  });

  it("l'index lit l'arbre : groupes `groupe.*` des rails et groupe de chaque option", () => {
    const index = indexRails([
      {
        kind: 'region',
        id: 'page.rail-gauche',
        parent: 'page',
        children: [
          {
            kind: 'region',
            id: TOP,
            parent: 'page.rail-gauche',
            children: [{ kind: 'element', id: 'rail.option.a', parent: TOP }],
          },
          {
            kind: 'region',
            id: 'page.rail-gauche.autre',
            parent: 'page.rail-gauche',
            children: [{ kind: 'element', id: 'rail.option.x', parent: 'page.rail-gauche.autre' }],
          },
        ],
      },
      { kind: 'region', id: 'page.zone-gauche.groupe.z', parent: 'page' },
    ]);
    expect(index.groups).toEqual({ left: [TOP], right: [] });
    expect(index.groupOf).toEqual({ a: TOP });
    expect(isRailGroupRegion('page.rail-droite.groupe.ia')).toBe(true);
    expect(isRailGroupRegion('page.rail-droite.groupes')).toBe(false);
    expect(isRailGroupRegion('page.haut.groupe.x')).toBe(false);
  });

  it('retirer un choix rend la valeur précédente', () => {
    const set = withOptionOpening(emptyZoneOpening(), 'a', 'bottom');
    expect(withOptionOpening(set, 'a', null)).toEqual(emptyZoneOpening());
    expect(withGroupOpening(withGroupOpening(emptyZoneOpening(), TOP, 'left'), TOP, null)).toEqual(emptyZoneOpening());
  });

  it('relit un état mémorisé en écartant le invalide', () => {
    expect(
      parseZoneOpening({
        version: 1,
        options: { a: 'right', b: 'nord' },
        groups: { [TOP]: 'bottom', x: 'left', 'left:top': 'right' },
      }),
    ).toEqual({
      options: { a: 'right' },
      groups: { [TOP]: 'bottom' },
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
    const section = buildRailMenu({ tool }).find((s) => s.id === 'opening-zone')!;
    expect(section.items.map((i) => i.id)).toEqual(['zone:auto', 'zone:left', 'zone:right', 'zone:bottom']);
    expect(section.items.find((i) => i.checked)!.id).toBe('zone:auto');
    zoneOpeningStore.setState(withGroupOpening(emptyZoneOpening(), TOP, 'right'));
    const group = buildRailGroupMenu({ key: TOP, tools: [tool] })[0];
    expect(group.items.find((i) => i.checked)!.id).toBe('zone:right');
  });

  it('actions : une option ouverte se rouvre dans sa nouvelle zone, et un groupe aussi', () => {
    railLayoutStore.setState({ modes: {} }, true);
    workbenchStore.setState({ active: { left: 'a', right: null, bottom: null } });
    const movable = {
      id: 'a',
      proposed: { rail: 'left', group: 'haut' },
      position: { rail: 'left', group: 'haut' },
      proposedMode: 'default',
      openMode: 'default',
      zone: 'left',
    } as const;
    setToolWindowOpeningZone(movable, 'bottom');
    expect(zoneOpeningStore.getState().options.a).toBe('bottom');
    expect(workbenchStore.getState().active).toMatchObject({ left: null, bottom: 'a' });
    setToolWindowOpeningZone({ ...movable, zone: 'bottom' }, null);
    expect(zoneOpeningStore.getState().options.a).toBeUndefined();
    setGroupOpeningZone(TOP, 'right', []);
    expect(zoneOpeningStore.getState().groups[TOP]).toBe('right');
    setGroupOpeningZone(TOP, null, []);
    expect(zoneOpeningStore.getState().groups[TOP]).toBeUndefined();
    expect(resolveToolWindow('a')).toBeUndefined();
  });
});
