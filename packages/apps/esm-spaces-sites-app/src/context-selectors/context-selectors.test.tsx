import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { showSnackbar } from '@egen-civitas/ui-kit/internal';
import { useConfig, useExtensionSlotMeta } from '@egen-civitas/esm-framework';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);
vi.mock('@egen-civitas/ui-kit/internal', async () => (await import('../test-utils/framework-mock')).createUiKitMock());

import { resetTestStores } from '../test-utils/framework-mock';
import { clearContextMode, setContextMode } from '../test-utils/context-mode';
import { getSpacesSitesStore } from '../store/spaces-sites.store';
import ContextSelectors from './context-selectors.component';
import SpaceMenu from '../spaces/space-menu.component';

const baseConfig = {
  spaces: [
    { id: 'espace-a', name: 'Espace A', subtitle: '' },
    { id: 'espace-b', name: 'Espace B', subtitle: '' },
  ],
  defaultSpaceId: 'espace-a',
  sites: { items: [], route: '', listRoute: '' },
  selectors: { showSpaces: true, showSites: true },
};
const state = () => getSpacesSitesStore().getState();

describe('<ContextSelectors />', () => {
  beforeEach(() => {
    resetTestStores();
    setContextMode('full');
    Object.assign(window, { getEgenBase: () => '/', getEgenSpaBase: () => '/spa/' });
    vi.mocked(useConfig).mockReturnValue(baseConfig);
    vi.mocked(useExtensionSlotMeta).mockReturnValue({ 'site-decl-1': { site: { id: 'site-1', name: 'Site 1' } } });
  });

  it("initialise les Espaces depuis la configuration et active l'Espace par défaut", () => {
    render(<ContextSelectors />);

    // L'Espace par défaut du système est toujours là, à côté de ceux de la configuration.
    expect(state().spaces.map((s) => s.id)).toEqual(['default', 'espace-a', 'espace-b']);
    expect(state().spaceId).toBe('espace-a');
    expect(state().defaultSpaceId).toBe('espace-a');
    expect(screen.getByRole('combobox', { name: 'espace' })).toHaveValue('espace-a');
  });

  it("change d'Espace : met à jour le store partagé et prévient l'utilisateur", async () => {
    render(<ContextSelectors />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'espace' }), 'espace-b');

    expect(state().spaceId).toBe('espace-b');
    expect(showSnackbar).toHaveBeenCalledWith(expect.objectContaining({ kind: 'success' }));
  });

  it('affiche aussi la cascade de sites déclarés par les apps, et publie le registre', () => {
    render(<ContextSelectors />);

    expect(screen.getByRole('combobox', { name: /Site selection/i })).toBeInTheDocument();
    expect(
      state()
        .sites.map((site) => site.id)
        .sort(),
    ).toEqual(['default', 'site-1']);
  });

  it("peut masquer le sélecteur d'Espace (déploiement à Espace unique)", () => {
    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, selectors: { showSpaces: false, showSites: true } });
    render(<ContextSelectors />);

    expect(screen.queryByRole('combobox', { name: 'espace' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Site selection/i })).toBeInTheDocument();
  });

  it('peut masquer la cascade de sites, tout en gardant le registre publié pour les autres apps', () => {
    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, selectors: { showSpaces: true, showSites: false } });
    render(<ContextSelectors />);

    expect(screen.queryByRole('combobox', { name: /Site selection/i })).not.toBeInTheDocument();
    expect(
      state()
        .sites.map((site) => site.id)
        .sort(),
    ).toEqual(['default', 'site-1']);
  });

  it("la cascade ne propose que les sites de l'Espace actif", async () => {
    vi.mocked(useExtensionSlotMeta).mockReturnValue({
      'site-decl-a': { site: { id: 'site-a', name: 'Site A', spaces: ['espace-a'] } },
      'site-decl-b': { site: { id: 'site-b', name: 'Site B', spaces: ['espace-b'] } },
    });
    render(<ContextSelectors />);

    expect(screen.getByRole('option', { name: 'Site A' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Site B' })).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'espace' }), 'espace-b');

    expect(screen.getByRole('option', { name: 'Site B' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Site A' })).not.toBeInTheDocument();
  });

  it("showSpaces=false masque le sélecteur d'Espace mais publie les Espaces pour les autres apps", () => {
    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, selectors: { showSpaces: false, showSites: true } });
    render(<ContextSelectors />);

    expect(screen.queryByRole('combobox', { name: 'espace' })).not.toBeInTheDocument();
    expect(state().spaces.map((s) => s.id)).toEqual(['default', 'espace-a', 'espace-b']);
    expect(state().spaceId).toBe('espace-a');
  });

  it('« tous les sites » au premier niveau revient au Site PAR DÉFAUT, jamais à « aucun site »', async () => {
    render(<ContextSelectors />);
    const cascade = screen.getByRole('combobox', { name: /Site selection/i });

    await userEvent.selectOptions(cascade, 'site-1');
    expect(state().siteId).toBe('site-1');

    await userEvent.selectOptions(cascade, '');
    expect(state().siteId).toBe('default');
    expect(state().siteId).not.toBeNull();
  });

  it('se met à jour à chaud quand la configuration change', () => {
    const { rerender } = render(<ContextSelectors />);
    expect(screen.getAllByRole('option', { name: /Espace B/ })).toHaveLength(1);

    vi.mocked(useConfig).mockReturnValue({
      ...baseConfig,
      spaces: [...baseConfig.spaces, { id: 'partenaires', name: 'Partenaires', subtitle: '' }],
    });
    rerender(<ContextSelectors />);

    expect(screen.getByRole('option', { name: 'Partenaires' })).toBeInTheDocument();
  });

  it("DÉPLOIEMENT VIDE (aucun Espace configuré) : l'Espace par défaut du système existe et le sélecteur est visible", () => {
    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, spaces: [], defaultSpaceId: '' });
    render(<ContextSelectors />);

    // On sait toujours dans quel Espace on se trouve, même s'il n'y en a qu'un (D31).
    expect(screen.getByRole('combobox', { name: 'espace' })).toHaveValue('default');
    expect(state().spaces.map((s) => s.id)).toEqual(['default']);
    expect(state().defaultSpaceId).toBe('default');
    expect(screen.getByRole('option', { name: 'Default space' })).toBeInTheDocument();
  });

  it('DÉPLOIEMENT VIDE en mode complet : le Site par défaut existe et est actif', () => {
    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, spaces: [], defaultSpaceId: '' });
    vi.mocked(useExtensionSlotMeta).mockReturnValue({});
    render(<ContextSelectors />);

    expect(state().sites.map((site) => site.id)).toEqual(['default']);
    expect(state().defaultSiteId).toBe('default');
    expect(state().siteId).toBe('default');
  });

  it("renomme l'Espace par défaut du système : le nom saisi remplace la clé de traduction", () => {
    vi.mocked(useConfig).mockReturnValue({
      ...baseConfig,
      spaces: [
        { id: 'default', name: 'Espace commun', nameKey: '', subtitle: '', order: 0, enabled: true, privileges: [] },
      ],
      defaultSpaceId: '',
    });
    render(<ContextSelectors />);

    expect(screen.getByRole('option', { name: 'Espace commun' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Default space' })).not.toBeInTheDocument();
  });

  it("l'Espace par défaut change à chaud : l'Espace actif reste celui que l'utilisateur a choisi", () => {
    const { rerender } = render(<ContextSelectors />);
    expect(state().defaultSpaceId).toBe('espace-a');

    vi.mocked(useConfig).mockReturnValue({ ...baseConfig, defaultSpaceId: 'espace-b' });
    rerender(<ContextSelectors />);

    expect(state().defaultSpaceId).toBe('espace-b');
    expect(state().spaceId).toBe('espace-a');
  });
});

describe('<SpaceMenu /> (panneau latéral)', () => {
  beforeEach(() => {
    setContextMode('full');
    resetTestStores();
    vi.mocked(useConfig).mockReturnValue(baseConfig);
  });

  it("partage l'Espace actif avec la TopBar et referme le panneau après un changement", async () => {
    const closeMenu = vi.fn();
    render(<SpaceMenu closeMenu={closeMenu} />);
    expect(screen.getByRole('combobox', { name: 'espace' })).toHaveValue('espace-a');

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'espace' }), 'espace-b');

    expect(state().spaceId).toBe('espace-b');
    expect(closeMenu).toHaveBeenCalledTimes(1);
  });

  it("ne referme pas le panneau quand l'Espace ne change pas", async () => {
    const closeMenu = vi.fn();
    render(<SpaceMenu closeMenu={closeMenu} />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'espace' }), 'espace-a');

    expect(closeMenu).not.toHaveBeenCalled();
  });
});
