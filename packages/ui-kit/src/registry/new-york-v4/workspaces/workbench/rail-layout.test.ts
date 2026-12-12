import { describe, expect, it } from 'vitest';
import {
  applyOpenMode,
  applyRailMove,
  finalizeRailDrop,
  previewRailDragOver,
  railGroupDropId,
  mergeOrder,
  opensSeparatelyIn,
  partitionByOpening,
  parseRailLayout,
  proposedOpenMode,
  proposedRailPosition,
  resolveRailGroups,
  withoutOverrides,
  zoneForPosition,
  type RailLayoutState,
} from './rail-layout';

const empty = (): RailLayoutState => ({ placements: {}, modes: {}, order: {} });

describe('disposition des rails (modèle)', () => {
  it("déduit l'emplacement proposé de la déclaration de l'app", () => {
    expect(proposedRailPosition('left', {})).toEqual({ rail: 'left', group: 'top' });
    expect(proposedRailPosition('right', { rail: 'left' })).toEqual({ rail: 'right', group: 'top' });
    expect(proposedRailPosition('bottom', {})).toEqual({ rail: 'left', group: 'bottom' });
    expect(proposedRailPosition('bottom', { rail: 'right' })).toEqual({ rail: 'right', group: 'bottom' });
  });

  it('la zone découle de la position, jamais de la déclaration', () => {
    expect(zoneForPosition({ rail: 'left', group: 'top' })).toBe('left');
    expect(zoneForPosition({ rail: 'right', group: 'top' })).toBe('right');
    expect(zoneForPosition({ rail: 'left', group: 'bottom' })).toBe('bottom');
    expect(zoneForPosition({ rail: 'right', group: 'bottom' })).toBe('bottom');
  });

  it("mergeOrder garde l'ordre choisi et insère les nouveaux après leur prédécesseur", () => {
    expect(mergeOrder(['c', 'a'], ['a', 'b', 'c', 'd'])).toEqual(['c', 'd', 'a', 'b']);
    expect(mergeOrder([], ['a', 'b'])).toEqual(['a', 'b']);
    expect(mergeOrder(['b'], ['a', 'b'])).toEqual(['a', 'b']);
  });

  it('applique un déplacement entre rails, puis le retour à la proposition efface la surcharge', () => {
    const entries = [
      { id: 'a', proposed: { rail: 'left', group: 'top' } as const },
      { id: 'b', proposed: { rail: 'left', group: 'top' } as const },
      { id: 'n', proposed: { rail: 'right', group: 'top' } as const },
    ];
    const groups = resolveRailGroups(entries, empty());
    expect(groups['left:top']).toEqual(['a', 'b']);

    const moved = applyRailMove(empty(), {
      id: 'a',
      proposed: entries[0].proposed,
      to: { rail: 'right', group: 'top' },
      groups: { ...groups, 'left:top': ['b'], 'right:top': ['a', 'n'] },
    });
    expect(moved.placements.a).toEqual({ rail: 'right', group: 'top' });
    expect(resolveRailGroups(entries, moved)).toMatchObject({ 'left:top': ['b'], 'right:top': ['a', 'n'] });

    const back = applyRailMove(moved, {
      id: 'a',
      proposed: entries[0].proposed,
      to: { rail: 'left', group: 'top' },
      groups: { ...groups, 'left:top': ['b', 'a'], 'right:top': ['n'] },
    });
    expect(back.placements.a).toBeUndefined();
    expect(resolveRailGroups(entries, back)['left:top']).toEqual(['b', 'a']);
    expect(resolveRailGroups(entries, withoutOverrides(back, 'a'))['left:top']).toEqual(['a', 'b']);
  });

  it("garde la place d'une option invisible (app non montée) quand on réordonne le reste", () => {
    const layout: RailLayoutState = { placements: {}, modes: {}, order: { 'left:top': ['x', 'hidden', 'y'] } };
    const next = applyRailMove(layout, {
      id: 'y',
      proposed: { rail: 'left', group: 'top' },
      to: { rail: 'left', group: 'top' },
      groups: { 'left:top': ['y', 'x'], 'left:bottom': [], 'right:top': [], 'right:bottom': [] },
    });
    expect(next.order['left:top']).toEqual(['y', 'x', 'hidden']);
  });

  it('une nouvelle app arrive à son emplacement proposé, sans bousculer les choix', () => {
    const layout: RailLayoutState = { placements: {}, modes: {}, order: { 'left:top': ['b', 'a'] } };
    const entries = ['a', 'new', 'b'].map((id) => ({ id, proposed: { rail: 'left', group: 'top' } as const }));
    expect(resolveRailGroups(entries, layout)['left:top']).toEqual(['b', 'a', 'new']);
  });

  it('lit une disposition stockée de façon tolérante', () => {
    expect(parseRailLayout(null)).toEqual(empty());
    expect(parseRailLayout({ version: 999, placements: { a: { rail: 'right', group: 'top' } } })).toEqual(empty());
    expect(
      parseRailLayout({
        version: 1,
        placements: { a: { rail: 'right', group: 'bottom' }, bad: { rail: 'up', group: 'top' } },
        order: { 'left:top': ['a', 'a', 3, ''], nope: ['x'] },
      }),
    ).toEqual({ placements: { a: { rail: 'right', group: 'bottom' } }, modes: {}, order: { 'left:top': ['a'] } });
  });

  it("propose le mode d'ouverture depuis meta.compartment, et ne retient que les écarts", () => {
    expect(proposedOpenMode({})).toBe('default');
    expect(proposedOpenMode({ compartment: 'default' })).toBe('default');
    expect(proposedOpenMode({ compartment: { height: 50 } })).toBe('separate');
    const chosen = applyOpenMode(empty(), 'a', 'default', 'separate');
    expect(chosen.modes).toEqual({ a: 'separate' });
    expect(applyOpenMode(chosen, 'a', 'default', 'default').modes).toEqual({});
    expect(withoutOverrides(chosen, 'a').modes).toEqual({});
  });

  it('un déplacement garde le mode choisi ; la lecture ignore les modes invalides', () => {
    const chosen = applyOpenMode(empty(), 'a', 'default', 'separate');
    const moved = applyRailMove(chosen, {
      id: 'a',
      proposed: { rail: 'left', group: 'top' },
      to: { rail: 'right', group: 'top' },
      groups: { 'left:top': [], 'left:bottom': [], 'right:top': ['a'], 'right:bottom': [] },
    });
    expect(moved.modes).toEqual({ a: 'separate' });
    expect(parseRailLayout({ version: 1, modes: { a: 'separate', b: 'autre', c: 3 } }).modes).toEqual({
      a: 'separate',
    });
  });

  describe('glisser-déposer (aperçu et dépôt)', () => {
    const groups = () => ({ 'left:top': ['a', 'b'], 'left:bottom': [], 'right:top': ['n'], 'right:bottom': [] });

    it("survol d'un autre groupe : insertion avant / après la cible, ou à la fin d'un groupe vide", () => {
      expect(previewRailDragOver(groups(), 'a', 'n', false)['right:top']).toEqual(['a', 'n']);
      expect(previewRailDragOver(groups(), 'a', 'n', true)['right:top']).toEqual(['n', 'a']);
      const toEmpty = previewRailDragOver(groups(), 'b', railGroupDropId('right:bottom'), false);
      expect(toEmpty).toMatchObject({ 'left:top': ['a'], 'right:bottom': ['b'] });
    });

    it('survol du même groupe : aucune nouvelle référence (pas de rendu superflu)', () => {
      const current = groups();
      expect(previewRailDragOver(current, 'a', 'b', true)).toBe(current);
    });

    it('dépôt : réordonne dans le groupe, ou valide le groupe atteint', () => {
      expect(finalizeRailDrop(groups(), 'a', 'b')).toEqual({
        to: 'left:top',
        groups: { ...groups(), 'left:top': ['b', 'a'] },
      });
      expect(finalizeRailDrop(groups(), 'a', railGroupDropId('left:top'))?.groups).toEqual(groups());
      expect(finalizeRailDrop(groups(), 'a', 'inconnu')).toBeNull();
    });
  });

  describe("rangement par mode d'ouverture", () => {
    it('zone par défaut d’abord, compartiments séparés ensuite, ordre choisi gardé dans chaque moitié', () => {
      const separate = new Set(['b', 'd']);
      expect(partitionByOpening(['a', 'b', 'c', 'd', 'e'], (id) => separate.has(id))).toEqual([
        'a',
        'c',
        'e',
        'b',
        'd',
      ]);
      expect(partitionByOpening(['d', 'b', 'e', 'a'], (id) => separate.has(id))).toEqual(['e', 'a', 'd', 'b']);
    });

    it('retourne la même référence quand le groupe est déjà rangé', () => {
      const ids = ['a', 'c', 'b'];
      expect(partitionByOpening(ids, (id) => id === 'b')).toBe(ids);
    });

    it('seuls les groupes du haut ouvrent des compartiments séparés', () => {
      expect(opensSeparatelyIn('separate', 'left:top')).toBe(true);
      expect(opensSeparatelyIn('separate', 'right:top')).toBe(true);
      expect(opensSeparatelyIn('separate', 'left:bottom')).toBe(false);
      expect(opensSeparatelyIn('default', 'left:top')).toBe(false);
    });
  });
});
