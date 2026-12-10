import { beforeEach, describe, expect, it, vi } from 'vitest';

const activity = vi.hoisted(() => vi.fn());
const egenFetchMock = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock('single-spa', () => ({ checkActivityFunctions: activity }));
vi.mock('@egen-civitas/esm-framework/src/internal', () => ({ egenFetch: egenFetchMock, restBaseUrl: '/rest/v1' }));
vi.mock('@egen-civitas/esm-framework', () => ({
  getAssignedExtensions: vi.fn(),
  getExtensionRegistration: vi.fn(),
  getExtensionStore: vi.fn(),
  getFeatureFlag: vi.fn(),
  getLocale: vi.fn(),
  getSessionStore: vi.fn(),
  userHasAccess: vi.fn(),
}));
vi.mock('@egen-civitas/ui-kit/internal', () => ({ showSnackbar: vi.fn() }));

import * as fw from '@egen-civitas/esm-framework';
import { showSnackbar } from '@egen-civitas/ui-kit/internal';
import {
  toNotificationShown,
  coreRouteExists,
  coreServices,
  getCoreEnvironment,
  listExtensions,
  setCoreLocale,
} from './core-services';

const m = <T>(f: unknown) => f as ReturnType<typeof vi.fn> & T;

const assigned = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: id,
  moduleName: `@egen-civitas/${id}`,
  meta: { label: id },
  config: null,
  ...over,
});

let regs: Record<string, Record<string, unknown> | undefined>;
let user: unknown;

beforeEach(() => {
  regs = {};
  user = { uuid: 'u' };
  m(fw.getExtensionRegistration).mockImplementation((id: string) => regs[id]);
  m(fw.getSessionStore).mockImplementation(() => ({
    getState: () => (user ? { loaded: true, session: { user } } : { loaded: false }),
  }));
  m(fw.getFeatureFlag).mockReturnValue(true);
  m(fw.userHasAccess).mockReturnValue(true);
});

describe('listExtensions (le Core reste l’autorité d’affichage)', () => {
  it('ne retourne que les extensions enregistrées, visibles, avec des champs transmissibles', () => {
    m(fw.getAssignedExtensions).mockReturnValue([
      assigned('a'),
      assigned('ghost'),
      assigned('flagged'),
      assigned('priv'),
      assigned('open'),
    ]);
    regs = {
      a: { order: 2, privileges: undefined },
      flagged: { featureFlag: 'beta' },
      priv: { privileges: ['Voir X'] },
      open: { order: 1, privileges: [] },
    };
    m(fw.getFeatureFlag).mockImplementation((f: string) => f !== 'beta');
    m(fw.userHasAccess).mockReturnValue(false);
    const r = listExtensions('topbar-nav-slot');
    expect(r.map((e) => e.name)).toEqual(['a', 'open']);
    expect(r[0]).toEqual({ name: 'a', moduleName: '@egen-civitas/a', order: 2, meta: { label: 'a' } });
    expect(fw.userHasAccess).toHaveBeenCalledWith(['Voir X'], user);
  });

  it('privilèges requis et session non chargée : masquée ; autorisée si l’utilisateur a le privilège', () => {
    m(fw.getAssignedExtensions).mockReturnValue([assigned('priv')]);
    regs = { priv: { privileges: 'Voir X' } };
    user = null;
    expect(listExtensions('s')).toEqual([]);
    user = { uuid: 'u' };
    m(fw.userHasAccess).mockReturnValue(true);
    expect(listExtensions('s')).toHaveLength(1);
  });

  it('meta non transmissible : réduite à des données JSON', () => {
    m(fw.getAssignedExtensions).mockReturnValue([assigned('a', { meta: { label: 'A', fn: () => 1 } })]);
    regs = { a: {} };
    expect(listExtensions('s')[0].meta).toEqual({ label: 'A' });
    const cyc: Record<string, unknown> = {};
    cyc.self = cyc;
    m(fw.getAssignedExtensions).mockReturnValue([assigned('a', { meta: cyc })]);
    expect(listExtensions('s')[0].meta).toEqual({});
  });
});

describe('subscribeExtensions : notifie seulement si la liste visible change', () => {
  it('dédoublonne les mouvements du store', () => {
    let listener: () => void = () => undefined;
    const unsub = vi.fn();
    m(fw.getExtensionStore).mockReturnValue({ subscribe: (l: () => void) => ((listener = l), unsub) });
    regs = { a: {}, b: {} };
    m(fw.getAssignedExtensions).mockReturnValue([assigned('a')]);
    const cb = vi.fn();
    const off = coreServices.subscribeExtensions('s', cb);
    listener();
    expect(cb).not.toHaveBeenCalled();
    m(fw.getAssignedExtensions).mockReturnValue([assigned('a'), assigned('b')]);
    listener();
    expect(cb).toHaveBeenCalledTimes(1);
    listener();
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    expect(unsub).toHaveBeenCalled();
  });
});

describe('services du Core', () => {
  it('notifications, langue, drapeaux', () => {
    m(fw.getLocale).mockReturnValue('en');
    coreServices.notify({ kind: 'warning', title: 'T', subtitle: 'S', timeoutMs: 3000 });
    expect(showSnackbar).toHaveBeenCalledWith({ title: 'T', subtitle: 'S', kind: 'warning', timeoutInMs: 3000 });
    const onClick = vi.fn();
    coreServices.notify({ kind: 'info', title: 'T', action: { label: 'Annuler', onClick } });
    expect(showSnackbar).toHaveBeenLastCalledWith(
      expect.objectContaining({ actionButtonLabel: 'Annuler', onActionButtonClick: onClick }),
    );
    expect(coreServices.getLocale()).toBe('en');
    expect(coreServices.isFeatureEnabled('x')).toBe(true);
  });
});

describe('routeExists (même principe que la 404 du Core)', () => {
  const win = window as unknown as { getEgenSpaBase?: () => string };
  beforeEach(() => {
    win.getEgenSpaBase = () => '/egen';
    activity.mockReset();
  });
  it('vrai si une app est active sur ce chemin en plus des apps toujours actives', () => {
    activity.mockImplementation((loc: Location) =>
      loc.pathname === '/egen/projets' ? ['footer', 'projets'] : ['footer'],
    );
    expect(coreRouteExists('/projets?x=1#h')).toBe(true);
    expect(coreRouteExists('/inconnue')).toBe(false);
  });
});

describe('environnement et langue du Core', () => {
  it('environnement : clés fermées, test vu comme development', () => {
    const w = window as unknown as { getEgenSpaBase?: () => string; spaEnv?: string };
    w.getEgenSpaBase = () => '/egen';
    w.spaEnv = 'production';
    expect(getCoreEnvironment()).toEqual({ name: 'production', appBaseUrl: `${window.location.origin}/egen/` });
    w.spaEnv = 'test';
    expect(getCoreEnvironment().name).toBe('development');
  });

  it('setLocale : refusée hors liste autorisée ; sinon langue de session côté serveur', async () => {
    const reload = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, reload }, configurable: true });
    m(fw.getSessionStore).mockImplementation(() => ({
      getState: () => ({ loaded: true, session: { allowedLocales: ['fr', 'en_GB'] } }),
    }));
    await expect(setCoreLocale('de')).rejects.toThrow(/non autorisée/);
    expect(egenFetchMock).not.toHaveBeenCalled();
    await setCoreLocale('en-gb');
    expect(egenFetchMock).toHaveBeenCalledWith(
      '/rest/v1/session',
      expect.objectContaining({ method: 'POST', body: { locale: 'en_GB' } }),
    );
    expect(reload).toHaveBeenCalled();
  });
});

describe('toNotificationShown — handle du snackbar vers le suivi de l’hôte', () => {
  const handle = (r: any) => ({ id: 1, closed: Promise.resolve(r), close: vi.fn() });
  it('sans handle (titre invalide) : rien à suivre', () => {
    expect(toNotificationShown(undefined)).toBeUndefined();
  });
  it.each([
    ['user', 'user'],
    ['timeout', 'timeout'],
    ['api', 'api'],
    ['action', 'user'],
    ['replaced', 'deduplicated'],
  ])('cause %s → %s', async (from, to) => {
    await expect(toNotificationShown(handle(from))!.closed).resolves.toBe(to);
  });
  it('dismiss ferme le snackbar', () => {
    const h = handle('api');
    toNotificationShown(h)!.dismiss();
    expect(h.close).toHaveBeenCalledTimes(1);
  });
});
