import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);

import { resetTestStores } from '../test-utils/framework-mock';
import {
  CONTRIBUTION_CONTEXT_STORE,
  DISABLED_CONTEXT,
  contextFromDeployment,
  deriveContributionContext,
  startContextPublisher,
  getContributionContextStore,
  publishContributionContext,
} from './contribution-context';
import {
  initializeSpaces,
  setActiveSite,
  setActiveSpace,
  setContextLevels,
  setSites,
} from '../store/spaces-sites.store';
import { readDeployment } from './deployment';

const state = () => getContributionContextStore().getState();

describe('store neutre du contexte de contribution', () => {
  beforeEach(() => resetTestStores());

  it("s'appelle `egen-contribution-context` : le contrat public lu sans dépendance de code", () => {
    expect(CONTRIBUTION_CONTEXT_STORE).toBe('egen-contribution-context');
  });

  it('démarre dans l’état « éteint » : rien de filtré, aucun niveau actif', () => {
    expect(state()).toEqual(DISABLED_CONTEXT);
    expect(state().enabled).toBe(false);
    expect(state().levels).toEqual({ spaces: false, sites: false });
    expect(state().overrides).toEqual({});
    expect(state().version).toBe(1);
  });

  it.each([
    ['off', false, { spaces: false, sites: false }],
    ['spaces', true, { spaces: true, sites: false }],
    ['full', true, { spaces: true, sites: true }],
  ] as const)('mode %s → enabled=%s, niveaux %j', (mode, enabled, levels) => {
    const context = contextFromDeployment(readDeployment({ mode }));
    expect(context.enabled).toBe(enabled);
    expect(context.levels).toEqual(levels);
    expect(context.active).toEqual({ spaces: null, sites: null });
    expect(context.ancestors).toEqual({ sites: [] });
  });

  it('publie le contexte dans le store', () => {
    expect(publishContributionContext(contextFromDeployment(readDeployment({ mode: 'full' })))).toBe(true);
    expect(state().enabled).toBe(true);
    expect(state().levels.sites).toBe(true);
  });

  it('est idempotent : republier la même valeur ne touche pas le store (aucune notification)', () => {
    const listener = vi.fn();
    const context = contextFromDeployment(readDeployment({ mode: 'spaces' }));
    publishContributionContext(context);
    const unsubscribe = getContributionContextStore().subscribe(listener);
    expect(publishContributionContext({ ...context, levels: { ...context.levels } })).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('ne partage pas de référence mutable avec le déploiement', () => {
    const deployment = readDeployment({ mode: 'full' });
    const context = contextFromDeployment(deployment);
    context.levels.sites = false;
    expect(deployment.levels.sites).toBe(true);
    expect(DISABLED_CONTEXT.levels.sites).toBe(false);
  });
});

describe('deriveContributionContext — le store neutre découle du store principal', () => {
  const full = {
    enabled: true,
    levels: { spaces: true, sites: true },
    version: 1 as const,
    spaces: [{ id: 'espace-a', name: 'A' }],
    spaceId: 'espace-a',
    defaultSpaceId: 'espace-a',
    sites: [
      { id: 'r', name: 'R' },
      { id: 'a', name: 'A', parentId: 'r' },
      { id: 'b', name: 'B', parentId: 'a' },
    ],
    siteId: 'b',
    defaultSiteId: 'r',
  };

  it('publie Espace et Site actifs, défauts et ancêtres du site actif (du plus proche au plus lointain)', () => {
    const context = deriveContributionContext(full, DISABLED_CONTEXT);
    expect(context).toEqual({
      enabled: true,
      levels: { spaces: true, sites: true },
      active: { spaces: 'espace-a', sites: 'b' },
      defaults: { spaces: 'espace-a', sites: 'r' },
      ancestors: { sites: ['b', 'a', 'r'] },
      overrides: {},
      version: 1,
    });
  });

  it('mode spaces : aucun site actif, aucun défaut de site, aucun ancêtre', () => {
    const context = deriveContributionContext({ ...full, levels: { spaces: true, sites: false } }, DISABLED_CONTEXT);
    expect(context.active).toEqual({ spaces: 'espace-a', sites: null });
    expect(context.defaults).toEqual({ spaces: 'espace-a', sites: null });
    expect(context.ancestors).toEqual({ sites: [] });
  });

  it('éteint : tout est neutre', () => {
    const context = deriveContributionContext(
      { ...full, enabled: false, levels: { spaces: false, sites: false } },
      DISABLED_CONTEXT,
    );
    expect(context).toEqual(DISABLED_CONTEXT);
  });

  it('conserve les affectations déjà publiées', () => {
    const previous = { ...DISABLED_CONTEXT, overrides: { 'm/e': { spaces: ['espace-a'] } } };
    expect(deriveContributionContext(full, previous).overrides).toEqual({ 'm/e': { spaces: ['espace-a'] } });
  });

  it('mémoïse les ancêtres : même registre et même site, même tableau (aucun recalcul)', () => {
    const first = deriveContributionContext(full, DISABLED_CONTEXT);
    const second = deriveContributionContext({ ...full, spaceId: 'espace-a' }, DISABLED_CONTEXT);
    expect(second.ancestors.sites).toBe(first.ancestors.sites);
  });
});

describe('startContextPublisher — le store neutre reste à jour', () => {
  beforeEach(() => resetTestStores());

  it('suit chaque changement du store principal, et ne publie que ce qui change', () => {
    setContextLevels({ spaces: true, sites: true });
    initializeSpaces(
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      'a',
    );
    setSites(
      [
        { id: 'default', name: 'D' },
        { id: 's1', name: 'S1', parentId: 'default' },
      ],
      'default',
    );
    const stop = startContextPublisher();

    expect(state().active).toEqual({ spaces: 'a', sites: 'default' });
    expect(state().defaults).toEqual({ spaces: 'a', sites: 'default' });

    setActiveSpace('b');
    setActiveSite('s1');
    expect(state().active).toEqual({ spaces: 'b', sites: 's1' });
    expect(state().ancestors.sites).toEqual(['s1', 'default']);

    const listener = vi.fn();
    getContributionContextStore().subscribe(listener);
    setActiveSpace('b'); // inchangé
    expect(listener).not.toHaveBeenCalled();

    stop();
    setActiveSpace('a');
    expect(state().active.spaces).toBe('b');
  });

  it('éteint : le store neutre reste « éteint »', () => {
    const stop = startContextPublisher();
    expect(state()).toEqual(DISABLED_CONTEXT);
    stop();
  });
});
