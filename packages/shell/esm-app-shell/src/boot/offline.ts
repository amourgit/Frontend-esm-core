import { triggerAppChange } from 'single-spa';
import { showNotification, showToast } from '@egen-civitas/ui-kit/internal';
import {
  activateOfflineCapability,
  dispatchConnectivityChanged,
  dispatchPrecacheStaticDependencies,
  dispatchToastShown,
  getCurrentPageMap,
  getCurrentUser,
  messageEgenServiceWorker,
  egenFetch,
  registerEgenServiceWorker,
  restBaseUrl,
  subscribeConnectivity,
} from '@egen-civitas/esm-framework/src/internal';
import { resolveApiUrl } from '../paths.js';
import { setupOfflineMode } from '../offline-setup.js';

/** Mode hors ligne, service worker et connectivité. */

/**
 * Invoked when the connectivity is changed.
 */
function connectivityChanged() {
  if (!window.offlineEnabled) {
    return;
  }

  const online = navigator.onLine;
  // NB We do not wait for this to be done; it is simply scheduled
  triggerAppChange();

  dispatchConnectivityChanged(online);
  showToast({
    critical: true,
    description: `Connection: ${online ? 'online' : 'offline'}`,
    title: 'App',
    kind: online ? 'success' : 'warning',
  });
}

export async function setupOffline() {
  try {
    await setupOfflineMode({
      serviceWorkerEnabled: window.serviceWorkerEnabled,
      offlineEnabled: window.offlineEnabled,
      registerServiceWorker: () => registerEgenServiceWorker(`${window.getEgenSpaBase()}service-worker.js`),
      activateOfflineCapability,
      startStaticDependencyPrecaching: setupOfflineStaticDependencyPrecaching,
    });
    if (window.serviceWorkerEnabled) {
      setupServiceWorkerUpdateNotifications();
    }
  } catch (error) {
    console.error('Error while setting up offline mode.', error);
    showNotification({
      kind: 'error',
      title: 'Offline Setup Error',
      description: error.message,
    });
  }
}

/**
 * The service worker detects when a resource served under the SPA scope gets a new version
 * (new deployment) and posts `egen:update-available` to controlled windows. Surface it once
 * per session as a toast offering a reload — without it, long-lived SPA sessions keep running
 * the code they loaded at boot until a manual refresh.
 */
function setupServiceWorkerUpdateNotifications() {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  let notified = false;
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (notified || event.data?.type !== 'egen:update-available') {
      return;
    }
    notified = true;

    dispatchToastShown({
      kind: 'info',
      title: 'New version available',
      description: 'A new version of the application has been deployed. Reload to use it.',
      actionButtonLabel: 'Reload',
      onActionButtonClick: () => window.location.reload(),
    });
  });
}

function setupOfflineStaticDependencyPrecaching() {
  const precacheDelay = 1000 * 60 * 5;
  let lastPrecache: Date | null = null;

  subscribeOnlineAndLoginChange((online, hasLoggedInUser) => {
    const hasExceededPrecacheDelay = !lastPrecache || new Date().getTime() - lastPrecache.getTime() > precacheDelay;

    if (hasLoggedInUser && online && hasExceededPrecacheDelay) {
      lastPrecache = new Date();
      dispatchPrecacheStaticDependencies();
    }
  });
}

function subscribeOnlineAndLoginChange(cb: (online: boolean, hasLoggedInUser: boolean) => void) {
  let isOnline = false;
  let hasLoggedInUser = false;

  getCurrentUser({ includeAuthStatus: false }).subscribe((user) => {
    hasLoggedInUser = !!user;
    cb(isOnline, hasLoggedInUser);
  });

  subscribeConnectivity(({ online }) => {
    isOnline = online;
    cb(online, hasLoggedInUser);
  });
}

export async function precacheGlobalStaticDependencies() {
  await precacheImportMap();

  // By default, cache the session endpoint.
  // This ensures that a lot of user/session related functions also work offline.
  const sessionPathUrl = resolveApiUrl(`${restBaseUrl}/session`);

  await messageEgenServiceWorker({
    type: 'registerDynamicRoute',
    url: sessionPathUrl,
    strategy: 'network-first',
  });

  await egenFetch(`${restBaseUrl}/session`).catch((e) =>
    console.warn(
      'Failed to precache the user session data from the app shell. MFs depending on this data may run into problems while offline.',
      e,
    ),
  );
}

async function precacheImportMap() {
  const importMap = await getCurrentPageMap();
  await messageEgenServiceWorker({
    type: 'onImportMapChanged',
    importMap,
  });
}

export function registerOfflineHandlers() {
  window.addEventListener('offline', connectivityChanged);
  window.addEventListener('online', connectivityChanged);
}

export function setupOfflineCssClasses() {
  subscribeConnectivity(({ online }) => {
    const body = document.querySelector('body')!;
    if (online) {
      body.classList.remove('egen-offline');
    } else {
      body.classList.add('egen-offline');
    }
  });
}
