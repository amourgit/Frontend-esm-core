import { describe, expect, it } from 'vitest';
import { makeConfig } from '../test-utils/context-fixtures';
import { resolveStructure } from './structure';

const deployment = (mode: 'off' | 'spaces' | 'full', defaultSpaceId = '') => ({
  levels: { spaces: mode !== 'off', sites: mode === 'full' },
  defaultSpaceId,
  defaultSpaceName: 'Espace de départ',
  defaultSiteName: 'Site de départ',
});
const ids = (items: Array<{ id: string }>) => items.map((i) => i.id);

describe('resolveStructure — déploiement VIDE (aucune configuration)', () => {
  it('mode off : aucune structure, le système n’existe pas', () => {
    const { config, issues } = resolveStructure({}, deployment('off'));
    expect(config.spaces).toEqual([]);
    expect(config.sites.items).toEqual([]);
    expect(config.defaultSpaceId).toBe('');
    expect(config.defaultSiteId).toBe('');
    expect(issues).toEqual([]);
  });

  it('mode spaces : l’Espace par défaut seul, actif et pointé comme défaut', () => {
    const { config, issues } = resolveStructure({}, deployment('spaces'));
    expect(ids(config.spaces)).toEqual(['default']);
    expect(config.spaces[0]).toMatchObject({ enabled: true, name: 'Espace de départ', origin: 'system' });
    expect(config.defaultSpaceId).toBe('default');
    expect(config.sites.items).toEqual([]);
    expect(config.defaultSiteId).toBe('');
    expect(issues).toEqual([]);
  });

  it('mode full : l’Espace par défaut ET le Site par défaut', () => {
    const { config, issues } = resolveStructure({}, deployment('full'));
    expect(ids(config.spaces)).toEqual(['default']);
    expect(ids(config.sites.items)).toEqual(['default']);
    expect(config.sites.items[0]).toMatchObject({
      parentId: null,
      spaces: ['*'],
      name: 'Site de départ',
      origin: 'system',
    });
    expect(config.defaultSpaceId).toBe('default');
    expect(config.defaultSiteId).toBe('default');
    expect(issues).toEqual([]);
  });

  it('accepte une configuration absente, nulle ou absurde sans lever', () => {
    for (const configRaw of [undefined, null, 42, 'x', [], { spaces: 'x' }]) {
      expect(() => resolveStructure({ configRaw }, deployment('full'))).not.toThrow();
      expect(resolveStructure({ configRaw }, deployment('full')).config.defaultSpaceId).toBe('default');
    }
  });
});

describe('resolveStructure — le défaut se configure à chaud', () => {
  it('la configuration ajoute des Espaces à côté de l’Espace par défaut du système', () => {
    const { config } = resolveStructure({ configRaw: makeConfig() }, deployment('spaces'));
    expect(ids(config.spaces)).toEqual(['default', 'espace-a', 'espace-b']);
    // Le pointeur de la configuration (defaultSpaceId) l'emporte sur celui du système.
    expect(config.defaultSpaceId).toBe('espace-a');
  });

  it('une couche haute change l’Espace par défaut (pointeur) sans supprimer l’entité système', () => {
    const { config } = resolveStructure(
      { configRaw: makeConfig(), admin: { defaultSpaceId: 'espace-b' } },
      deployment('spaces'),
    );
    expect(config.defaultSpaceId).toBe('espace-b');
    expect(ids(config.spaces)).toContain('default');
  });

  it('l’entité système se RENOMME par une couche haute de même identifiant', () => {
    const { config } = resolveStructure(
      { admin: { spaces: [{ id: 'default', name: 'Mon espace' }] } },
      deployment('spaces'),
    );
    expect(config.spaces[0]).toMatchObject({ id: 'default', name: 'Mon espace', origin: 'admin' });
  });

  it('EGEN_CTX_DEFAULT_SPACE désigne un Espace de la configuration comme défaut du déploiement', () => {
    const { config, issues } = resolveStructure(
      { configRaw: { spaces: [{ id: 'espace-a', name: 'A' }] } },
      deployment('spaces', 'espace-a'),
    );
    expect(config.defaultSpaceId).toBe('espace-a');
    expect(issues).toEqual([]);
  });

  it('EGEN_CTX_DEFAULT_SPACE inconnu : repli sur le premier Espace activé, signalé', () => {
    const { config, issues } = resolveStructure({}, deployment('spaces', 'inconnu'));
    expect(config.defaultSpaceId).toBe('default');
    expect(issues.map((i) => i.code)).toEqual(['UNKNOWN_DEFAULT_SPACE']);
  });

  it('change le Site par défaut par une couche haute (mode full)', () => {
    const { config } = resolveStructure(
      { admin: { sites: { items: [{ id: 'site-x', name: 'X' }] }, defaultSiteId: 'site-x' } },
      deployment('full'),
    );
    expect(config.defaultSiteId).toBe('site-x');
    expect(ids(config.sites.items)).toEqual(['default', 'site-x']);
  });
});

describe('resolveStructure — invariants (jamais de structure inutilisable)', () => {
  it('Espace par défaut désactivé : repli sur le premier Espace activé', () => {
    const { config, issues } = resolveStructure(
      {
        admin: {
          spaces: [
            { id: 'default', name: 'Défaut', enabled: false },
            { id: 'a', name: 'A' },
          ],
          defaultSpaceId: 'default',
        },
      },
      deployment('spaces'),
    );
    expect(config.defaultSpaceId).toBe('a');
    expect(issues.map((i) => i.code)).toEqual(['DEFAULT_SPACE_DISABLED']);
  });

  it('plus aucun Espace activé : l’entité système est RÉACTIVÉE (il en faut toujours un)', () => {
    const { config, issues } = resolveStructure(
      {
        admin: {
          spaces: [
            { id: 'default', name: 'Défaut', enabled: false },
            { id: 'a', name: 'A', enabled: false },
          ],
        },
      },
      deployment('spaces'),
    );
    expect(config.spaces.find((s) => s.id === 'default')?.enabled).toBe(true);
    expect(config.defaultSpaceId).toBe('default');
    expect(issues.map((i) => i.code)).toContain('NO_ENABLED_SPACE');
  });

  it('plus aucun Site activé en mode full : le Site par défaut du système est réactivé', () => {
    const { config, issues } = resolveStructure(
      { admin: { sites: { items: [{ id: 'default', name: 'D', enabled: false }] } } },
      deployment('full'),
    );
    expect(config.sites.items.find((s) => s.id === 'default')?.enabled).toBe(true);
    expect(config.defaultSiteId).toBe('default');
    expect(issues.map((i) => i.code)).toContain('NO_ENABLED_SITE');
  });

  it('en mode spaces, les Sites sont ignorés des invariants (aucun site exigé)', () => {
    const { config, issues } = resolveStructure({ configRaw: { sites: { items: [] } } }, deployment('spaces'));
    expect(config.defaultSiteId).toBe('');
    expect(issues).toEqual([]);
  });
});
