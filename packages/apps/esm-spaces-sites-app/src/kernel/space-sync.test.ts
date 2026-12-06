import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);

import { getSpacesSitesStore, initializeSpaces, setActiveSpace } from '../store/spaces-sites.store';
import { resetTestStores } from '../test-utils/framework-mock';
import { REMEMBER_KEY } from './remember';
import { applyInitialSpace, startSpaceSync } from './space-sync';

const deployment = (patch: Partial<Parameters<typeof applyInitialSpace>[0]> = {}) => ({
  levels: { spaces: true, sites: false },
  urlSync: true,
  spaceParam: 'space',
  remember: true,
  tenantScoped: false,
  ...patch,
});
const SPACES = [
  { id: 'default', name: 'Défaut' },
  { id: 'espace-a', name: 'A' },
  { id: 'espace-b', name: 'B' },
];
const state = () => getSpacesSitesStore().getState();
const url = () => window.location.pathname + window.location.search + window.location.hash;

describe('synchronisation de l’Espace actif : store ⇄ URL ⇄ mémoire', () => {
  let stop: () => void;

  beforeEach(() => {
    resetTestStores();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/spa/home?autre=1#ancre');
    initializeSpaces(SPACES, 'default');
    stop = () => undefined;
  });

  afterEach(() => {
    stop();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  describe('au démarrage : URL > courant > mémoire > défaut', () => {
    it('sans URL ni mémoire : l’Espace PAR DÉFAUT, reflété dans l’URL et mémorisé', () => {
      applyInitialSpace(deployment());
      expect(state().spaceId).toBe('default');
      expect(url()).toBe('/spa/home?autre=1&space=default#ancre');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('default');
    });

    it('la MÉMOIRE du navigateur est reprise', () => {
      window.localStorage.setItem(REMEMBER_KEY, 'espace-b');
      applyInitialSpace(deployment());
      expect(state().spaceId).toBe('espace-b');
    });

    it('l’URL PRIME sur la mémoire', () => {
      window.localStorage.setItem(REMEMBER_KEY, 'espace-b');
      window.history.replaceState(null, '', '/spa/home?space=espace-a');
      applyInitialSpace(deployment());
      expect(state().spaceId).toBe('espace-a');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('espace-a');
    });

    it('un Espace inconnu ou invalide dans l’URL est ignoré (on ne le recopie jamais)', () => {
      for (const value of ['inconnu', 'Espace%20A', '%3Cscript%3E']) {
        resetTestStores();
        initializeSpaces(SPACES, 'default');
        window.history.replaceState(null, '', `/spa/home?space=${value}`);
        applyInitialSpace(deployment());
        expect(state().spaceId).toBe('default');
        expect(url()).toBe('/spa/home?space=default');
      }
    });

    it('un Espace mémorisé qui n’existe plus est ignoré', () => {
      window.localStorage.setItem(REMEMBER_KEY, 'supprime');
      applyInitialSpace(deployment());
      expect(state().spaceId).toBe('default');
    });

    it('l’Espace par défaut posé par l’initialisation du store ne masque PAS la mémoire du navigateur', () => {
      expect(state().spaceId).toBe('default');
      window.localStorage.setItem(REMEMBER_KEY, 'espace-a');
      applyInitialSpace(deployment());
      expect(state().spaceId).toBe('espace-a');
    });

    it('niveau « Espaces » éteint : aucune lecture, aucune écriture', () => {
      window.history.replaceState(null, '', '/spa/home?space=espace-a');
      applyInitialSpace(deployment({ levels: { spaces: false, sites: false } }));
      expect(url()).toBe('/spa/home?space=espace-a');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBeNull();
    });

    it('EGEN_CTX_URL_SYNC faux : l’URL n’est ni lue ni écrite (la mémoire reste active)', () => {
      window.history.replaceState(null, '', '/spa/home?space=espace-a');
      applyInitialSpace(deployment({ urlSync: false }));
      expect(state().spaceId).toBe('default');
      expect(url()).toBe('/spa/home?space=espace-a');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('default');
    });

    it('EGEN_CTX_REMEMBER faux : la mémoire n’est ni lue ni écrite (l’URL reste active)', () => {
      window.localStorage.setItem(REMEMBER_KEY, 'espace-b');
      applyInitialSpace(deployment({ remember: false }));
      expect(state().spaceId).toBe('default');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('espace-b');
      expect(url()).toContain('space=default');
    });

    it('le nom du paramètre d’URL est configurable', () => {
      window.history.replaceState(null, '', '/spa/home?sp=espace-a');
      applyInitialSpace(deployment({ spaceParam: 'sp' }));
      expect(state().spaceId).toBe('espace-a');
    });
  });

  describe('après le démarrage', () => {
    it('un changement d’Espace dans le store met à jour l’URL et la mémoire — UNE seule écriture, sans boucle', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      const replace = vi.spyOn(window.history, 'replaceState');
      setActiveSpace('espace-b');
      expect(url()).toBe('/spa/home?autre=1&space=espace-b#ancre');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('espace-b');
      expect(replace).toHaveBeenCalledTimes(1);
      setActiveSpace('espace-b');
      expect(replace).toHaveBeenCalledTimes(1);
      replace.mockRestore();
    });

    it('n’utilise JAMAIS pushState : changer d’Espace n’est pas une navigation', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      const push = vi.spyOn(window.history, 'pushState');
      const before = window.history.length;
      setActiveSpace('espace-a');
      setActiveSpace('espace-b');
      expect(push).not.toHaveBeenCalled();
      expect(window.history.length).toBe(before);
      push.mockRestore();
    });

    it('un changement d’URL (Précédent/Suivant) met à jour le store', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      window.history.replaceState(null, '', '/spa/home?space=espace-a');
      window.dispatchEvent(new Event('popstate'));
      expect(state().spaceId).toBe('espace-a');
      expect(window.localStorage.getItem(REMEMBER_KEY)).toBe('espace-a');
    });

    it('un Espace inconnu dans la nouvelle URL est ignoré', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      window.history.replaceState(null, '', '/spa/home?space=inconnu');
      window.dispatchEvent(new Event('popstate'));
      expect(state().spaceId).toBe('default');
    });

    it('URL → store n’écrit PAS l’URL en retour (anti-boucle)', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      window.history.replaceState(null, '', '/spa/home?space=espace-b');
      const replace = vi.spyOn(window.history, 'replaceState');
      window.dispatchEvent(new Event('popstate'));
      expect(state().spaceId).toBe('espace-b');
      expect(replace).not.toHaveBeenCalled();
      replace.mockRestore();
    });

    it('une navigation qui retire le paramètre ne change pas l’Espace actif', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      setActiveSpace('espace-a');
      window.history.replaceState(null, '', '/spa/autre-page');
      window.dispatchEvent(new Event('single-spa:routing-event'));
      expect(state().spaceId).toBe('espace-a');
    });

    it('après l’arrêt, plus rien n’est synchronisé', () => {
      applyInitialSpace(deployment());
      stop = startSpaceSync(deployment());
      stop();
      setActiveSpace('espace-b');
      expect(url()).toContain('space=default');
      window.history.replaceState(null, '', '/spa/home?space=espace-a');
      window.dispatchEvent(new Event('popstate'));
      expect(state().spaceId).toBe('espace-b');
    });

    it('niveau « Espaces » éteint : aucune synchronisation n’est démarrée', () => {
      stop = startSpaceSync(deployment({ levels: { spaces: false, sites: false } }));
      setActiveSpace('espace-b');
      expect(url()).toBe('/spa/home?autre=1#ancre');
    });
  });
});
