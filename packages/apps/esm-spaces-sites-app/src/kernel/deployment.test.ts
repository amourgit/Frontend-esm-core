import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DeploymentError,
  NAME_MAX_LENGTH,
  assertDeploymentValid,
  isContextEnabled,
  nameProblem,
  readDeployment,
  resetDeploymentCache,
} from './deployment';

const WINDOW_KEYS = [
  'egenCtxMode',
  'egenCtxDefaultSpace',
  'egenCtxDefaultSpaceName',
  'egenCtxDefaultSiteName',
  'egenCtxPreset',
  'egenCtxBootstrapUrl',
  'egenCtxAdmin',
  'egenCtxAdminPrivilege',
  'egenCtxLock',
  'egenCtxPersist',
  'egenCtxPersistUrl',
  'egenCtxRemember',
  'egenCtxUrlSync',
  'egenCtxSpaceParam',
  'egenCtxTenantScoped',
] as const;

const setWindow = (values: Record<string, unknown>) => Object.assign(window, values);

describe('readDeployment — réglages de déploiement du système de contexte', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    for (const key of WINDOW_KEYS) delete (window as unknown as Record<string, unknown>)[key];
    resetDeploymentCache();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
  });

  describe('défauts (aucune variable)', () => {
    it('le système est éteint et rien ne laisse supposer un contexte actif', () => {
      expect(readDeployment()).toEqual({
        mode: 'off',
        levels: { spaces: false, sites: false },
        defaultSpaceId: '',
        defaultSpaceName: '',
        defaultSiteName: '',
        problems: [],
        preset: '',
        bootstrapUrl: '',
        adminEnabled: false,
        adminPrivilege: 'context.admin',
        locked: false,
        persist: 'memory',
        persistUrl: '',
        remember: true,
        urlSync: true,
        spaceParam: 'space',
        tenantScoped: false,
      });
      expect(isContextEnabled()).toBe(false);
      expect(warn).not.toHaveBeenCalled();
    });

    it('traite les valeurs vides ou blanches comme absentes', () => {
      setWindow({ egenCtxMode: '  ', egenCtxPersist: '', egenCtxSpaceParam: '' });
      expect(readDeployment().mode).toBe('off');
      expect(readDeployment().persist).toBe('memory');
      expect(readDeployment().spaceParam).toBe('space');
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('interrupteur maître et niveaux', () => {
    it.each([
      ['off', { spaces: false, sites: false }, false],
      ['spaces', { spaces: true, sites: false }, true],
      ['full', { spaces: true, sites: true }, true],
    ] as const)('mode %s → niveaux %j, activé=%s', (mode, levels, enabled) => {
      setWindow({ egenCtxMode: mode });
      expect(readDeployment().mode).toBe(mode);
      expect(readDeployment().levels).toEqual(levels);
      expect(isContextEnabled()).toBe(enabled);
    });

    it('ignore la casse et les espaces autour du mode', () => {
      setWindow({ egenCtxMode: '  FULL ' });
      expect(readDeployment().mode).toBe('full');
    });

    it('une valeur inconnue retombe sur « off » avec UN SEUL avertissement', () => {
      setWindow({ egenCtxMode: 'ful' });
      // `{}` force une relecture complète de window (pas de cache) : l'avertissement ne doit pas se répéter.
      expect(readDeployment({}).mode).toBe('off');
      expect(readDeployment({}).mode).toBe('off');
      expect(readDeployment().mode).toBe('off');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0][0])).toContain('EGEN_CTX_MODE="ful"');
    });
  });

  describe('administration', () => {
    it('est disponible par défaut quand le système est actif', () => {
      setWindow({ egenCtxMode: 'spaces' });
      expect(readDeployment().adminEnabled).toBe(true);
    });

    it('peut être supprimée par EGEN_CTX_ADMIN=off', () => {
      setWindow({ egenCtxMode: 'full', egenCtxAdmin: 'off' });
      expect(readDeployment().adminEnabled).toBe(false);
    });

    it("n'existe jamais quand le système est éteint, même avec EGEN_CTX_ADMIN=on", () => {
      setWindow({ egenCtxMode: 'off', egenCtxAdmin: 'on' });
      expect(readDeployment().adminEnabled).toBe(false);
    });

    it('lit le privilège exigé', () => {
      setWindow({ egenCtxAdminPrivilege: 'ctx.manage' });
      expect(readDeployment().adminPrivilege).toBe('ctx.manage');
    });
  });

  describe('booléens', () => {
    it.each(['false', '0', 'FALSE', 'False', 'no', 'off'])('« %s » est faux', (value) => {
      setWindow({ egenCtxRemember: value, egenCtxUrlSync: value });
      expect(readDeployment().remember).toBe(false);
      expect(readDeployment().urlSync).toBe(false);
    });

    it.each(['true', '1', 'TRUE', 'yes', 'oui'])('« %s » est vrai', (value) => {
      setWindow({ egenCtxLock: value, egenCtxTenantScoped: value });
      expect(readDeployment().locked).toBe(true);
      expect(readDeployment().tenantScoped).toBe(true);
    });

    it('accepte un booléen natif posé sur window (intégrations)', () => {
      setWindow({ egenCtxLock: true, egenCtxRemember: false });
      expect(readDeployment().locked).toBe(true);
      expect(readDeployment().remember).toBe(false);
    });
  });

  describe('persistance', () => {
    it.each(['memory', 'local'])('accepte « %s »', (kind) => {
      setWindow({ egenCtxPersist: kind });
      expect(readDeployment().persist).toBe(kind);
    });

    it('accepte « http » avec une URL', () => {
      setWindow({ egenCtxPersist: 'http', egenCtxPersistUrl: '/ctx' });
      expect(readDeployment().persist).toBe('http');
      expect(readDeployment().persistUrl).toBe('/ctx');
      expect(warn).not.toHaveBeenCalled();
    });

    it('« http » sans URL retombe sur « memory » avec un avertissement', () => {
      setWindow({ egenCtxPersist: 'http' });
      expect(readDeployment().persist).toBe('memory');
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('une valeur inconnue retombe sur « memory » avec un avertissement', () => {
      setWindow({ egenCtxPersist: 'cloud' });
      expect(readDeployment().persist).toBe('memory');
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('paramètre d’URL de l’Espace', () => {
    it('accepte un nom valide', () => {
      setWindow({ egenCtxSpaceParam: 'sp' });
      expect(readDeployment().spaceParam).toBe('sp');
    });

    it.each(['1abc', 'a b', 'a&b=c', 'x'.repeat(33), '?space'])(
      'refuse « %s » (défaut utilisé, avertissement)',
      (value) => {
        setWindow({ egenCtxSpaceParam: value });
        expect(readDeployment().spaceParam).toBe('space');
        expect(warn).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe('structure initiale', () => {
    it("lit l'espace par défaut, le gabarit intégré et le gabarit externe", () => {
      setWindow({ egenCtxDefaultSpace: 'espace-a', egenCtxPreset: 'empty', egenCtxBootstrapUrl: '/c.json' });
      const d = readDeployment();
      expect(d.defaultSpaceId).toBe('espace-a');
      expect(d.preset).toBe('empty');
      expect(d.bootstrapUrl).toBe('/c.json');
    });
  });

  describe('surcharges (overrides)', () => {
    it('ont priorité sur window', () => {
      setWindow({ egenCtxMode: 'off', egenCtxLock: 'false' });
      const d = readDeployment({ mode: 'full', locked: true });
      expect(d.mode).toBe('full');
      expect(d.locked).toBe(true);
    });

    it('dérivent toujours les niveaux du mode final', () => {
      expect(readDeployment({ mode: 'spaces' }).levels).toEqual({ spaces: true, sites: false });
      expect(readDeployment({ mode: 'off' }).levels).toEqual({ spaces: false, sites: false });
    });

    it("n'activent jamais l'administration quand le mode est « off »", () => {
      expect(readDeployment({ mode: 'off', adminEnabled: true }).adminEnabled).toBe(false);
    });

    it('ignorent les valeurs `undefined` (on garde la valeur de window)', () => {
      setWindow({ egenCtxDefaultSpace: 'espace-a' });
      expect(readDeployment({ defaultSpaceId: undefined }).defaultSpaceId).toBe('espace-a');
    });

    it('ne polluent pas le cache de la lecture sans argument', () => {
      setWindow({ egenCtxMode: 'off' });
      readDeployment({ mode: 'full' });
      expect(readDeployment().mode).toBe('off');
    });

    it('appliquent la même cohérence « http sans URL »', () => {
      expect(readDeployment({ persist: 'http' }).persist).toBe('memory');
    });
  });

  describe('mémoïsation', () => {
    it("la lecture sans argument est mémoïsée jusqu'à la réinitialisation", () => {
      setWindow({ egenCtxMode: 'full' });
      expect(readDeployment().mode).toBe('full');
      setWindow({ egenCtxMode: 'off' });
      expect(readDeployment().mode).toBe('full');
      resetDeploymentCache();
      expect(readDeployment().mode).toBe('off');
    });
  });

  describe('noms par défaut — OBLIGATOIRES dès que le système est actif', () => {
    const variables = (d: ReturnType<typeof readDeployment>) => d.problems.map((p) => p.variable);

    it('éteint : rien n’est exigé', () => {
      expect(readDeployment().problems).toEqual([]);
      setWindow({ egenCtxMode: 'off' });
      expect(readDeployment({}).problems).toEqual([]);
    });

    it('mode spaces : seul le nom de l’Espace est exigé', () => {
      setWindow({ egenCtxMode: 'spaces' });
      expect(variables(readDeployment())).toEqual(['EGEN_CTX_DEFAULT_SPACE_NAME']);
      setWindow({ egenCtxDefaultSpaceName: 'Mon espace' });
      expect(readDeployment({}).problems).toEqual([]);
      expect(readDeployment({}).defaultSpaceName).toBe('Mon espace');
    });

    it('mode full : le nom de l’Espace ET celui du Site sont exigés', () => {
      setWindow({ egenCtxMode: 'full' });
      expect(variables(readDeployment())).toEqual(['EGEN_CTX_DEFAULT_SPACE_NAME', 'EGEN_CTX_DEFAULT_SITE_NAME']);
      setWindow({ egenCtxDefaultSpaceName: 'E' });
      expect(variables(readDeployment({}))).toEqual(['EGEN_CTX_DEFAULT_SITE_NAME']);
      setWindow({ egenCtxDefaultSiteName: 'S' });
      expect(readDeployment({}).problems).toEqual([]);
    });

    it('un nom blanc, trop long ou contenant des caractères interdits est un problème', () => {
      expect(nameProblem('   ')).toBe('absente ou vide');
      expect(nameProblem('x'.repeat(NAME_MAX_LENGTH + 1))).toMatch(/trop longue/);
      expect(nameProblem('a<b')).toMatch(/interdit/);
      expect(nameProblem('a\nb')).toMatch(/interdit/);
      expect(nameProblem('Zone « partagée » d’équipe')).toBeNull();
      expect(nameProblem('x'.repeat(NAME_MAX_LENGTH))).toBeNull();
    });

    it('les surcharges peuvent fournir les noms', () => {
      setWindow({ egenCtxMode: 'full' });
      const d = readDeployment({ defaultSpaceName: 'E', defaultSiteName: 'S' });
      expect(d.problems).toEqual([]);
      expect(d.defaultSiteName).toBe('S');
    });

    it('assertDeploymentValid refuse de démarrer avec la liste EXACTE des variables en cause', () => {
      setWindow({ egenCtxMode: 'full' });
      expect(() => assertDeploymentValid(readDeployment())).toThrow(DeploymentError);
      try {
        assertDeploymentValid(readDeployment());
      } catch (error) {
        const message = (error as Error).message;
        expect(message).toContain('DÉMARRAGE REFUSÉ');
        expect(message).toContain('EGEN_CTX_MODE=full');
        expect(message).toContain('EGEN_CTX_DEFAULT_SPACE_NAME');
        expect(message).toContain('EGEN_CTX_DEFAULT_SITE_NAME');
        expect(message).toContain('EGEN_CTX_MODE=off');
        expect((error as DeploymentError).problems).toHaveLength(2);
      }
    });

    it('assertDeploymentValid ne fait rien quand tout est fourni, ni quand le système est éteint', () => {
      setWindow({ egenCtxMode: 'full', egenCtxDefaultSpaceName: 'E', egenCtxDefaultSiteName: 'S' });
      expect(() => assertDeploymentValid(readDeployment())).not.toThrow();
      expect(() => assertDeploymentValid(readDeployment({ mode: 'off' }))).not.toThrow();
    });
  });
});
