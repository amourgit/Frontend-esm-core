import {
  getAssignedExtensions,
  getExtensionRegistration,
  getExtensionStore,
  getFeatureFlag,
  getLocale,
  getSessionStore,
  getTenantId,
  showSnackbar,
  userHasAccess,
} from '@egen-civitas/esm-framework';
import { alertDialog, confirmDialog } from './confirm';
import { restBaseUrl, egenFetch } from '@egen-civitas/esm-framework/src/internal';
import { checkActivityFunctions } from 'single-spa';
import type { EnvironmentInfo, NotificationCloseReason } from '@egen-civitas/esm-embed-protocol';
import type { SnackbarCloseReason, SnackbarHandle } from '@egen-civitas/esm-styleguide';
import type { CoreServices, ExtensionInfo } from './providers';

/** Clone JSON-sûr (une `meta` d'extension peut contenir des valeurs non transmissibles par postMessage). */
function jsonSafe<T>(v: T): T {
  try {
    return JSON.parse(JSON.stringify(v)) as T;
  } catch {
    return {} as T;
  }
}

/** L'utilisateur peut-il voir cette extension ? Le Core reste l'autorité d'affichage : privilèges et drapeau de l'enregistrement. */
function isVisible(extensionId: string): boolean {
  const reg = getExtensionRegistration(extensionId);
  if (!reg) return false;
  if (reg.featureFlag && !getFeatureFlag(reg.featureFlag)) return false;
  const privileges = reg.privileges;
  if (privileges === undefined || (Array.isArray(privileges) && privileges.length === 0)) return true;
  const s = getSessionStore().getState();
  return s.loaded && !!s.session.user ? userHasAccess(privileges, s.session.user) : false;
}

export function listExtensions(slot: string): ExtensionInfo[] {
  return getAssignedExtensions(slot)
    .filter((e) => isVisible(e.id))
    .map((e) => ({
      name: e.name,
      moduleName: e.moduleName,
      order: getExtensionRegistration(e.id)?.order,
      meta: jsonSafe(e.meta as Record<string, unknown>),
    }));
}

/**
 * Handle du snackbar → suivi attendu par l'hôte. Causes : le bouton d'action est un geste de l'utilisateur (`user`) ;
 * un snackbar remplacé par son doublon exact est `deduplicated` ; `timeout` et `api` passent tels quels.
 */
export function toNotificationShown(handle: SnackbarHandle | undefined): { closed: Promise<NotificationCloseReason>; dismiss: () => void } | undefined {
  if (!handle) return undefined;
  const reason = (r: SnackbarCloseReason): NotificationCloseReason => (r === 'action' ? 'user' : r === 'replaced' ? 'deduplicated' : r);
  return { closed: handle.closed.then(reason), dismiss: () => handle.close() };
}

/** Base du Shell avec `/` final. */
const spaPrefix = (): string => {
  const base = typeof window.getEgenSpaBase === 'function' ? window.getEgenSpaBase() : '/';
  return base.endsWith('/') ? base : `${base}/`;
};

/**
 * Une page du Core répond-elle à ce chemin ? Même principe que la 404 du Core : single-spa sait quelles apps sont actives pour une URL ;
 * on retranche celles actives sur une URL sonde (apps « toujours actives »). Écart vide : aucune page ne revendique le chemin.
 */
export function coreRouteExists(path: string): boolean {
  const pathOnly = path.split(/[?#]/, 1)[0]!.replace(/^\/+/, '');
  const at = (p: string) => new URL(`${spaPrefix()}${p}`, window.location.origin) as unknown as Location;
  const always = new Set(checkActivityFunctions(at('__egen-route-probe__')));
  return checkActivityFunctions(at(pathOnly)).some((name) => !always.has(name));
}

/** Environnement du Shell : clés fermées. `test` est vu comme `development` ; `staging` n'est pas distingué par le Shell. */
export function getCoreEnvironment(): EnvironmentInfo {
  return { name: window.spaEnv === 'production' ? 'production' : 'development', appBaseUrl: new URL(spaPrefix(), window.location.origin).href };
}

/** Langues acceptées par le Core pour l'utilisateur courant : sans liste, aucun changement n'est accepté. */
function allowedLocales(): string[] {
  const s = getSessionStore().getState();
  return s.loaded ? ((s.session as { allowedLocales?: string[] }).allowedLocales ?? []) : [];
}

/** Même mécanisme que le sélecteur de langue du Core : langue de session côté serveur, puis rechargement. */
export async function setCoreLocale(tag: string): Promise<void> {
  const wanted = tag.replace(/_/g, '-').toLowerCase();
  const match = allowedLocales().find((l) => l.replace(/_/g, '-').toLowerCase() === wanted);
  if (!match) throw new Error(`Langue non autorisée : ${tag}`);
  await egenFetch(`${restBaseUrl}/session`, { method: 'POST', body: { locale: match.replace(/-/g, '_') }, headers: { 'Content-Type': 'application/json' } });
  window.location.reload();
}

/** Branchement réel sur les services du Core (esm-framework). */
export const coreServices: CoreServices = {
  getLocale: () => getLocale(),
  subscribeLocale(cb) {
    const i18n = (
      window as unknown as {
        i18next?: {
          on?: (e: string, f: (l: string) => void) => void;
          off?: (e: string, f: (l: string) => void) => void;
        };
      }
    ).i18next;
    if (!i18n?.on || !i18n.off) return () => undefined;
    i18n.on('languageChanged', cb);
    return () => i18n.off!('languageChanged', cb);
  },
  getTenantId: () => getTenantId(),
  isFeatureEnabled: (name) => getFeatureFlag(name),
  notify: (n) =>
    toNotificationShown(
      showSnackbar({
        title: n.title,
        subtitle: n.subtitle,
        kind: n.kind,
        timeoutInMs: n.timeoutMs,
        ...(n.action ? { actionButtonLabel: n.action.label, onActionButtonClick: n.action.onClick } : {}),
      }),
    ),
  confirm: (d) => confirmDialog(d),
  alert: (d) => alertDialog(d),
  setLocale: setCoreLocale,
  getEnvironment: getCoreEnvironment,
  routeExists: coreRouteExists,
  log(level, message, ctx, from) {
    // eslint-disable-next-line no-console
    (console[level] ?? console.log)(`[embed:${from}] ${message}`, ctx ?? '');
  },
  listExtensions,
  subscribeExtensions(slot, cb) {
    // On ne notifie que si la liste visible a réellement changé (le store d'extensions bouge pour bien d'autres raisons).
    let last = JSON.stringify(listExtensions(slot));
    return getExtensionStore().subscribe(() => {
      const next = JSON.stringify(listExtensions(slot));
      if (next !== last) {
        last = next;
        cb();
      }
    });
  },
};
