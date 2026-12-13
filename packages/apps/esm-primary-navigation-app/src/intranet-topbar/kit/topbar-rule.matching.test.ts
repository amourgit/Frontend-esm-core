import { describe, expect, it, vi } from 'vitest';
vi.mock('@egen-civitas/esm-framework', async () => ({
  ...(await vi.importActual<object>('@egen-civitas/esm-matching')),
  getGlobalStore: () => ({}),
  useStore: () => ({}),
}));
vi.mock('../hooks/useActiveAppModules', () => ({ useActiveAppModules: () => [] }));
import { isAllowedByRule } from './layout-store';

const old = (id: string, g: boolean, r: any) =>
  !r.hidden && !(r.only && !r.only.includes(id)) && !r.hide?.includes(id) && !(r.hideGlobal && g);

describe('règles de la TopBar', () => {
  it('même décision qu’avant sur toutes les combinaisons', () => {
    const lists = [undefined, [], ['a'], ['b'], ['a', 'b'], ['constructor'], ['x.y']];
    let diff = 0;
    for (const hidden of [undefined, true, false])
      for (const only of lists)
        for (const hide of lists)
          for (const hideGlobal of [undefined, true, false])
            for (const g of [true, false, undefined as any])
              for (const id of ['a', 'c', '', 'constructor', 'x.y']) {
                const rule = { hidden, only, hide, hideGlobal } as any;
                if (isAllowedByRule(id, g, rule) !== old(id, g, rule)) diff++;
              }
    expect(diff).toBe(0);
  });
});
