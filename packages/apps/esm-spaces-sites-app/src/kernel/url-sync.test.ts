import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readSpaceFromUrl, subscribeUrl, urlWithSpace, writeSpaceToUrl, type UrlSyncOptions } from './url-sync';

const on: UrlSyncOptions = { enabled: true, param: 'space' };
const off: UrlSyncOptions = { enabled: false, param: 'space' };
const loc = (pathname: string, search = '', hash = '') => ({ pathname, search, hash });

describe('readSpaceFromUrl — l’Espace désigné par l’URL', () => {
  it('lit le paramètre', () => {
    expect(readSpaceFromUrl({ search: '?space=espace-a' }, on)).toBe('espace-a');
    expect(readSpaceFromUrl({ search: '?x=1&space=espace-b&y=2' }, on)).toBe('espace-b');
  });

  it('absent ou vide : null', () => {
    expect(readSpaceFromUrl({ search: '' }, on)).toBeNull();
    expect(readSpaceFromUrl({ search: '?space=' }, on)).toBeNull();
    expect(readSpaceFromUrl({ search: '?autre=espace-a' }, on)).toBeNull();
  });

  it('une valeur d’URL est une entrée NON FIABLE : seul un identifiant valide est retenu', () => {
    for (const value of ['Espace A', '<script>', '../../x', 'a&b', 'x'.repeat(65), '-a', '%00']) {
      expect(readSpaceFromUrl({ search: `?space=${encodeURIComponent(value)}` }, on)).toBeNull();
    }
  });

  it('utilise le nom de paramètre configuré', () => {
    expect(readSpaceFromUrl({ search: '?sp=espace-a' }, { enabled: true, param: 'sp' })).toBe('espace-a');
    expect(readSpaceFromUrl({ search: '?space=espace-a' }, { enabled: true, param: 'sp' })).toBeNull();
  });

  it('synchronisation coupée : jamais de lecture', () => {
    expect(readSpaceFromUrl({ search: '?space=espace-a' }, off)).toBeNull();
  });
});

describe('urlWithSpace — la nouvelle adresse', () => {
  it('ajoute le paramètre en PRÉSERVANT chemin, autres paramètres et ancre', () => {
    expect(urlWithSpace(loc('/spa/home', '?autre=1', '#ancre'), 'espace-a', on)).toBe(
      '/spa/home?autre=1&space=espace-a#ancre',
    );
  });

  it('remplace une valeur existante', () => {
    expect(urlWithSpace(loc('/p', '?space=espace-a&x=1'), 'espace-b', on)).toBe('/p?space=espace-b&x=1');
  });

  it('ANTI-BOUCLE : retourne null quand l’URL porte déjà la bonne valeur', () => {
    expect(urlWithSpace(loc('/p', '?space=espace-a'), 'espace-a', on)).toBeNull();
    expect(urlWithSpace(loc('/p', ''), null, on)).toBeNull();
  });

  it('spaceId nul retire le paramètre (et le « ? » quand il ne reste rien)', () => {
    expect(urlWithSpace(loc('/p', '?space=espace-a'), null, on)).toBe('/p');
    expect(urlWithSpace(loc('/p', '?space=espace-a&x=1', '#h'), null, on)).toBe('/p?x=1#h');
  });

  it('ne touche jamais le chemin d’un site (/sites/{id}/…)', () => {
    expect(urlWithSpace(loc('/spa/sites/site-1/applications', ''), 'espace-a', on)).toBe(
      '/spa/sites/site-1/applications?space=espace-a',
    );
  });
});

describe('writeSpaceToUrl — écriture par replaceState', () => {
  beforeEach(() => window.history.replaceState(null, '', '/spa/home?autre=1#ancre'));
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('écrit avec replaceState (jamais pushState : une bascule d’Espace n’est pas une navigation)', () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    const push = vi.spyOn(window.history, 'pushState');
    const lengthBefore = window.history.length;
    expect(writeSpaceToUrl('espace-a', on)).toBe(true);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(lengthBefore);
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      '/spa/home?autre=1&space=espace-a#ancre',
    );
    replace.mockRestore();
    push.mockRestore();
  });

  it('UNE SEULE écriture pour un même changement, aucune si l’URL est déjà correcte', () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    expect(writeSpaceToUrl('espace-a', on)).toBe(true);
    expect(writeSpaceToUrl('espace-a', on)).toBe(false);
    expect(writeSpaceToUrl('espace-a', on)).toBe(false);
    expect(replace).toHaveBeenCalledTimes(1);
    replace.mockRestore();
  });

  it('conserve l’état d’historique existant', () => {
    window.history.replaceState({ cle: 'valeur' }, '', window.location.href);
    writeSpaceToUrl('espace-b', on);
    expect(window.history.state).toEqual({ cle: 'valeur' });
  });

  it('synchronisation coupée : aucune écriture', () => {
    const replace = vi.spyOn(window.history, 'replaceState');
    expect(writeSpaceToUrl('espace-a', off)).toBe(false);
    expect(replace).not.toHaveBeenCalled();
    replace.mockRestore();
  });

  it('un paramètre renommé est écrit sous son nom', () => {
    writeSpaceToUrl('espace-a', { enabled: true, param: 'sp' });
    expect(window.location.search).toBe('?autre=1&sp=espace-a');
  });

  it('relire ce qu’on vient d’écrire donne le même Espace (aller-retour)', () => {
    writeSpaceToUrl('espace-b', on);
    expect(readSpaceFromUrl(window.location, on)).toBe('espace-b');
  });
});

describe('subscribeUrl', () => {
  it('notifie sur popstate et sur le routage single-spa, puis se désabonne', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeUrl(listener);
    window.dispatchEvent(new Event('popstate'));
    window.dispatchEvent(new Event('single-spa:routing-event'));
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    window.dispatchEvent(new Event('popstate'));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
