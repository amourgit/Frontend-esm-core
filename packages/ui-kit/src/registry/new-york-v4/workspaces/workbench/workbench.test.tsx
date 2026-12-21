/* eslint-disable testing-library/no-node-access --
   Ces tests vérifient la structure rendue (portails, conteneurs montés hors React, classes
   et attributs DOM) : il n'existe pas de requête Testing Library équivalente. */
import React, { useContext, useMemo } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { type AssignedExtension } from '@egen-civitas/esm-extensions';
import type * as RealUtils from '@egen-civitas/esm-react-utils';
import { ComponentContext, ExtensionSlot, useAssignedExtensions } from '@egen-civitas/esm-react-utils';
import {
  Region,
  RegionsProvider,
  configureRegionSystem,
  memoryRegionPersistence,
  setEditMode,
} from '@egen-civitas/esm-regions';
import { zoneOpeningStore, emptyZoneOpening } from './zone-opening';
import { RailOptionElements } from './rail-options.component';
import { ZoneElements } from './zone-elements.component';
import { zoneGroupRegionId } from './tool-window-zone.component';
import { railIndexStore } from './rail-regions';
import {
  clampZoneSize,
  closeToolWindow,
  openToolWindow,
  DEFAULT_ZONE_SIZES,
  resetZoneSize,
  setZoneSize,
  toggleToolWindow,
  WORKBENCH_STORAGE_KEY,
  workbenchStore,
} from './workbench.store';
import { formatToolWindowBadge, setToolWindowBadge, workbenchBadgeStore } from './workbench-badges';

// Le fournisseur de régions (paquet externe) utilise le vrai react-utils, pas le mock du ui-kit : il lui faut son contexte.
let realUtils: typeof RealUtils;
beforeAll(async () => {
  realUtils = await vi.importActual<typeof RealUtils>('@egen-civitas/esm-react-utils');
});
const componentContext = { moduleName: '@egen/test', featureName: 'test', extension: undefined } as never;

const column = { layout: { mode: 'flex', direction: 'column' } } as const;

/** Arbre de régions de test : l'ossature minimale (rails, groupes de rails, zones) + les contributions données. */
function Harness({ matches, children }: { matches?: (rule: unknown) => boolean; children: React.ReactNode }) {
  const system = useMemo(() => {
    const instance = configureRegionSystem({ persistence: memoryRegionPersistence(), matches });
    instance.propose('test:rails', {
      regions: {
        page: { layout: { mode: 'flex', direction: 'row' } },
        'page.zone-gauche': { parent: 'page', order: 5, ...column },
        'page.rail-gauche': { parent: 'page', order: 10, ...column },
        'page.zone-bas': { parent: 'page', order: 15, ...column },
        'page.rail-droite': { parent: 'page', order: 20, ...column },
        'page.zone-droite': { parent: 'page', order: 25, ...column },
        'page.rail-gauche.groupe.haut': { parent: 'page.rail-gauche', order: 10, ...column },
        'page.rail-gauche.groupe.bas': { parent: 'page.rail-gauche', order: 20, ...column },
        'page.rail-droite.groupe.haut': { parent: 'page.rail-droite', order: 10, ...column },
        'page.rail-droite.groupe.bas': { parent: 'page.rail-droite', order: 20, ...column },
      },
    });
    return instance;
  }, []);
  return (
    <realUtils.ComponentContext.Provider value={componentContext}>
      <RegionsProvider system={system}>
        <Region id="page" />
        {children}
      </RegionsProvider>
    </realUtils.ComponentContext.Provider>
  );
}

/** Rails (options en éléments de régions). */
const Rails = ({ matches }: { matches?: (rule: unknown) => boolean }) => (
  <Harness matches={matches}>
    <RailOptionElements />
  </Harness>
);

/** Zones (cadres en éléments de régions, compartiments en éléments de leur groupe). */
const Zones = () => (
  <Harness>
    <ZoneElements />
  </Harness>
);

/** Libellés des boutons contenus dans une région (rail ou groupe), dans l'ordre du DOM. */
function labels(regionId: string): Array<string | null> {
  const region = document.querySelector(`[data-region-id='${regionId}']`);
  return Array.from(region?.querySelectorAll('button') ?? []).map((button) => button.getAttribute('aria-label'));
}

const mounted = vi.hoisted(() => ({ apps: [] as string[] }));
vi.mock('single-spa', () => ({ getMountedApps: () => mounted.apps }));

function extension(name: string, moduleName: string, meta: Record<string, unknown>): AssignedExtension {
  return { id: name, name, moduleName, meta, config: null };
}

let slots: Record<string, AssignedExtension[]> = {};

beforeEach(() => {
  mounted.apps = ['@egen/esm-annuaire-app-page-0'];
  slots = {
    'shell-rail-left-slot': [
      extension('annuaire-tree', '@egen/esm-annuaire-app', { title: 'Annuaire', icon: 'Users', order: 2 }),
      extension('annuaire-search', '@egen/esm-annuaire-app', { title: 'Recherche', icon: 'Search', order: 1 }),
      extension('sites-tree', '@egen/esm-sites-app', { title: 'Sites', icon: 'MapPin' }),
      extension('broken', '@egen/esm-annuaire-app', { icon: 'Users' }),
    ],
    'shell-rail-bottom-slot': [
      extension('terminal', '@egen/esm-annuaire-app', { title: 'Terminal', icon: 'Terminal' }),
    ],
    'shell-rail-right-slot': [extension('notifications', '@egen/esm-notifications-app', { title: 'Notifications' })],
  };
  vi.mocked(useAssignedExtensions).mockImplementation((slot: string) => slots[slot] ?? []);
  vi.mocked(ExtensionSlot).mockImplementation((({ name, select }: any) => (
    <div data-testid={`slot-${name}`}>
      {(select ? select(slots[name] ?? []) : (slots[name] ?? [])).map((e: AssignedExtension) => (
        <span key={e.name}>{`content:${e.name}`}</span>
      ))}
    </div>
  )) as any);
  workbenchBadgeStore.setState({}, true);
  railIndexStore.setState({ groups: { left: [], right: [] }, groupOf: {}, present: [] }, true);
  zoneOpeningStore.setState(emptyZoneOpening(), true);
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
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

describe('store du plan de travail', () => {
  it("ouvre puis referme une fenêtre d'outils au second clic", () => {
    toggleToolWindow('left', 'annuaire-tree');
    expect(workbenchStore.getState().active.left).toBe('annuaire-tree');
    toggleToolWindow('left', 'annuaire-tree');
    expect(workbenchStore.getState().active.left).toBeNull();
  });

  it("remplace la fenêtre active d'une zone sans toucher aux autres", () => {
    toggleToolWindow('left', 'a');
    toggleToolWindow('right', 'n');
    toggleToolWindow('left', 'b');
    expect(workbenchStore.getState().active).toEqual({ left: 'b', right: 'n', bottom: null });
  });

  it('openToolWindow ouvre sans jamais refermer', () => {
    openToolWindow('left', 'annuaire-tree');
    openToolWindow('left', 'annuaire-tree');
    expect(workbenchStore.getState().active.left).toBe('annuaire-tree');
  });

  it('closeToolWindow replie la zone', () => {
    toggleToolWindow('bottom', 'terminal');
    closeToolWindow('bottom');
    expect(workbenchStore.getState().active.bottom).toBeNull();
  });

  it('borne la taille des zones et plafonne à une part de la fenêtre', () => {
    expect(clampZoneSize('left', 10, { width: 1920, height: 1080 })).toBe(200);
    expect(clampZoneSize('left', 5000, { width: 1920, height: 1080 })).toBe(640);
    expect(clampZoneSize('left', 5000, { width: 800, height: 600 })).toBe(400); // 50 % de 800
    expect(clampZoneSize('bottom', 5000, { width: 1920, height: 600 })).toBe(420); // 70 % de 600
    expect(clampZoneSize('right', Number.NaN)).toBe(DEFAULT_ZONE_SIZES.right);
  });

  it('setZoneSize / resetZoneSize modifient la taille bornée', () => {
    setZoneSize('right', 400);
    expect(workbenchStore.getState().sizes.right).toBe(400);
    resetZoneSize('right');
    expect(workbenchStore.getState().sizes.right).toBe(DEFAULT_ZONE_SIZES.right);
  });

  it('mémorise la disposition dans le navigateur', () => {
    setZoneSize('left', 333);
    toggleToolWindow('left', 'annuaire-tree');
    const saved = JSON.parse(window.localStorage.getItem(WORKBENCH_STORAGE_KEY) ?? '{}');
    expect(saved.sizes.left).toBe(333);
    expect(saved.active.left).toBe('annuaire-tree');
  });
});

describe("rails (options dans l'arbre de régions)", () => {
  it('rail droit : une option de la zone basse (meta.rail = right) vit dans le groupe bas du rail droit, pas du gauche', async () => {
    slots['shell-rail-bottom-slot'].push(
      extension('flash', '@egen/esm-annuaire-app', { title: 'Flash info', icon: 'Megaphone', rail: 'right' }),
    );
    render(<Rails />);
    await screen.findByRole('button', { name: 'Flash info' });
    expect(labels('page.rail-droite.groupe.bas')).toEqual(['Flash info']);
    expect(labels('page.rail-gauche.groupe.bas')).toEqual(['Terminal']);
  });

  it("rail gauche : seulement les fenêtres de l'app active, triées, meta invalide ignorée", async () => {
    render(<Rails />);
    await screen.findByRole('button', { name: 'Annuaire' });
    expect(labels('page.rail-gauche.groupe.haut')).toEqual(['Recherche', 'Annuaire']);
    expect(labels('page.rail-gauche.groupe.bas')).toEqual(['Terminal']);
  });

  it("rail gauche : le contenu change avec l'app active", async () => {
    mounted.apps = ['@egen/esm-sites-app-page-0'];
    render(<Rails />);
    await screen.findByRole('button', { name: 'Sites' });
    expect(labels('page.rail-gauche')).toEqual(['Sites']);
  });

  it("rail gauche : une fenêtre `global` reste affichée quelle que soit l'app active", async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-global', '@egen/esm-annuaire-app', { title: 'Annuaire global', icon: 'Users', global: true }),
    );
    mounted.apps = ['@egen/esm-sites-app-page-0'];
    const view = render(<Rails />);
    await screen.findByRole('button', { name: 'Annuaire global' });
    // Sans `order`, l'ordre est celui du slot : l'option globale vient après `sites-tree`.
    expect(labels('page.rail-gauche')).toEqual(['Sites', 'Annuaire global']);
    mounted.apps = [];
    view.unmount();
    render(<Rails />);
    await screen.findByRole('button', { name: 'Annuaire global' });
    expect(labels('page.rail-gauche')).toEqual(['Annuaire global']);
  });

  it("rail droit : global, indépendant de l'app active", async () => {
    mounted.apps = [];
    render(<Rails />);
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('un clic ouvre la zone (aria-pressed) et un second clic la referme', async () => {
    render(<Rails />);
    const button = await screen.findByRole('button', { name: 'Annuaire' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(workbenchStore.getState().active.left).toBe('annuaire-tree');
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('un bouton du groupe bas charge la zone basse, pas la zone gauche', async () => {
    render(<Rails />);
    fireEvent.click(await screen.findByRole('button', { name: 'Terminal' }));
    expect(workbenchStore.getState().active).toEqual({ left: null, right: null, bottom: 'terminal' });
  });

  it('une option qui déclare meta.opening ouvre cette zone, quel que soit son rail', async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-droite', '@egen/esm-annuaire-app', { title: 'Vers la droite', opening: { zone: 'right' } }),
    );
    render(<Rails />);
    fireEvent.click(await screen.findByRole('button', { name: 'Vers la droite' }));
    expect(labels('page.rail-gauche.groupe.haut')).toContain('Vers la droite');
    expect(workbenchStore.getState().active).toEqual({ left: null, right: 'annuaire-droite', bottom: null });
  });

  it("meta.group range l'option dans une région de groupe nommée, créée si personne ne l'a déclarée", async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-outils', '@egen/esm-annuaire-app', { title: 'Outils', group: 'outils' }),
    );
    render(<Rails />);
    await screen.findByRole('button', { name: 'Outils' });
    expect(labels('page.rail-gauche.groupe.outils')).toEqual(['Outils']);
    expect(railIndexStore.getState().groups.left).toContain('page.rail-gauche.groupe.outils');
    expect(railIndexStore.getState().groupOf['annuaire-outils']).toBe('page.rail-gauche.groupe.outils');
  });

  it('mode édition : le clic droit sur un groupe règle la zone que tout le groupe ouvre', async () => {
    zoneOpeningStore.setState(emptyZoneOpening(), true);
    render(<Rails />);
    await screen.findByRole('button', { name: 'Annuaire' });
    act(() => setEditMode(true));
    const group = document.querySelector("[data-region-id='page.rail-gauche.groupe.haut']")!;
    fireEvent.contextMenu(group);
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /Zone droite/ }));
    expect(zoneOpeningStore.getState().groups['page.rail-gauche.groupe.haut']).toBe('right');
    // Le choix s'applique aux options du groupe : un clic ouvre maintenant la zone droite.
    fireEvent.click(screen.getByRole('button', { name: 'Annuaire' }));
    expect(workbenchStore.getState().active.right).toBe('annuaire-tree');
    act(() => setEditMode(false));
  });

  it('mode édition : le clic droit sur une option règle sa zone ; hors édition, aucun menu', async () => {
    zoneOpeningStore.setState(emptyZoneOpening(), true);
    render(<Rails />);
    const button = await screen.findByRole('button', { name: 'Annuaire' });
    fireEvent.contextMenu(button);
    expect(screen.queryByRole('menuitemradio', { name: /Zone basse/ })).not.toBeInTheDocument();
    act(() => setEditMode(true));
    fireEvent.contextMenu(button);
    fireEvent.click(await screen.findByRole('menuitemradio', { name: /Zone basse/ }));
    expect(zoneOpeningStore.getState().options['annuaire-tree']).toBe('bottom');
    act(() => setEditMode(false));
  });

  it('meta.visibility : la règle est évaluée par le moteur de régions (bouton masqué, zone inaccessible)', async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-admin', '@egen/esm-annuaire-app', {
        title: 'Admin',
        visibility: { rule: { role: 'admin' } },
      }),
    );
    const view = render(<Rails matches={() => false} />);
    await screen.findByRole('button', { name: 'Annuaire' });
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
    view.unmount();
    render(<Rails matches={(rule) => (rule as { role?: string }).role === 'admin'} />);
    expect(await screen.findByRole('button', { name: 'Admin' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    expect(workbenchStore.getState().active.left).toBe('annuaire-admin');
  });

  it("meta.visibility.hidden : option masquée d'office, hors mode édition", async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-cache', '@egen/esm-annuaire-app', { title: 'Cachée', visibility: { hidden: true } }),
    );
    render(<Rails />);
    await screen.findByRole('button', { name: 'Annuaire' });
    expect(screen.queryByRole('button', { name: 'Cachée' })).not.toBeInTheDocument();
    expect(railIndexStore.getState().present).not.toContain('annuaire-cache');
  });

  it("meta.visibility.requiresActiveApp l'emporte sur meta.global", async () => {
    slots['shell-rail-left-slot'].push(
      extension('annuaire-toujours', '@egen/esm-annuaire-app', {
        title: 'Toujours',
        visibility: { requiresActiveApp: false },
      }),
      extension('annuaire-seulement', '@egen/esm-annuaire-app', {
        title: 'Seulement actif',
        global: true,
        visibility: { requiresActiveApp: true },
      }),
    );
    mounted.apps = [];
    render(<Rails />);
    expect(await screen.findByRole('button', { name: 'Toujours' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Seulement actif' })).not.toBeInTheDocument();
  });

  it("affiche l'initiale du titre quand l'icône est inconnue ou absente", async () => {
    render(<Rails />);
    expect(await screen.findByRole('button', { name: 'Notifications' })).toHaveTextContent('N');
  });
});

describe('zones', () => {
  it("replie la zone (taille 0, masquée) tant qu'aucune fenêtre n'est active", () => {
    render(<Zones />);
    expect(screen.getByTestId('workbench-zone-left')).not.toBeVisible();
    expect(document.documentElement.style.getPropertyValue('--egen-zone-left-width')).toBe('0px');
  });

  it('affiche seulement la fenêtre active, publie la taille et propose la fermeture', () => {
    workbenchStore.setState({ active: { left: 'annuaire-tree', right: null, bottom: null } });
    render(<Zones />);
    expect(screen.getByRole('heading', { name: 'Annuaire' })).toBeInTheDocument();
    expect(screen.getByText('content:annuaire-tree')).toBeInTheDocument();
    expect(screen.getByTestId('workbench-zone-left').querySelector('header [data-tool-window-header]')).not.toBeNull();
    expect(screen.queryByText('content:annuaire-search')).not.toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue('--egen-zone-left-width')).toBe(
      `${DEFAULT_ZONE_SIZES.left}px`,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Fermer Annuaire' }));
    expect(workbenchStore.getState().active.left).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--egen-zone-left-width')).toBe('0px');
  });

  it("se replie seule quand la fenêtre active n'appartient plus à l'app montée", () => {
    workbenchStore.setState({ active: { left: 'sites-tree', right: null, bottom: null } });
    render(<Zones />);
    expect(screen.getByTestId('workbench-zone-left')).not.toBeVisible();
    expect(document.documentElement.style.getPropertyValue('--egen-zone-left-width')).toBe('0px');
  });

  it('la zone basse publie sa hauteur', () => {
    workbenchStore.setState({ active: { left: null, right: null, bottom: 'terminal' } });
    render(<Zones />);
    expect(document.documentElement.style.getPropertyValue('--egen-zone-bottom-height')).toBe(
      `${DEFAULT_ZONE_SIZES.bottom}px`,
    );
  });
});

/** Région qui porte une zone (sa cellule dans la grille) : c'est elle que mesurent les poignées. */
const zoneCell = (anchor: 'left' | 'right' | 'bottom') =>
  document.querySelector<HTMLElement>(
    `[data-region-id='${{ left: 'page.zone-gauche', right: 'page.zone-droite', bottom: 'page.zone-bas' }[anchor]}']`,
  )!;

describe("zones dans l'arbre de régions", () => {
  it('le cadre de la zone est un élément de sa région, ses compartiments sont dans la région groupe.compartiments', () => {
    slots['shell-rail-left-slot'].push(
      extension('chat-gauche', '@egen/esm-annuaire-app', { title: 'Discussion', compartment: { height: 40 } }),
    );
    workbenchStore.setState({
      active: { left: 'annuaire-tree', right: null, bottom: null },
      compartments: { left: ['chat-gauche'], right: [] },
    });
    render(<Zones />);
    const zoneRegion = document.querySelector("[data-region-id='page.zone-gauche']")!;
    const frame = within(zoneRegion as HTMLElement).getByTestId('workbench-zone-left');
    const group = frame.querySelector(`[data-region-id='${zoneGroupRegionId('left')}']`)!;
    expect(group).not.toBeNull();
    expect(zoneGroupRegionId('left')).toBe('page.zone-gauche.groupe.compartiments');
    expect(group.querySelectorAll('[data-compartment]')).toHaveLength(2);
    // Chaque compartiment et l'écart entre eux sont des éléments de la région de groupe.
    expect(
      Array.from(group.querySelectorAll('[data-element-id]')).map((el) => el.getAttribute('data-element-id')),
    ).toEqual([
      expect.stringMatching(/^zone\.left\.compartment\./),
      expect.stringMatching(/^zone\.left\.gap\./),
      expect.stringMatching(/^zone\.left\.compartment\./),
    ]);
  });

  it('la zone basse a son propre groupe de compartiments', () => {
    workbenchStore.setState({ active: { left: null, right: null, bottom: 'terminal' } });
    render(<Zones />);
    const group = document.querySelector(`[data-region-id='${zoneGroupRegionId('bottom')}']`)!;
    expect(group.closest("[data-region-id='page.zone-bas']")).not.toBeNull();
    expect(group.querySelectorAll('[data-compartment]')).toHaveLength(1);
  });
});

describe('poignée de redimensionnement', () => {
  function openLeftZone() {
    workbenchStore.setState({ active: { left: 'annuaire-tree', right: null, bottom: null } });
    render(<Zones />);
    return screen.getByRole('separator');
  }

  it('est un séparateur accessible avec sa valeur courante', () => {
    const handle = openLeftZone();
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(Number(handle.getAttribute('aria-valuenow'))).toBe(DEFAULT_ZONE_SIZES.left);
  });

  it('se redimensionne au clavier (flèches) et revient au défaut au double-clic', () => {
    const handle = openLeftZone();
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left + 16);
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    fireEvent.keyDown(handle, { key: 'ArrowLeft' });
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left - 16);
    fireEvent.doubleClick(handle);
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left);
  });

  it('se redimensionne au glisser depuis le bord fixe de la zone', () => {
    const handle = openLeftZone();
    const cell = zoneCell('left');
    vi.spyOn(cell, 'getBoundingClientRect').mockReturnValue({ left: 40, right: 320, top: 0, bottom: 600 } as DOMRect);

    fireEvent.pointerDown(handle, { button: 0, clientX: 320, clientY: 100 });
    expect(document.documentElement).toHaveAttribute('data-workbench-resizing', 'left');
    fireEvent.pointerMove(handle, { clientX: 440, clientY: 100 });
    expect(workbenchStore.getState().sizes.left).toBe(400); // 440 - 40
    fireEvent.pointerMove(handle, { clientX: 20, clientY: 100 });
    expect(workbenchStore.getState().sizes.left).toBe(200); // borné au minimum
    fireEvent.pointerUp(handle);
    expect(document.documentElement).not.toHaveAttribute('data-workbench-resizing');

    fireEvent.pointerMove(handle, { clientX: 500, clientY: 100 });
    expect(workbenchStore.getState().sizes.left).toBe(200); // plus de glisser en cours
  });

  it('la frontière suit le pointeur sans saut, même si la poignée est saisie à côté de son centre', () => {
    const handle = openLeftZone();
    vi.spyOn(zoneCell('left'), 'getBoundingClientRect').mockReturnValue({
      left: 40,
      right: 320,
      top: 0,
      bottom: 600,
    } as DOMRect);

    // Saisie 4px au-delà de la frontière (320) : un mouvement nul ne change pas la taille.
    fireEvent.pointerDown(handle, { button: 0, clientX: 324, clientY: 100 });
    fireEvent.pointerMove(handle, { clientX: 324, clientY: 100 });
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left);
    // Puis la frontière avance exactement comme le pointeur : +120px.
    fireEvent.pointerMove(handle, { clientX: 444, clientY: 100 });
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left + 120);
    fireEvent.pointerUp(handle);
  });

  it('zone droite : le glisser vers la gauche agrandit', () => {
    workbenchStore.setState({ active: { left: null, right: 'notifications', bottom: null } });
    render(<Zones />);
    vi.spyOn(zoneCell('right'), 'getBoundingClientRect').mockReturnValue({
      left: 1500,
      right: 1880,
      top: 0,
      bottom: 600,
    } as DOMRect);
    const handle = screen.getByRole('separator');
    fireEvent.pointerDown(handle, { button: 0, clientX: 1500 });
    fireEvent.pointerMove(handle, { clientX: 1400 });
    expect(workbenchStore.getState().sizes.right).toBe(480); // 1880 - 1400
  });
});

describe('pastilles des boutons de rail', () => {
  it("affiche la pastille publiée pour une fenêtre d'outils et la retire à 0", () => {
    render(<Rails />);
    expect(screen.queryByTestId('workbench-badge-notifications')).not.toBeInTheDocument();
    act(() => setToolWindowBadge('notifications', 3));
    expect(screen.getByTestId('workbench-badge-notifications')).toHaveTextContent(/^3$/);
    act(() => setToolWindowBadge('notifications', 0));
    expect(screen.queryByTestId('workbench-badge-notifications')).not.toBeInTheDocument();
    expect(workbenchBadgeStore.getState()).toEqual({});
  });

  it('plafonne les grands nombres à 99+', () => {
    expect(formatToolWindowBadge(7)).toBe('7');
    expect(formatToolWindowBadge(100)).toBe('99+');
    expect(formatToolWindowBadge('new')).toBe('new');
  });

  it('ne mémorise jamais les pastilles avec la disposition', () => {
    setToolWindowBadge('notifications', 5);
    expect(window.localStorage.getItem(WORKBENCH_STORAGE_KEY) ?? '').not.toContain('notifications');
  });
});

describe('contexte de composant des zones', () => {
  it("fournit un ComponentContext à l'ExtensionSlot de la zone (sinon useExtensionSlot lève une erreur)", () => {
    let received: { moduleName?: string } | null = null;
    vi.mocked(ExtensionSlot).mockImplementation((() => {
      received = useContext(ComponentContext) as { moduleName?: string } | null;
      return null;
    }) as any);
    workbenchStore.setState({ active: { left: null, right: 'notifications', bottom: null } });
    render(<Zones />);
    expect(received?.moduleName).toBeTruthy();
  });
});

describe("poignées d'angle (intersection de trois zones)", () => {
  function openBottomWith(side: 'left' | 'right') {
    workbenchStore.setState({
      active: {
        left: side === 'left' ? 'annuaire-tree' : null,
        right: side === 'right' ? 'notifications' : null,
        bottom: 'terminal',
      },
    });
    render(<Zones />);
  }
  const corner = (side: string) => document.querySelector(`[data-corner="${side}"]`) as HTMLElement | null;

  it("n'apparaît qu'avec la zone basse ET la zone latérale ouvertes", () => {
    openBottomWith('left');
    expect(corner('left')).not.toBeNull();
    expect(corner('right')).toBeNull();
  });

  it("zone gauche : redimensionne largeur et hauteur d'un même geste", () => {
    openBottomWith('left');
    const handle = corner('left')!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 300, clientY: 500 });
    expect(document.documentElement).toHaveAttribute('data-workbench-resizing', 'corner-left');
    fireEvent.pointerMove(handle, { clientX: 360, clientY: 450 });
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left + 60);
    expect(workbenchStore.getState().sizes.bottom).toBe(DEFAULT_ZONE_SIZES.bottom + 50);
    fireEvent.pointerUp(handle);
    expect(document.documentElement).not.toHaveAttribute('data-workbench-resizing');
  });

  it('zone droite : glisser vers la gauche agrandit la zone droite', () => {
    openBottomWith('right');
    const handle = corner('right')!;
    fireEvent.pointerDown(handle, { button: 0, clientX: 1500, clientY: 500 });
    fireEvent.pointerMove(handle, { clientX: 1440, clientY: 520 });
    expect(workbenchStore.getState().sizes.right).toBe(DEFAULT_ZONE_SIZES.right + 60);
    expect(workbenchStore.getState().sizes.bottom).toBe(DEFAULT_ZONE_SIZES.bottom - 20);
  });

  it('le double-clic rétablit les deux tailles par défaut', () => {
    openBottomWith('left');
    setZoneSize('left', 500);
    setZoneSize('bottom', 400);
    fireEvent.doubleClick(corner('left')!);
    expect(workbenchStore.getState().sizes.left).toBe(DEFAULT_ZONE_SIZES.left);
    expect(workbenchStore.getState().sizes.bottom).toBe(DEFAULT_ZONE_SIZES.bottom);
  });
});

describe('icône personnalisée de rail (apps distantes)', () => {
  it("affiche iconUrl comme masque, et ignore une URL dangereuse (retour à l'initiale)", () => {
    slots['shell-rail-right-slot'] = [
      extension('remote-ok', '@remote/app', { title: 'Remote', iconUrl: 'https://cdn.example.org/a.svg' }),
      extension('remote-bad', '@remote/app', { title: 'Bad', iconUrl: 'javascript:alert(1)' }),
    ];
    render(<Rails />);
    // meta invalide (iconUrl dangereuse) : l'entrée n'est pas affichée du tout
    expect(
      screen.getByRole('button', { name: 'Remote' }).querySelector('span[style*="--egen-rail-icon"]'),
    ).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Bad' })).not.toBeInTheDocument();
  });
});

describe('compartiments verticaux des zones latérales', () => {
  beforeEach(() => {
    slots['shell-rail-right-slot'] = [
      extension('notifications', '@egen/esm-notifications-app', { title: 'Notifications' }),
      extension('chat', '@egen/esm-chat-app', {
        title: 'Discussion',
        compartment: { height: 40, minHeight: 20, maxHeight: 70 },
      }),
      extension('agenda', '@egen/esm-agenda-app', { title: 'Agenda', compartment: { height: 30 } }),
      extension('bad', '@egen/esm-agenda-app', { title: 'Bad', compartment: { height: 500 } }),
    ];
  });

  const stack = () =>
    Array.from(screen.getByTestId('workbench-zone-right').querySelectorAll('section[data-compartment]'));

  it("un compartiment propre s'ouvre sans toucher au compartiment par défaut", () => {
    render(<Rails />);
    fireEvent.click(screen.getByRole('button', { name: 'Discussion' }));
    expect(workbenchStore.getState().compartments.right).toEqual(['chat']);
    expect(workbenchStore.getState().active.right).toBeNull();
    expect(screen.getByRole('button', { name: 'Discussion' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Discussion' }));
    expect(workbenchStore.getState().compartments.right).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Bad' })).not.toBeInTheDocument(); // meta invalide ignorée
  });

  it('empile le compartiment par défaut et les compartiments propres, somme = 100 %', () => {
    workbenchStore.setState({
      active: { left: null, right: 'notifications', bottom: null },
      compartments: { left: [], right: ['chat', 'agenda'] },
    });
    render(<Zones />);
    const sections = stack();
    expect(sections.map((s) => s.getAttribute('data-compartment'))).toEqual(['default', 'own', 'own']);
    const total = sections.reduce((acc, s) => acc + Number(s.getAttribute('data-height')), 0);
    expect(Math.round(total)).toBe(100);
    expect(screen.getByText('content:chat')).toBeInTheDocument();
    expect(screen.getByText('content:agenda')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-compartment-splitter]')).toHaveLength(2);
  });

  it('un compartiment propre seul ouvre la zone et la remplit', () => {
    workbenchStore.setState({ compartments: { left: [], right: ['chat'] } });
    render(<Zones />);
    expect(screen.getByTestId('workbench-zone-right')).toBeVisible();
    expect(stack()).toHaveLength(1);
  });

  it('fermer un compartiment propre garde les autres ; closeToolWindow(zone) replie tout', () => {
    workbenchStore.setState({
      active: { left: null, right: 'notifications', bottom: null },
      compartments: { left: [], right: ['chat'] },
    });
    render(<Zones />);
    fireEvent.click(screen.getByRole('button', { name: 'Fermer Discussion' }));
    expect(workbenchStore.getState().compartments.right).toEqual([]);
    expect(workbenchStore.getState().active.right).toBe('notifications');
    act(() => openToolWindow('right', 'notifications'));
    act(() => closeToolWindow('right'));
    expect(workbenchStore.getState().active.right).toBeNull();
  });

  it('la frontière se déplace au clavier : les hauteurs restent bornées et totalisent 100', () => {
    workbenchStore.setState({
      active: { left: null, right: 'notifications', bottom: null },
      compartments: { left: [], right: ['chat'] },
    });
    render(<Zones />);
    const handle = screen.getByRole('separator', { name: /Redimensionner Notifications et Discussion/ });
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    const { heights } = workbenchStore.getState();
    expect(heights['right:__default__'] + heights['right:chat']).toBeCloseTo(100, 1);
    expect(heights['right:chat']).toBeGreaterThan(40);
    for (let i = 0; i < 20; i += 1) fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(workbenchStore.getState().heights['right:chat']).toBeLessThanOrEqual(70); // maximum du compartiment
    fireEvent.doubleClick(handle);
    expect(workbenchStore.getState().heights['right:chat']).toBe(40);
  });

  it('glisser la poignée convertit les pixels en % de la zone', () => {
    workbenchStore.setState({
      active: { left: null, right: 'notifications', bottom: null },
      compartments: { left: [], right: ['chat'] },
    });
    render(<Zones />);
    const handle = screen.getByRole('separator', { name: /Redimensionner Notifications et Discussion/ });
    vi.spyOn(handle.closest('[data-region-id]') as HTMLElement, 'getBoundingClientRect').mockReturnValue({
      height: 506,
    } as DOMRect);
    vi.spyOn(handle, 'getBoundingClientRect').mockReturnValue({ height: 6 } as DOMRect);
    fireEvent.pointerDown(handle, { button: 0, clientY: 300 });
    fireEvent.pointerMove(handle, { clientY: 250 }); // 50 px vers le haut = 10 % de 500 px
    expect(workbenchStore.getState().heights['right:chat']).toBe(50);
    fireEvent.pointerUp(handle);
  });

  it('mémorise la disposition des compartiments', () => {
    workbenchStore.setState({ compartments: { left: [], right: ['chat'] }, heights: { 'right:chat': 55 } });
    const saved = JSON.parse(window.localStorage.getItem(WORKBENCH_STORAGE_KEY) ?? '{}');
    expect(saved.compartments.right).toEqual(['chat']);
    expect(saved.heights['right:chat']).toBe(55);
  });
});
