import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SITE_ID,
  DEFAULT_SITE_NAME_KEY,
  DEFAULT_SPACE_ID,
  DEFAULT_SPACE_NAME_KEY,
  systemDefaultSite,
  systemDefaultSpace,
  systemLayer,
} from './defaults';
import { isValidId } from './model';

const levels = (mode: 'off' | 'spaces' | 'full') => ({ spaces: mode !== 'off', sites: mode === 'full' });

describe('entités par défaut du système', () => {
  it('ont des identifiants techniques valides et AUCUN nom d’organisation', () => {
    expect(isValidId(DEFAULT_SPACE_ID)).toBe(true);
    expect(isValidId(DEFAULT_SITE_ID)).toBe(true);
    const all = JSON.stringify([
      systemDefaultSpace(),
      systemDefaultSite(),
      DEFAULT_SPACE_NAME_KEY,
      DEFAULT_SITE_NAME_KEY,
    ]);
    expect(all).not.toMatch(/intranet|extranet|personnel|direction|\bdsi\b|\bdrh\b/i);
  });

  it('nomment leurs entités par des clés de traduction (aucun libellé figé)', () => {
    expect(systemDefaultSpace()).toMatchObject({ nameKey: 'ctx.defaults.space.name', enabled: true });
    expect(systemDefaultSpace()).not.toHaveProperty('name');
    expect(systemDefaultSite()).toMatchObject({ nameKey: 'ctx.defaults.site.name', enabled: true, parentId: null });
  });

  it('le Site par défaut est à la racine et disponible dans tous les Espaces', () => {
    expect(systemDefaultSite().spaces).toEqual(['*']);
  });

  it('renvoient des objets neufs à chaque appel (aucun état partagé)', () => {
    const first = systemDefaultSite();
    first.spaces.push('x');
    expect(systemDefaultSite().spaces).toEqual(['*']);
  });
});

describe('systemLayer — la couche la plus basse de la structure', () => {
  it('mode off : aucune structure (le système n’existe pas)', () => {
    expect(systemLayer({ levels: levels('off'), defaultSpaceId: '' })).toEqual({});
  });

  it('mode spaces : l’Espace par défaut seul, pointé comme défaut', () => {
    const layer = systemLayer({ levels: levels('spaces'), defaultSpaceId: '' });
    expect(layer.spaces?.map((s) => s.id)).toEqual(['default']);
    expect(layer.defaultSpaceId).toBe('default');
    expect(layer).not.toHaveProperty('sites');
    expect(layer).not.toHaveProperty('defaultSiteId');
  });

  it('mode full : l’Espace par défaut ET le Site par défaut, pointés comme défauts', () => {
    const layer = systemLayer({ levels: levels('full'), defaultSpaceId: '' });
    expect(layer.spaces?.map((s) => s.id)).toEqual(['default']);
    expect(layer.sites?.items?.map((s) => s.id)).toEqual(['default']);
    expect(layer.defaultSpaceId).toBe('default');
    expect(layer.defaultSiteId).toBe('default');
  });

  it('EGEN_CTX_DEFAULT_SPACE désigne un autre Espace par défaut (le pointeur seul change)', () => {
    const layer = systemLayer({ levels: levels('spaces'), defaultSpaceId: 'espace-a' });
    expect(layer.defaultSpaceId).toBe('espace-a');
    expect(layer.spaces?.map((s) => s.id)).toEqual(['default']);
  });
});
