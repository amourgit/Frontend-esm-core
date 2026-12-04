import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_ID, DEFAULT_SPACE_ID, systemDefaultSite, systemDefaultSpace, systemLayer } from './defaults';
import { isValidId } from './model';

const levels = (mode: 'off' | 'spaces' | 'full') => ({ spaces: mode !== 'off', sites: mode === 'full' });
const names = { defaultSpaceName: 'Nom de l’espace', defaultSiteName: 'Nom du site' };

describe('entités par défaut du système', () => {
  it('ont des identifiants techniques valides et AUCUN libellé ni nom d’organisation dans le code', () => {
    expect(isValidId(DEFAULT_SPACE_ID)).toBe(true);
    expect(isValidId(DEFAULT_SITE_ID)).toBe(true);
    expect(DEFAULT_SPACE_ID).toBe('default');
    expect(DEFAULT_SITE_ID).toBe('default');
  });

  it('portent le nom fourni par le DÉPLOIEMENT (aucune clé de traduction, aucun libellé figé)', () => {
    expect(systemDefaultSpace('Mon espace')).toMatchObject({ id: 'default', name: 'Mon espace', enabled: true });
    expect(systemDefaultSpace('Mon espace')).not.toHaveProperty('nameKey');
    expect(systemDefaultSite('Mon site')).toMatchObject({
      id: 'default',
      name: 'Mon site',
      enabled: true,
      parentId: null,
    });
    expect(systemDefaultSite('Mon site')).not.toHaveProperty('nameKey');
  });

  it('le Site par défaut est à la racine et disponible dans tous les Espaces', () => {
    expect(systemDefaultSite('S').spaces).toEqual(['*']);
  });

  it('renvoient des objets neufs à chaque appel (aucun état partagé)', () => {
    const first = systemDefaultSite('S');
    first.spaces.push('x');
    expect(systemDefaultSite('S').spaces).toEqual(['*']);
  });
});

describe('systemLayer — la couche la plus basse de la structure', () => {
  it('mode off : aucune structure (le système n’existe pas)', () => {
    expect(systemLayer({ levels: levels('off'), defaultSpaceId: '', ...names })).toEqual({});
  });

  it('mode spaces : l’Espace par défaut seul, nommé par le déploiement, pointé comme défaut', () => {
    const layer = systemLayer({ levels: levels('spaces'), defaultSpaceId: '', ...names });
    expect(layer.spaces?.map((s) => [s.id, s.name])).toEqual([['default', 'Nom de l’espace']]);
    expect(layer.defaultSpaceId).toBe('default');
    expect(layer).not.toHaveProperty('sites');
    expect(layer).not.toHaveProperty('defaultSiteId');
  });

  it('mode full : l’Espace par défaut ET le Site par défaut, nommés par le déploiement', () => {
    const layer = systemLayer({ levels: levels('full'), defaultSpaceId: '', ...names });
    expect(layer.spaces?.map((s) => [s.id, s.name])).toEqual([['default', 'Nom de l’espace']]);
    expect(layer.sites?.items?.map((s) => [s.id, s.name])).toEqual([['default', 'Nom du site']]);
    expect(layer.defaultSpaceId).toBe('default');
    expect(layer.defaultSiteId).toBe('default');
  });

  it('EGEN_CTX_DEFAULT_SPACE désigne un autre Espace par défaut (le pointeur seul change)', () => {
    const layer = systemLayer({ levels: levels('spaces'), defaultSpaceId: 'espace-a', ...names });
    expect(layer.defaultSpaceId).toBe('espace-a');
    expect(layer.spaces?.map((s) => s.id)).toEqual(['default']);
  });
});
