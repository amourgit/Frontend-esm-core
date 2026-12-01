import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@egen-civitas/esm-framework', async () =>
  (await import('../test-utils/framework-mock')).createFrameworkMock(),
);

import { resetTestStores } from '../test-utils/framework-mock';
import {
  CONTRIBUTION_CONTEXT_STORE,
  DISABLED_CONTEXT,
  contextFromDeployment,
  getContributionContextStore,
  publishContributionContext,
} from './contribution-context';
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
