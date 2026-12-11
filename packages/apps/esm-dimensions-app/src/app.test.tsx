import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  createDimensionSystem,
  EMPTY_CONTEXT,
  getDimensionContextStore,
  type DimensionData,
} from '@egen-civitas/esm-dimensions';
import { useConfig } from '@egen-civitas/esm-react-utils';
import { DimensionSelectors } from './dimension-selectors.component';
import { instanceFromPath, selectorLevels } from './levels';
import { toSettings } from './runtime';
import routes from './routes.json';

const chosen = vi.hoisted(() => vi.fn());
vi.mock('@egen-civitas/esm-framework', () => import('@egen-civitas/esm-framework/mock'));
// le composant lit sa config et le store via esm-react-utils : c'est ce module qu'il faut simuler
vi.mock('@egen-civitas/esm-react-utils', async (original) => {
  const { useSyncExternalStore: subscribe } = await import('react');
  return {
    ...(await original<object>()),
    useConfig: vi.fn(),
    useStore: (store: { subscribe: (l: () => void) => () => void; getState: () => unknown }) =>
      subscribe(store.subscribe, store.getState),
  };
});
vi.mock('./runtime', async (original) => ({ ...(await original<object>()), chooseInstance: chosen }));
vi.mock('@egen/ui-kit/internal', () => {
  const Context = React.createContext<{ value?: string; onValueChange?: (v: string) => void }>({});
  return {
    MorphSelect: ({ value, onValueChange, children }: any) => (
      <Context.Provider value={{ value, onValueChange }}>{children}</Context.Provider>
    ),
    MorphSelectTrigger: () => null,
    MorphSelectValue: () => null,
    MorphSelectContent: ({ children }: any) => {
      const { value, onValueChange } = React.useContext(Context);
      return (
        <select value={value} onChange={(e) => onValueChange?.(e.target.value)}>
          {children}
        </select>
      );
    },
    MorphSelectItem: ({ value, children }: any) => <option value={value}>{children}</option>,
  };
});

const version = (behavior: 'flat' | 'tree') => [{ version: '1.0.0', status: 'published' as const, spec: { behavior } }];
const instance = (id: string, templateId: string, parentId?: string) => ({
  id,
  templateId,
  version: '1.0.0',
  name: id,
  parentId,
});
const data: DimensionData = {
  templates: [
    { id: 'zones', name: 'Zones', versions: version('flat') },
    { id: 'units', name: 'Units', parent: 'zones', versions: version('tree') },
  ],
  instances: [
    instance('north', 'zones'),
    instance('south', 'zones'),
    instance('hub', 'units', 'north'),
    instance('lab', 'units', 'hub'),
    instance('dock', 'units', 'south'),
  ],
};

const context = () => getDimensionContextStore().getState();
let stop: () => void = () => undefined;

beforeEach(async () => {
  window.history.replaceState(null, '', '/');
  window.localStorage.clear();
  getDimensionContextStore().setState(EMPTY_CONTEXT, true);
  vi.mocked(useConfig).mockReturnValue({ system: { showSelectors: true } });
  const system = createDimensionSystem({ sources: { config: data } });
  await system.start();
  stop = system.stop;
});
afterEach(() => stop());

describe('sélecteurs de dimensions', () => {
  it('propose un niveau par étage de la branche active', () => {
    expect(selectorLevels(context(), 'zones').map((l) => l.options.map((o) => o.id))).toEqual([['north', 'south']]);
    expect(selectorLevels(context(), 'units').map((l) => l.options.map((o) => o.id))).toEqual([
      ['hub'],
      ['hub', 'lab'],
    ]);
  });

  it('affiche les templates dans l’ordre de la hiérarchie et transmet le choix', async () => {
    render(<DimensionSelectors variant="topbar" />);
    const [zones] = screen.getAllByRole('combobox');
    await userEvent.selectOptions(zones, 'south');
    expect(chosen).toHaveBeenCalledWith('zones', 'south');
  });

  it('reconnaît l’instance désignée par une adresse', () => {
    expect(instanceFromPath('/spa/units/{instanceId}/apps', '/spa/units/lab/other')).toBe('lab');
    expect(instanceFromPath('/spa/units/{instanceId}', '/spa/home')).toBeNull();
    expect(instanceFromPath('/spa/units', '/spa/units/lab')).toBeNull();
  });

  it('ramène les réglages invalides aux valeurs sûres', () => {
    expect(toSettings({ system: { undeclared: 'x', defaultScope: 'y' } } as never)).toMatchObject({
      undeclared: 'default',
      defaultScope: 'subtree',
    });
  });

  it('les sélecteurs eux-mêmes restent visibles dans tout contexte', () => {
    expect(routes.extensions.every((e) => e.meta.dimensions.includes('*'))).toBe(true);
  });
});
