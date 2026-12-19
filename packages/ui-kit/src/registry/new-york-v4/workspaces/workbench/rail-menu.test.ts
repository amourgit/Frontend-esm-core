import { describe, expect, it, vi } from 'vitest';
import type { ToolWindow } from './use-tool-windows';
import { buildRailMenu, registerRailMenuSection } from './rail-menu';

const groups = { 'left:top': ['a'], 'left:bottom': [], 'right:top': [], 'right:bottom': [] };

function tool(zone: ToolWindow['zone']): ToolWindow {
  const position = zone === 'bottom' ? { rail: 'left', group: 'bottom' } : { rail: zone, group: 'top' };
  return {
    id: 'a',
    moduleName: 'm',
    meta: { title: 'A' },
    slot: 'left',
    proposed: { rail: 'left', group: 'top' },
    position,
    zone,
    proposedMode: 'default',
    openMode: 'default',
    compartment: null,
  } as ToolWindow;
}

describe('menu contextuel des rails (sections)', () => {
  it("compose emplacement, zone d'ouverture, mode (zones latérales seulement) et retours aux valeurs de l'app", () => {
    expect(buildRailMenu({ tool: tool('left'), groups }).map((section) => section.id)).toEqual([
      'placement',
      'opening-zone',
      'open-mode',
      'reset',
    ]);
    expect(buildRailMenu({ tool: tool('bottom'), groups }).map((section) => section.id)).toEqual([
      'placement',
      'opening-zone',
      'reset',
    ]);
  });

  it('accepte des sections additionnelles, avant la réinitialisation, et les retire', () => {
    const run = vi.fn();
    const unregister = registerRailMenuSection(() => ({ id: 'extra', items: [{ id: 'x', label: 'X', run }] }));
    expect(buildRailMenu({ tool: tool('left'), groups }).map((section) => section.id)).toEqual([
      'placement',
      'opening-zone',
      'open-mode',
      'extra',
      'reset',
    ]);
    unregister();
    expect(buildRailMenu({ tool: tool('left'), groups }).map((section) => section.id)).not.toContain('extra');
  });
});
