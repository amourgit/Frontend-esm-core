import { describe, expect, it, vi } from 'vitest';
import type { ToolWindow } from './use-tool-windows';
import { buildRailMenu, registerRailMenuSection } from './rail-menu';

function tool(zone: ToolWindow['zone']): ToolWindow {
  const position = zone === 'bottom' ? { rail: 'left', group: 'bas' } : { rail: zone, group: 'haut' };
  return {
    id: 'a',
    moduleName: 'm',
    meta: { title: 'A' },
    slot: 'left',
    proposed: { rail: 'left', group: 'haut' },
    position,
    zone,
    proposedMode: 'default',
    openMode: 'default',
    compartment: null,
  } as ToolWindow;
}

describe('menu contextuel des rails (sections)', () => {
  it("compose zone d'ouverture, mode (zones latérales seulement) et retours aux valeurs de l'app", () => {
    expect(buildRailMenu({ tool: tool('left') }).map((section) => section.id)).toEqual([
      'opening-zone',
      'open-mode',
      'reset',
    ]);
    expect(buildRailMenu({ tool: tool('bottom') }).map((section) => section.id)).toEqual(['opening-zone', 'reset']);
  });

  it('accepte des sections additionnelles, avant la réinitialisation, et les retire', () => {
    const run = vi.fn();
    const unregister = registerRailMenuSection(() => ({ id: 'extra', items: [{ id: 'x', label: 'X', run }] }));
    expect(buildRailMenu({ tool: tool('left') }).map((section) => section.id)).toEqual([
      'opening-zone',
      'open-mode',
      'extra',
      'reset',
    ]);
    unregister();
    expect(buildRailMenu({ tool: tool('left') }).map((section) => section.id)).not.toContain('extra');
  });
});
