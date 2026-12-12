import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EMPTY_CONTEXT, getDimensionContextStore } from '@egen-civitas/esm-dimensions';
import { getDimensionSystem, startDimensions } from '../runtime';
import AdminPage from './admin-page.component';

const session = vi.hoisted(() => ({ allowed: true }));
const config = vi.hoisted(() => ({
  templates: [
    {
      id: 'zones',
      name: 'Zones',
      versions: [{ version: '1.0.0', status: 'published', spec: { behavior: 'flat' } }],
    },
  ],
  instances: [
    { id: 'north', templateId: 'zones', version: '1.0.0', name: 'North' },
    { id: 'south', templateId: 'zones', version: '1.0.0', name: 'South', enabled: false },
  ],
  assignments: [],
  defaults: {},
  system: { persistence: 'memory', adminPrivilege: 'dimensions.admin', locked: false, urlSync: false, remember: false },
}));

vi.mock('@egen-civitas/esm-config', async (original) => ({
  ...(await original<object>()),
  getConfig: async () => config,
  getConfigStore: () => ({ subscribe: () => () => undefined }),
}));
vi.mock('@egen-civitas/esm-api', async (original) => ({
  ...(await original<object>()),
  getSessionStore: () => ({
    getState: () => ({ loaded: true, session: { authenticated: true, user: { uuid: 'u' } } }),
    subscribe: () => () => {},
  }),
  userHasAccess: () => session.allowed,
}));

beforeEach(async () => {
  session.allowed = true;
  getDimensionSystem()?.stop();
  getDimensionContextStore().setState(EMPTY_CONTEXT, true);
  await startDimensions('@egen/esm-dimensions-app');
});

describe("écran d'administration des dimensions", () => {
  it('montre les templates de la configuration', () => {
    render(<AdminPage />);
    expect(within(screen.getByTestId('template-zones')).getByText('Zones')).toBeInTheDocument();
    expect(screen.getByText(/1\.0\.0/)).toBeInTheDocument();
  });

  it('crée un template par le formulaire, et affiche le motif d’un refus', async () => {
    const user = userEvent.setup();
    render(<AdminPage />);
    await user.click(screen.getByRole('button', { name: 'New template' }));
    await user.type(await screen.findByLabelText('Identifier'), 'zones');
    await user.type(screen.getByLabelText('Name'), 'Doublon');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already used/i);

    await user.clear(screen.getByLabelText('Identifier'));
    await user.type(screen.getByLabelText('Identifier'), 'teams');
    await user.clear(screen.getByLabelText('Name'));
    await user.type(screen.getByLabelText('Name'), 'Teams');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByTestId('template-teams')).toBeInTheDocument();
    expect(
      getDimensionSystem()
        ?.getRegistry()
        .templates.map((t) => t.id),
    ).toContain('teams');
  });

  it('montre aussi les instances désactivées, que le moteur écarte', async () => {
    const user = userEvent.setup();
    render(<AdminPage />);
    await user.click(screen.getByRole('tab', { name: 'Instances' }));
    expect(await screen.findByText('South')).toBeInTheDocument();
    expect(screen.getByText('Disabled')).toBeInTheDocument();
    expect(
      getDimensionSystem()
        ?.getRegistry()
        .instances.map((i) => i.id),
    ).not.toContain('south');
  });

  it('refuse l’accès sans le droit d’administration', () => {
    session.allowed = false;
    render(<AdminPage />);
    expect(screen.getByRole('alert')).toHaveTextContent(/do not have the right/i);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });
});
