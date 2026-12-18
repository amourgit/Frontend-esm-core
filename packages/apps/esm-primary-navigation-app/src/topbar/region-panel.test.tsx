/* eslint-disable testing-library/no-manual-cleanup -- vitest sans `globals` : le nettoyage n’est pas automatique */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import {
  memoryRegionPersistence,
  createRegionSystem,
  RegionGroup,
  RegionsProvider,
  setEditMode,
} from '@egen-civitas/esm-regions';
import { RegionPanel } from './region-panel.component';

// Traduction de test : le texte par défaut (anglais) avec ses variables interpolées, comme en production sans traduction.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback: string, values: Record<string, unknown> = {}) =>
      fallback.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
  }),
}));

vi.mock('@egen-civitas/esm-framework', async () => await vi.importActual('@egen-civitas/esm-regions'));
vi.mock('@egen/ui-kit/internal', () => ({
  CardModal: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
}));
vi.mock('@egen-civitas/esm-react-utils', () => ({
  useAssignedExtensions: () => EXTENSIONS,
  ExtensionSlot: ({ select }: { select: (all: unknown[]) => Array<{ id: string }> }) => (
    <>
      {select(EXTENSIONS).map((e) => (
        <b key={e.id}>contenu {e.id}</b>
      ))}
    </>
  ),
}));

const EXTENSIONS = vi.hoisted(() => [{ id: 'clock', name: 'clock', moduleName: 'app', meta: {} }]);

let count = 0;
beforeEach(() => void count++);
afterEach(() => {
  cleanup();
  setEditMode(false);
});

/** Active l'édition puis clique sur la région : le panneau s'ouvre à côté. */
async function openPanel() {
  await act(async () => setEditMode(true));
  // eslint-disable-next-line testing-library/no-node-access -- la région n'a pas de rôle : on vise son identifiant.
  fireEvent.click(document.querySelector('[data-region-id="topbar.a"]')!);
}

async function setup() {
  const system = createRegionSystem({
    name: `panel-test-${count}`,
    persistence: memoryRegionPersistence(),
  });
  await system.setContext({ organization: 'default', user: 'u' });
  system.propose('test', { regions: { 'topbar.a': { name: 'Barre' } } });
  render(
    <RegionsProvider system={system} newRegionPrefix="topbar." panel={RegionPanel}>
      <header>
        <RegionGroup prefix="topbar." />
      </header>
    </RegionsProvider>,
  );
  return system;
}

async function setupNested() {
  const system = createRegionSystem({
    name: `panel-test-${count}`,
    persistence: memoryRegionPersistence(),
  });
  await system.setContext({ organization: 'default', user: 'u' });
  system.propose('test', {
    regions: {
      'topbar.root': {},
      'topbar.a': { parent: 'topbar.root', name: 'A' },
      'topbar.b': { parent: 'topbar.root', name: 'B' },
    },
  });
  render(
    <RegionsProvider system={system} newRegionPrefix="topbar." panel={RegionPanel}>
      <header>
        <RegionGroup prefix="topbar." />
      </header>
    </RegionsProvider>,
  );
  return system;
}

describe('panneau de disposition', () => {
  it('les options arrivent masquées, puis se placent, s’enregistrent après confirmation', async () => {
    const system = await setup();
    expect(screen.queryByText('contenu clock')).not.toBeInTheDocument();
    await openPanel();
    expect(screen.getByText('Hidden options (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Place clock' }));
    expect(screen.getByText('contenu clock')).toBeInTheDocument();
    expect(screen.getByText('Hidden options (0)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await system.history('user:u')).toHaveLength(0);
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Confirm' })));
    expect(await system.history('user:u')).toHaveLength(1);
    expect(screen.getByText('contenu clock')).toBeInTheDocument();
  });

  it('définit un écran et ne masque l’option que sur celui-ci', async () => {
    const system = await setup();
    await openPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Place clock' }));

    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'phone' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Max width' }), { target: { value: '500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.click(screen.getByRole('button', { name: '• clock' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));

    expect(system.resolve({ viewport: { width: 400, height: 800 } }).orphans).toEqual(['clock']);
    expect(system.resolve({ viewport: { width: 1200, height: 800 } }).orphans).toEqual([]);
  });

  it('« Nouvelle région » se crée au même niveau que la sélection, « Sous région » dedans', async () => {
    const system = await setupNested();
    await act(async () => setEditMode(true));
    const created = () =>
      [...system.resolve({ viewport: { width: 1200, height: 800 } } as never).index.values()].filter(
        (n) => n.kind === 'region' && n.id.startsWith('region.'),
      );

    // topbar.b est enfant de topbar.root : sa « nouvelle région » est sa sœur.
    // eslint-disable-next-line testing-library/no-node-access -- la région n'a pas de rôle : on vise son identifiant.
    fireEvent.click(document.querySelector('[data-region-id="topbar.b"]')!);
    fireEvent.click(screen.getByRole('button', { name: 'New region' }));
    expect(created().map((n) => n.parent)).toEqual(['topbar.root']);

    // « Sous région » descend d'un étage, dans la région choisie.
    // eslint-disable-next-line testing-library/no-node-access -- idem.
    fireEvent.click(document.querySelector('[data-region-id="topbar.a"]')!);
    fireEvent.click(screen.getByRole('button', { name: 'Sub-region' }));
    expect(
      created()
        .map((n) => n.parent)
        .sort(),
    ).toEqual(['topbar.a', 'topbar.root']);
  });
});
