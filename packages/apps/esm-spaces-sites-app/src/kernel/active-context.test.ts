import { describe, expect, it } from 'vitest';
import { type SiteNode } from '../store/spaces-sites.store';
import { resolveActive, type ActiveContextInput } from './active-context';

const site = (id: string, spaces?: string[], parentId?: string): SiteNode => ({
  id,
  name: id,
  ...(spaces ? { spaces } : {}),
  ...(parentId ? { parentId } : {}),
});

const base: ActiveContextInput = {
  levels: { spaces: true, sites: true },
  spaceIds: ['default', 'espace-a', 'espace-b'],
  sites: [
    site('default'),
    site('site-a', ['espace-a']),
    site('site-b', ['espace-b']),
    site('site-a-1', undefined, 'site-a'),
  ],
  defaults: { space: 'default', site: 'default' },
};
const resolve = (patch: Partial<ActiveContextInput> = {}) => resolveActive({ ...base, ...patch });

describe('resolveActive — niveaux éteints', () => {
  it('système éteint : ni Espace ni Site (le système n’existe pas)', () => {
    expect(resolve({ levels: { spaces: false, sites: false }, fromUrl: { space: 'espace-a' } })).toEqual({
      spaceId: null,
      siteId: null,
    });
  });

  it('mode spaces : un Espace, jamais de Site', () => {
    expect(resolve({ levels: { spaces: true, sites: false }, fromUrl: { site: 'site-a' } })).toEqual({
      spaceId: 'default',
      siteId: null,
    });
  });
});

describe('resolveActive — Espace : URL > courant > mémoire > défaut > premier', () => {
  it('sans rien d’autre : l’Espace PAR DÉFAUT (jamais « aucun »)', () => {
    expect(resolve().spaceId).toBe('default');
  });

  it('l’URL prime sur tout', () => {
    expect(
      resolve({ fromUrl: { space: 'espace-b' }, current: { space: 'espace-a' }, remembered: { space: 'espace-a' } })
        .spaceId,
    ).toBe('espace-b');
  });

  it('puis le choix courant', () => {
    expect(resolve({ current: { space: 'espace-a' }, remembered: { space: 'espace-b' } }).spaceId).toBe('espace-a');
  });

  it('puis la mémoire du navigateur', () => {
    expect(resolve({ remembered: { space: 'espace-b' } }).spaceId).toBe('espace-b');
  });

  it('puis l’Espace par défaut, puis le premier Espace', () => {
    expect(resolve({ defaults: { space: 'espace-b' } }).spaceId).toBe('espace-b');
    expect(resolve({ defaults: { space: 'inconnu' } }).spaceId).toBe('default');
    expect(resolve({ defaults: { space: null }, spaceIds: ['x', 'y'] }).spaceId).toBe('x');
  });

  it('un choix INVALIDE (inconnu, désactivé donc absent de la liste) est écarté, jamais retenu', () => {
    expect(
      resolve({ fromUrl: { space: 'inconnu' }, current: { space: 'desactive' }, remembered: { space: 'espace-b' } })
        .spaceId,
    ).toBe('espace-b');
    expect(resolve({ fromUrl: { space: '' }, remembered: { space: null } }).spaceId).toBe('default');
  });

  it('aucun Espace activé : null (situation que la validation de structure empêche)', () => {
    expect(resolve({ spaceIds: [], defaults: { space: 'default' } })).toEqual({ spaceId: null, siteId: null });
  });
});

describe('resolveActive — Site : URL > courant > défaut > premier visible', () => {
  it('sans rien d’autre : le Site PAR DÉFAUT (plus de « tous les sites »)', () => {
    expect(resolve().siteId).toBe('default');
  });

  it('l’URL prime quand le site est visible dans l’Espace retenu', () => {
    expect(resolve({ fromUrl: { space: 'espace-a', site: 'site-a' } }).siteId).toBe('site-a');
    expect(resolve({ fromUrl: { space: 'espace-a', site: 'site-a-1' } }).siteId).toBe('site-a-1');
  });

  it('un site de l’URL hors de l’Espace retenu est écarté : retour au Site par défaut', () => {
    expect(resolve({ fromUrl: { space: 'espace-a', site: 'site-b' } }).siteId).toBe('default');
  });

  it('changer d’Espace remplace un site actif devenu invisible par le Site par défaut', () => {
    expect(resolve({ current: { space: 'espace-b', site: 'site-a' } }).siteId).toBe('default');
    expect(resolve({ current: { space: 'espace-a', site: 'site-a' } }).siteId).toBe('site-a');
  });

  it('le site n’est JAMAIS mémorisé : seule la mémoire d’Espace existe', () => {
    expect(resolve({ remembered: { space: 'espace-a' } }).siteId).toBe('default');
  });

  it('le Site par défaut introuvable : le premier site visible', () => {
    expect(resolve({ defaults: { space: 'default', site: 'inconnu' } }).siteId).toBe('default');
    expect(resolve({ sites: [site('x'), site('y')], defaults: { space: 'default', site: 'inconnu' } }).siteId).toBe(
      'x',
    );
  });

  it('aucun site visible : null', () => {
    expect(resolve({ sites: [] }).siteId).toBeNull();
    expect(resolve({ sites: [site('s', ['autre'])], defaults: { space: 'default', site: 's' } }).siteId).toBeNull();
  });
});

describe('resolveActive — pureté', () => {
  it('ne mute pas l’entrée et est déterministe', () => {
    const input = { ...base, fromUrl: { space: 'espace-a', site: 'site-a' } };
    const snapshot = JSON.parse(JSON.stringify(input));
    expect(resolveActive(input)).toEqual(resolveActive(input));
    expect(input).toEqual(snapshot);
  });

  it('jamais null en mode actif quand l’Espace et le Site par défaut existent (invariant de la règle d’amorçage)', () => {
    for (const fromUrl of [undefined, { space: 'x' }, { space: 'espace-b', site: 'zzz' }]) {
      const active = resolve({ fromUrl });
      expect(active.spaceId).not.toBeNull();
      expect(active.siteId).not.toBeNull();
    }
  });
});
