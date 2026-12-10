import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { defineConfigSchema, getConfig, useConfig, useExtensionSlotMeta } from '@egen-civitas/esm-framework';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);
vi.mock('@egen-civitas/ui-kit/internal', async () => (await import('../test-utils/framework-mock')).createUiKitMock());

import ContextSelectors from '../context-selectors/context-selectors.component';
import SpaceMenu from '../spaces/space-menu.component';
import { getSpacesSitesStore } from '../store/spaces-sites.store';
import { clearContextMode, setContextMode } from '../test-utils/context-mode';
import { resetTestStores } from '../test-utils/framework-mock';
import { startContextSystem } from './boot';
import { getContributionContextStore } from './contribution-context';

const MODULE = '@egen-civitas/esm-spaces-sites-app';
const config = {
  spaces: [
    { id: 'espace-a', name: 'Espace A', subtitle: '' },
    { id: 'espace-b', name: 'Espace B', subtitle: '' },
  ],
  defaultSpaceId: 'espace-a',
  sites: { items: [], route: '', listRoute: '' },
  selectors: { showSpaces: true, showSites: true },
};

/**
 * Test d'acceptation de l'INTERRUPTEUR MAÎTRE (docs/architecture-espace-site/05 §2) : éteint = rien n'est monté,
 * rien n'est lu, rien n'est écouté. C'est la preuve que « désactivé » est réellement gratuit.
 */
describe('interrupteur maître EGEN_CTX_MODE', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetTestStores();
    clearContextMode();
    // Le démarrage lit et écrit l'URL et la mémoire : chaque test repart d'un navigateur vierge.
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.mocked(useConfig).mockReturnValue(config);
    vi.mocked(getConfig).mockResolvedValue(config);
    vi.mocked(useExtensionSlotMeta).mockReturnValue({});
    Object.assign(window, { getEgenBase: () => '/', getEgenSpaBase: () => '/spa/' });
  });

  afterEach(() => {
    clearContextMode();
    vi.unstubAllGlobals();
  });

  describe.each([
    ['sans variable (défaut de déploiement)', () => clearContextMode()],
    ['EGEN_CTX_MODE=off', () => setContextMode('off')],
  ])('éteint — %s', (_label, arrange) => {
    beforeEach(() => arrange());

    it('ne monte AUCUN nœud (ni sélecteurs, ni menu d’espace)', () => {
      const { container: selectorsContainer } = render(<ContextSelectors />);
      const { container: menuContainer } = render(<SpaceMenu />);
      expect(selectorsContainer).toBeEmptyDOMElement();
      expect(menuContainer).toBeEmptyDOMElement();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    it('ne lit ni la configuration ni le registre de sites (aucun hook des enfants ne s’exécute)', () => {
      render(<ContextSelectors />);
      render(<SpaceMenu />);
      expect(useConfig).not.toHaveBeenCalled();
      expect(useExtensionSlotMeta).not.toHaveBeenCalled();
    });

    it('le démarrage ne définit pas le schéma de configuration et ne lit pas la configuration', async () => {
      startContextSystem(MODULE);
      await Promise.resolve();
      expect(defineConfigSchema).not.toHaveBeenCalled();
      expect(getConfig).not.toHaveBeenCalled();
    });

    it('publie l’état « éteint » dans le store neutre et laisse le store d’espaces vide', () => {
      startContextSystem(MODULE);
      const context = getContributionContextStore().getState();
      expect(context.enabled).toBe(false);
      expect(context.levels).toEqual({ spaces: false, sites: false });
      expect(getSpacesSitesStore().getState().spaces).toEqual([]);
      expect(getSpacesSitesStore().getState().spaceId).toBeNull();
    });

    it('ne déclenche aucune requête réseau', async () => {
      startContextSystem(MODULE);
      render(<ContextSelectors />);
      await Promise.resolve();
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe('mode spaces (Espaces seuls)', () => {
    beforeEach(() => setContextMode('spaces'));

    it('affiche le sélecteur d’Espace mais ne lit PAS le registre de sites', () => {
      render(<ContextSelectors />);
      expect(screen.getByRole('combobox', { name: 'espace' })).toBeInTheDocument();
      expect(useExtensionSlotMeta).not.toHaveBeenCalled();
    });

    it('définit le schéma, lit la configuration et publie les niveaux (sites désactivés)', async () => {
      startContextSystem(MODULE);
      await vi.waitFor(() => expect(getSpacesSitesStore().getState().spaceId).toBe('espace-a'));
      expect(defineConfigSchema).toHaveBeenCalledTimes(1);
      expect(getContributionContextStore().getState().levels).toEqual({ spaces: true, sites: false });
      expect(getContributionContextStore().getState().enabled).toBe(true);
    });
  });

  describe('mode full (Espaces + Sites)', () => {
    beforeEach(() => setContextMode('full'));

    it('affiche le sélecteur d’Espace et lit le registre de sites', () => {
      render(<ContextSelectors />);
      expect(screen.getByRole('combobox', { name: 'espace' })).toBeInTheDocument();
      expect(useExtensionSlotMeta).toHaveBeenCalled();
    });

    it('publie les deux niveaux actifs', () => {
      startContextSystem(MODULE);
      expect(getContributionContextStore().getState().levels).toEqual({ spaces: true, sites: true });
    });

    it('utilise EGEN_CTX_DEFAULT_SPACE quand la configuration ne fixe pas d’espace par défaut', async () => {
      setContextMode('full', { egenCtxDefaultSpace: 'espace-b' });
      vi.mocked(getConfig).mockResolvedValue({ ...config, defaultSpaceId: '' });
      startContextSystem(MODULE);
      await vi.waitFor(() => expect(getSpacesSitesStore().getState().spaceId).toBe('espace-b'));
    });
  });

  describe('démarrage REFUSÉ quand le système est activé sans ses noms par défaut', () => {
    it('mode spaces sans EGEN_CTX_DEFAULT_SPACE_NAME : le démarrage échoue, message explicite', () => {
      clearContextMode();
      Object.assign(window, { egenCtxMode: 'spaces' });
      expect(() => startContextSystem(MODULE)).toThrow(/EGEN_CTX_DEFAULT_SPACE_NAME/);
      expect(defineConfigSchema).not.toHaveBeenCalled();
    });

    it('mode full : les DEUX noms sont exigés (les deux variables sont citées)', () => {
      clearContextMode();
      Object.assign(window, { egenCtxMode: 'full' });
      expect(() => startContextSystem(MODULE)).toThrow(/EGEN_CTX_DEFAULT_SPACE_NAME[\s\S]*EGEN_CTX_DEFAULT_SITE_NAME/);
    });

    it('mode full avec le seul nom de l’Espace : le nom du Site manque', () => {
      clearContextMode();
      Object.assign(window, { egenCtxMode: 'full', egenCtxDefaultSpaceName: 'E' });
      expect(() => startContextSystem(MODULE)).toThrow(/EGEN_CTX_DEFAULT_SITE_NAME/);
    });

    it('mode spaces : le nom du Site n’est PAS exigé', () => {
      clearContextMode();
      Object.assign(window, { egenCtxMode: 'spaces', egenCtxDefaultSpaceName: 'E' });
      expect(() => startContextSystem(MODULE)).not.toThrow();
    });

    it('éteint : aucune exigence, aucun refus', () => {
      clearContextMode();
      expect(() => startContextSystem(MODULE)).not.toThrow();
    });
  });

  describe('démarrage de bout en bout : URL, mémoire et défaut', () => {
    beforeEach(() => {
      window.localStorage.clear();
      window.history.replaceState(null, '', '/spa/home');
      setContextMode('spaces');
    });
    afterEach(() => {
      window.localStorage.clear();
      window.history.replaceState(null, '', '/');
    });

    it('l’URL désigne l’Espace actif ; le store neutre le publie', async () => {
      window.history.replaceState(null, '', '/spa/home?space=espace-b');
      startContextSystem(MODULE);
      await vi.waitFor(() => expect(getSpacesSitesStore().getState().spaceId).toBe('espace-b'));
      expect(getContributionContextStore().getState().active.spaces).toBe('espace-b');
      expect(window.location.search).toBe('?space=espace-b');
    });

    it('sans URL ni mémoire : l’Espace par défaut de la configuration, reflété dans l’URL', async () => {
      startContextSystem(MODULE);
      await vi.waitFor(() => expect(getSpacesSitesStore().getState().spaceId).toBe('espace-a'));
      expect(window.location.search).toBe('?space=espace-a');
      expect(getContributionContextStore().getState().defaults.spaces).toBe('espace-a');
    });

    it('la mémoire du navigateur est reprise', async () => {
      window.localStorage.setItem('egen:ctx:space', 'espace-b');
      startContextSystem(MODULE);
      await vi.waitFor(() => expect(getSpacesSitesStore().getState().spaceId).toBe('espace-b'));
    });

    it('éteint : l’URL n’est jamais touchée', () => {
      setContextMode('off');
      window.history.replaceState(null, '', '/spa/home?space=espace-b');
      startContextSystem(MODULE);
      expect(window.location.search).toBe('?space=espace-b');
      expect(getSpacesSitesStore().getState().spaceId).toBeNull();
    });
  });
});
