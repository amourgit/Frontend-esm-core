/* eslint-disable testing-library/no-node-access -- structure rendue par portails et menus : pas de requête équivalente. */
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type AssignedExtension } from '@egen-civitas/esm-extensions';
import { ExtensionSlot, useAssignedExtensions } from '@egen-civitas/esm-react-utils';
import { editModeStore, LeftRail, RightRail, WorkbenchRails } from './tool-window-rail.component';
import { ToolWindowZone } from './tool-window-zone.component';
import { RAIL_LAYOUT_STORAGE_KEY, railLayoutStore, resetRailLayout } from './rail-layout';
import { DEFAULT_ZONE_SIZES, openToolWindow, workbenchStore } from './workbench.store';

const mounted = vi.hoisted(() => ({ apps: [] as string[], slots: {} as Record<string, AssignedExtension[]> }));
vi.mock('single-spa', () => ({ getMountedApps: () => mounted.apps }));
vi.mock('@egen-civitas/esm-extensions', async () => ({
  ...(await vi.importActual<object>('@egen-civitas/esm-extensions')),
  getAssignedExtensions: (slot: string) => mounted.slots[slot] ?? [],
}));

function extension(name: string, moduleName: string, meta: Record<string, unknown>): AssignedExtension {
  return { id: name, name, moduleName, meta, config: null };
}

beforeEach(() => {
  // Les rails ne se réorganisent qu'en mode édition.
  editModeStore.setState({ active: true });
  mounted.apps = ['@egen/esm-annuaire-app-page-0'];
  mounted.slots = {
    'shell-rail-left-slot': [extension('annuaire', '@egen/esm-annuaire-app', { title: 'Annuaire', icon: 'Users' })],
    'shell-rail-bottom-slot': [extension('logs', '@egen/esm-logs-app', { title: 'Logs', global: true })],
    'shell-rail-right-slot': [
      extension('notifications', '@egen/esm-notifications-app', { title: 'Notifications' }),
      extension('chat', '@egen/esm-chat-app', { title: 'Discussion', compartment: { height: 40 } }),
    ],
  };
  vi.mocked(useAssignedExtensions).mockImplementation((slot: string) => mounted.slots[slot] ?? []);
  vi.mocked(ExtensionSlot).mockImplementation((({ name, select }: any) => (
    <div data-testid={`slot-${name}`}>
      {(select ? select(mounted.slots[name] ?? []) : (mounted.slots[name] ?? [])).map((e: AssignedExtension) => (
        <span key={e.name}>{`content:${e.name}`}</span>
      ))}
    </div>
  )) as any);
  window.localStorage.clear();
  resetRailLayout();
  workbenchStore.setState(
    {
      sizes: { ...DEFAULT_ZONE_SIZES },
      active: { left: null, right: null, bottom: null },
      compartments: { left: [], right: [] },
      heights: {},
    },
    true,
  );
});

function moveVia(button: HTMLElement, target: RegExp) {
  fireEvent.contextMenu(button, { clientX: 10, clientY: 10 });
  fireEvent.click(within(screen.getByTestId('workbench-rail-menu')).getByRole('menuitem', { name: target }));
}

describe('emplacement des options de rail (configurable à chaud)', () => {
  it("l'app propose, l'utilisateur dispose : une option passe du rail gauche au rail droit", () => {
    render(
      <>
        <LeftRail />
        <RightRail />
      </>,
    );
    moveVia(screen.getByRole('button', { name: 'Annuaire' }), /Droite · haut/);
    expect(
      within(screen.getByTestId('workbench-rail-right')).getByRole('button', { name: 'Annuaire' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId('workbench-rail-left')).queryByRole('button', { name: 'Annuaire' }),
    ).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem(RAIL_LAYOUT_STORAGE_KEY)!).placements.annuaire).toEqual({
      rail: 'right',
      group: 'top',
    });
  });

  it('la zone suit la position : déplacée en bas, l’option ouvre la zone basse avec le contenu de son slot', () => {
    render(<LeftRail />);
    moveVia(screen.getByRole('button', { name: 'Annuaire' }), /Gauche · bas/);
    const group = document.querySelector('[data-rail-group="left:bottom"]') as HTMLElement;
    fireEvent.click(within(group).getByRole('button', { name: 'Annuaire' }));
    expect(workbenchStore.getState().active).toMatchObject({ bottom: 'annuaire', left: null });
    render(<ToolWindowZone anchor="bottom" />);
    // Contenu rendu par le slot où l'app l'a déclaré (rail gauche), dans la zone basse.
    expect(within(screen.getByTestId('workbench-zone-bottom')).getByText('content:annuaire')).toBeInTheDocument();
  });

  it('une option ouverte qui change de zone se rouvre dans sa nouvelle zone (compartiment selon sa meta)', () => {
    render(
      <>
        <LeftRail />
        <RightRail />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Discussion' }));
    expect(workbenchStore.getState().compartments.right).toEqual(['chat']);
    moveVia(screen.getByRole('button', { name: 'Discussion' }), /Gauche · haut/);
    expect(workbenchStore.getState().compartments).toEqual({ left: ['chat'], right: [] });
    moveVia(screen.getByRole('button', { name: 'Discussion' }), /Droite · bas/);
    expect(workbenchStore.getState().compartments).toEqual({ left: [], right: [] });
    expect(workbenchStore.getState().active.bottom).toBe('chat');
  });

  it("openToolWindow : l'ancre de l'app n'est qu'un repli, la zone réelle vient de l'emplacement courant", () => {
    railLayoutStore.setState({ placements: { logs: { rail: 'right', group: 'top' } } });
    openToolWindow('bottom', 'logs');
    expect(workbenchStore.getState().active).toMatchObject({ right: 'logs', bottom: null });
    openToolWindow('left', 'inconnue');
    expect(workbenchStore.getState().active.left).toBe('inconnue');
  });

  it("rétablit l'emplacement proposé, puis réinitialise toute la disposition", () => {
    render(<WorkbenchRails left={document.body.appendChild(document.createElement('div'))} right={null} />);
    moveVia(screen.getByRole('button', { name: 'Logs' }), /Gauche · haut/);
    expect(document.querySelector('[data-rail-group="left:top"]')).toHaveTextContent('L');
    moveVia(screen.getByRole('button', { name: 'Logs' }), /Position d'origine/);
    expect(railLayoutStore.getState().placements).toEqual({});
    moveVia(screen.getByRole('button', { name: 'Annuaire' }), /Droite · bas/);
    moveVia(screen.getByRole('button', { name: 'Logs' }), /Tout réinitialiser/);
    expect(railLayoutStore.getState()).toMatchObject({ placements: {}, order: {} });
  });

  it("l'emplacement courant est désactivé dans le menu, et Échap le ferme", () => {
    render(<LeftRail />);
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Annuaire' }), { clientX: 5, clientY: 5 });
    const menu = screen.getByTestId('workbench-rail-menu');
    // Même surface « glass » que le menu du profil dans la TopBar.
    // eslint-disable-next-line testing-library/no-node-access
    expect(menu.querySelector('.egen-card[data-variant="glass"]')).not.toBeNull();
    expect(within(menu).getByRole('menuitem', { name: /Gauche · haut/ })).toBeDisabled();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByTestId('workbench-rail-menu')).not.toBeInTheDocument();
  });

  describe("mode d'ouverture de la zone (défaut / séparé)", () => {
    const radio = (name: RegExp) =>
      within(screen.getByTestId('workbench-rail-menu')).getByRole('menuitemradio', { name });
    const openMenu = (name: string) =>
      fireEvent.contextMenu(screen.getByRole('button', { name }), { clientX: 10, clientY: 10 });

    it("propose le mode de l'app (coché) et permet de le changer, de façon persistée", () => {
      render(
        <>
          <LeftRail />
          <RightRail />
        </>,
      );
      openMenu('Discussion');
      expect(radio(/Compartiment séparé/)).toHaveAttribute('aria-checked', 'true');
      expect(radio(/Compartiment séparé/)).toHaveTextContent('proposé');
      expect(radio(/Zone par défaut/)).toHaveAttribute('aria-checked', 'false');
      fireEvent.click(radio(/Zone par défaut/));
      expect(JSON.parse(window.localStorage.getItem(RAIL_LAYOUT_STORAGE_KEY)!).modes).toEqual({ chat: 'default' });
      fireEvent.click(screen.getByRole('button', { name: 'Discussion' }));
      expect(workbenchStore.getState()).toMatchObject({ active: { right: 'chat' }, compartments: { right: [] } });
    });

    it('une option ouverte se rouvre aussitôt dans le nouveau mode', () => {
      render(
        <>
          <LeftRail />
          <RightRail />
        </>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Annuaire' }));
      expect(workbenchStore.getState().active.left).toBe('annuaire');
      openMenu('Annuaire');
      fireEvent.click(radio(/Compartiment séparé/));
      expect(workbenchStore.getState()).toMatchObject({ active: { left: null }, compartments: { left: ['annuaire'] } });
      openMenu('Annuaire');
      fireEvent.click(radio(/Zone par défaut/));
      expect(workbenchStore.getState()).toMatchObject({ active: { left: 'annuaire' }, compartments: { left: [] } });
    });

    it('le mode choisi suit l’option quand elle change de rail, et disparaît du menu en zone basse', () => {
      render(
        <>
          <LeftRail />
          <RightRail />
        </>,
      );
      openMenu('Annuaire');
      fireEvent.click(radio(/Compartiment séparé/));
      moveVia(screen.getByRole('button', { name: 'Annuaire' }), /Droite · haut/);
      fireEvent.click(within(screen.getByTestId('workbench-rail-right')).getByRole('button', { name: 'Annuaire' }));
      expect(workbenchStore.getState().compartments.right).toEqual(['annuaire']);
      moveVia(screen.getByRole('button', { name: 'Annuaire' }), /Droite · bas/);
      expect(workbenchStore.getState()).toMatchObject({ active: { bottom: 'annuaire' }, compartments: { right: [] } });
      openMenu('Annuaire');
      expect(
        within(screen.getByTestId('workbench-rail-menu')).queryByRole('menuitemradio', { name: /Compartiment séparé/ }),
      ).not.toBeInTheDocument();
    });

    it("« Position d'origine » rend aussi le mode de l'app", () => {
      render(
        <>
          <LeftRail />
          <RightRail />
        </>,
      );
      openMenu('Discussion');
      fireEvent.click(radio(/Zone par défaut/));
      moveVia(screen.getByRole('button', { name: 'Discussion' }), /Position d'origine/);
      expect(railLayoutStore.getState()).toMatchObject({ placements: {}, modes: {} });
    });
  });

  describe('séparation des compartiments séparés (design, temps réel)', () => {
    const leftTop = () => document.querySelector('[data-rail-group="left:top"]') as HTMLElement;
    const rowsOf = (group: HTMLElement) =>
      Array.from(group.children).map((child) =>
        child.getAttribute('role') === 'separator'
          ? '—'
          : (child.querySelector('button')?.getAttribute('aria-label') ?? '?'),
      );

    beforeEach(() => {
      mounted.slots['shell-rail-left-slot'] = [
        extension('annuaire', '@egen/esm-annuaire-app', { title: 'Annuaire' }),
        extension('contacts', '@egen/esm-annuaire-app', { title: 'Contacts' }),
        extension('agenda', '@egen/esm-annuaire-app', { title: 'Agenda' }),
      ];
    });

    it("n'affiche aucune séparation quand toutes les options ouvrent la zone par défaut", () => {
      render(<LeftRail />);
      expect(rowsOf(leftTop())).toEqual(['Annuaire', 'Contacts', 'Agenda']);
    });

    it('range les options en compartiment séparé sous une ligne, et suit les changements en direct', () => {
      render(<LeftRail />);
      fireEvent.contextMenu(screen.getByRole('button', { name: 'Annuaire' }));
      fireEvent.click(screen.getByRole('menuitemradio', { name: /Compartiment séparé/ }));
      expect(rowsOf(leftTop())).toEqual(['Contacts', 'Agenda', '—', 'Annuaire']);

      fireEvent.contextMenu(screen.getByRole('button', { name: 'Contacts' }));
      fireEvent.click(screen.getByRole('menuitemradio', { name: /Compartiment séparé/ }));
      expect(rowsOf(leftTop())).toEqual(['Agenda', '—', 'Annuaire', 'Contacts']);

      fireEvent.contextMenu(screen.getByRole('button', { name: 'Annuaire' }));
      fireEvent.click(screen.getByRole('menuitemradio', { name: /Zone par défaut/ }));
      // Revenu en zone par défaut, Annuaire retrouve son rang d'origine (avant Agenda).
      expect(rowsOf(leftTop())).toEqual(['Annuaire', 'Agenda', '—', 'Contacts']);
    });

    it('pas de séparation quand tout est en compartiment séparé ; aucune dans le groupe du bas', () => {
      railLayoutStore.setState({ modes: { annuaire: 'separate', contacts: 'separate', agenda: 'separate' } });
      render(<LeftRail />);
      expect(rowsOf(leftTop())).toEqual(['Annuaire', 'Contacts', 'Agenda']);
      const bottom = document.querySelector('[data-rail-group="left:bottom"]') as HTMLElement;
      act(() => railLayoutStore.setState({ placements: { annuaire: { rail: 'left', group: 'bottom' } } }));
      // Le groupe du bas ouvre la zone basse : pas de compartiments, donc pas de séparation (même en mode « séparé »).
      expect(rowsOf(bottom)).toEqual(['Annuaire', 'Logs']);
    });
  });

  describe('placement du menu contextuel', () => {
    const rect = (left: number, right: number) => ({
      top: 100,
      bottom: 130,
      left,
      right,
      width: right - left,
      height: 30,
    });

    it("s'ouvre à la hauteur de l'option, décalé du rail, du côté opposé à celui-ci", () => {
      render(
        <>
          <LeftRail />
          <RightRail />
        </>,
      );
      const annuaire = screen.getByRole('button', { name: 'Annuaire' });
      annuaire.getBoundingClientRect = () => rect(0, 40) as DOMRect;
      fireEvent.contextMenu(annuaire, { clientX: 20, clientY: 115 });
      expect(screen.getByTestId('workbench-rail-menu')).toHaveStyle({ left: '54px', top: '92px' });
      fireEvent.keyDown(screen.getByTestId('workbench-rail-menu'), { key: 'Escape' });

      const notifications = screen.getByRole('button', { name: 'Notifications' });
      notifications.getBoundingClientRect = () => rect(980, 1020) as DOMRect;
      fireEvent.contextMenu(notifications, { clientX: 1000, clientY: 115 });
      // Rail droit : le menu s'ouvre à gauche du bouton (largeur nulle en jsdom).
      expect(screen.getByTestId('workbench-rail-menu')).toHaveStyle({ left: '966px', top: '92px' });
    });
  });
});

describe('mode édition', () => {
  it('sans lui, ni menu ni réorganisation : le clic droit reste celui du navigateur', () => {
    editModeStore.setState({ active: false });
    render(<LeftRail />);
    const button = screen.getByRole('button', { name: 'Annuaire' });
    expect(fireEvent.contextMenu(button)).toBe(true);
    expect(button).toHaveAttribute('data-editable', 'false');
  });
});
