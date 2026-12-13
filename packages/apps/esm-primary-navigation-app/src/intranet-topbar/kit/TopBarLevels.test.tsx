/* eslint-disable testing-library/no-container, testing-library/no-node-access --
   Ce test vérifie le SQUELETTE du DOM (niveaux et régions) : ce sont des contrats de
   structure sans rôle ARIA ni texte accessible, donc inatteignables par les requêtes Testing Library. */
import React, { type ComponentProps } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

const state = vi.hoisted(() => ({
  assigned: [] as Array<{ id: string; name: string; moduleName: string; meta?: unknown }>,
  orders: {} as Record<string, number>,
  active: new Set<string>(),
  claims: {} as Record<string, unknown>,
  transient: [] as unknown[],
  transientAssigned: [] as Array<{ id: string; name: string; moduleName: string }>,
}));

vi.mock('@egen-civitas/esm-framework/src/internal', () => ({
  getExtensionInternalStore: () => ({
    getState: () => ({
      extensions: Object.fromEntries(Object.entries(state.orders).map(([n, order]) => [n, { order }])),
    }),
    subscribe: () => () => {},
  }),
  getExtensionStore: () => ({
    getState: () => ({ slots: { 'topbar-slot': { assignedExtensions: state.assigned } } }),
    subscribe: () => () => {},
  }),
}));
vi.mock('@egen-civitas/esm-framework', async () => {
  const React = await import('react');
  const stores = new Map<string, unknown>();
  const make = (initial: Record<string, unknown>) => {
    let value = initial;
    const listeners = new Set<() => void>();
    return {
      getState: () => value,
      setState: (next: Record<string, unknown>) => {
        value = { ...value, ...next };
        listeners.forEach((l) => l());
      },
      subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
    };
  };
  return {
    ...(await vi.importActual<object>('@egen-civitas/esm-matching')),
    getGlobalStore: (name: string, initial: Record<string, unknown>) => {
      if (name === 'egen-topbar-transient') return { fixed: () => ({ levels: state.transient }) };
      if (name === 'egen-topbar-layout') return { fixed: () => ({ claims: state.claims }) };
      if (!stores.has(name)) stores.set(name, make(initial));
      return stores.get(name);
    },
    useStore: (store: { fixed?: () => unknown; getState: () => unknown; subscribe: (l: () => void) => () => void }) => {
      const fixed = store.fixed;
      const external = React.useSyncExternalStore(
        fixed ? () => () => {} : store.subscribe,
        fixed ? () => null : store.getState,
      );
      return fixed ? fixed() : external;
    },
    ExtensionSlot: (props: { name: string; className?: string; select?: (e: unknown[]) => Array<{ id: string }> }) => {
      const all = props.name === 'topbar-slot' ? state.assigned : state.transientAssigned;
      const kept = props.select ? props.select(all) : all;
      return (
        <div data-testid={props.name} className={props.className}>
          {kept.map((e) => (
            <span key={e.id}>{e.id}</span>
          ))}
        </div>
      );
    },
  };
});
vi.mock('../hooks/useActiveAppModules', () => ({ useActiveAppModules: () => state.active }));

import { TopBarLevels } from './TopBarLevels';
import { TopBarUiProvider, type TopBarUi } from './context';
import { getCompositionStore, STORAGE_KEY } from './composition/system';
import { emptyComposition } from './composition/model';
import { getShortcutStore } from './shortcuts/registry';

const ui: TopBarUi = {
  activeMenu: null,
  isActivePanel: () => false,
  togglePanel: vi.fn(),
  hidePanel: () => () => {},
  closePanels: vi.fn(),
  searchOpen: false,
  setSearchOpen: vi.fn(),
  isMobile: false,
  isDesktop: true,
};
const APP = '@egen/esm-annuaire-app';

function declare(id: string, level: string, moduleName = APP, rank?: number, order = 0) {
  state.assigned = [...state.assigned, { id, name: id, moduleName, meta: { topbar: { level, rank, order } } }];
}

const renderBar = (props: Partial<ComponentProps<typeof TopBarLevels>> = {}, value: TopBarUi = ui) =>
  render(
    <TopBarUiProvider value={value}>
      <TopBarLevels {...props} />
    </TopBarUiProvider>,
  );

const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
const levels = () => all('[data-tb-level]').map((n) => n.dataset.tbLevel);
const itemsIn = (region: string) => all(`[data-tb-region="${region}"] > [data-tb-item]`).map((n) => n.textContent);
const rightClick = (selector: string) => fireEvent.contextMenu(document.querySelector(selector)!);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  state.assigned = [];
  state.active = new Set([APP]);
  state.claims = {};
  state.transient = [];
  window.localStorage.clear();
  getCompositionStore().setState({ user: emptyComposition(), editing: false, canUndo: false, error: null });
});

describe('<TopBarLevels>', () => {
  it('crée les niveaux proposés, dans l’ordre des rangs, avec leur région par défaut', () => {
    declare('a', 'tools', APP, 20);
    declare('b', 'top', APP, 10);
    declare('c', 'top', APP, 10, 5);
    renderBar();
    expect(levels()).toEqual(['top', 'tools']);
    expect(itemsIn('default-top')).toEqual(['b', 'c']);
  });

  it('n’affiche pas les options d’une app inactive ni celles qu’une app active masque', () => {
    declare('a', 'top');
    declare('b', 'top', '@egen/autre-app');
    declare('c', 'top');
    state.claims = { [APP]: { items: { top: { hide: ['c'] } } } };
    renderBar();
    expect(itemsIn('default-top')).toEqual(['a']);
  });

  it('applique la composition de la configuration', () => {
    declare('a', 'top');
    declare('b', 'top');
    renderBar({
      layout: {
        levels: { top: { justify: 'space-between' } },
        regions: { side: { parent: '@top', order: 1, width: '12rem' } },
        items: { b: { parent: 'side' } },
      },
    });
    expect(itemsIn('side')).toEqual(['b']);
    // happy-dom convertit les rem en px dans les styles calculés : on lit la déclaration telle quelle.
    /* eslint-disable jest-dom/prefer-to-have-style */
    expect(document.querySelector<HTMLElement>('[data-tb-region="side"]')!).toHaveAttribute(
      'style',
      expect.stringContaining('width: 12rem'),
    );
    /* eslint-enable jest-dom/prefer-to-have-style */
    expect(document.querySelector<HTMLElement>('[data-tb-level="top"]')!).toHaveStyle({
      justifyContent: 'space-between',
    });
  });

  it('clic droit : réglage appliqué à chaud, enregistré, puis annulable', () => {
    declare('a', 'top');
    renderBar();
    rightClick('[data-tb-region="default-top"]');
    const width = () => document.querySelector<HTMLElement>('[data-tb-region="default-top"]')!.style.width;
    fireEvent.change(screen.getByLabelText('Largeur'), { target: { value: '50%' } });
    expect(width()).toBe('50%');
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('50%');
    click('Annuler');
    expect(width()).toBe('');
  });

  it('déplacer une option la garde montée (même nœud DOM) ; masquer n’est jamais supprimer', () => {
    declare('a', 'top');
    renderBar();
    const hosted = () => document.querySelector('[data-tb-item="a"] span');
    const node = hosted();
    rightClick('[data-tb-item="a"]');
    click('Encapsuler');
    expect(hosted()).toBe(node);
    expect(screen.queryByRole('button', { name: /supprimer/i })).not.toBeInTheDocument();
    click('Masquer');
    expect(document.querySelector('[data-tb-item="a"]')).not.toBeInTheDocument();
    click('Afficher a');
    expect(document.querySelector('[data-tb-item="a"]')).toHaveTextContent('a');
  });

  it('reçoit en direct les changements faits dans un autre onglet', () => {
    declare('a', 'top');
    renderBar();
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: STORAGE_KEY,
          newValue: JSON.stringify({ levels: { top: { background: 'red' } } }),
        }),
      );
    });
    expect(document.querySelector<HTMLElement>('[data-tb-level="top"]')!).toHaveStyle({ background: 'red' });
  });

  it('`customizable: false` : pas de boîte à outils', () => {
    declare('a', 'top');
    renderBar({ customizable: false });
    rightClick('[data-tb-region="default-top"]');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('région repliée : son contenu s’ouvre à la demande', () => {
    declare('a', 'top');
    renderBar({ layout: { regions: { 'default-top': { parent: '@top', order: 1, collapse: 'always' } } } });
    expect(screen.queryByText('a', { selector: '[data-tb-item] span' })).not.toBeInTheDocument();
    click('Ouvrir la région');
    expect(screen.getByText('a')).toBeInTheDocument();
  });

  it('mobile + recherche ouverte : seule la recherche reste sur la première rangée', () => {
    declare('search', 'top');
    declare('a', 'top');
    renderBar({}, { ...ui, searchOpen: true, isMobile: true, isDesktop: false });
    expect(itemsIn('default-top')).toEqual(['search']);
  });

  it('la première rangée reste accessible quoi qu’on configure, et Alt+Maj+T ouvre la boîte', () => {
    declare('a', 'top');
    renderBar({ layout: { levels: { top: { hidden: true, hideOn: ['desktop'] } } } });
    expect(levels()).toEqual(['top']);
    fireEvent.keyDown(document, { code: 'AltLeft', key: 'Alt', altKey: true });
    fireEvent.keyDown(document, { code: 'ShiftLeft', key: 'Shift', altKey: true, shiftKey: true });
    fireEvent.keyDown(document, { code: 'KeyT', key: 'T', altKey: true, shiftKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('un niveau masqué se réaffiche depuis la boîte à outils', () => {
    declare('a', 'top', APP, 10);
    declare('b', 'tools', APP, 20);
    renderBar();
    rightClick('[data-tb-level="tools"]');
    click('Masquer');
    expect(levels()).toEqual(['top']);
    expect(itemsIn('default-top')).toEqual(['a', 'b']);
    click('Afficher tools');
    expect(levels()).toEqual(['top', 'tools']);
  });

  describe('raccourcis', () => {
    const armed = () => document.querySelector('[data-tb-armed]');
    const ctrl = { code: 'ControlLeft', key: 'Control', ctrlKey: true };
    const alt = { code: 'AltLeft', key: 'Alt', ctrlKey: true, altKey: true };
    const holdDrag = () => {
      fireEvent.keyDown(document, ctrl);
      fireEvent.keyDown(document, alt);
    };

    it('Ctrl gauche + Alt gauche arme la barre ; relâcher ou perdre le focus désarme', () => {
      declare('a', 'top');
      renderBar();
      fireEvent.keyDown(document, ctrl);
      expect(armed()).not.toBeInTheDocument();
      fireEvent.keyDown(document, alt);
      expect(armed()).toBeInTheDocument();
      fireEvent.keyDown(document, { code: 'Escape', key: 'Escape' });
      expect(armed()).toBeInTheDocument();
      fireEvent.keyUp(document, alt);
      expect(armed()).not.toBeInTheDocument();
      fireEvent.keyUp(document, ctrl);
      holdDrag();
      act(() => void window.dispatchEvent(new Event('blur')));
      expect(armed()).not.toBeInTheDocument();
    });

    it('ne s’arme jamais pendant une saisie, et le menu contextuel reste muet tant qu’on déplace', () => {
      declare('a', 'top');
      renderBar();
      const input = document.body.appendChild(document.createElement('input'));
      fireEvent.keyDown(input, ctrl);
      fireEvent.keyDown(input, alt);
      expect(armed()).not.toBeInTheDocument();
      input.remove();
      holdDrag();
      rightClick('[data-tb-level="top"]');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('publie ses actions et se change depuis la boîte à outils', () => {
      declare('a', 'top');
      renderBar({ shortcuts: { 'topbar.drag': ['ShiftRight'] } });
      expect(Object.keys(getShortcutStore().getState().actions)).toContain('topbar.drag');
      fireEvent.keyDown(document, { code: 'ShiftRight', key: 'Shift', shiftKey: true });
      expect(armed()).toBeInTheDocument();
      fireEvent.keyUp(document, { code: 'ShiftRight', key: 'Shift' });
      rightClick('[data-tb-level="top"]');
      const settings = screen.getByRole('group', { name: 'Déplacer les éléments de la barre' });
      fireEvent.click(within(settings).getByRole('button', { name: 'Modifier' }));
      fireEvent.keyDown(window, { code: 'ControlRight', key: 'Control', ctrlKey: true });
      fireEvent.keyUp(window, { code: 'ControlRight', key: 'Control' });
      fireEvent.keyDown(document, { code: 'ControlRight', key: 'Control', ctrlKey: true });
      expect(armed()).toBeInTheDocument();
    });
  });
});
