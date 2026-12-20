import { setupLayoutHeightSync } from '../layout-sync';
import {
  integrateBreakpoints,
  renderActionableNotifications,
  renderWorkbench,
  renderInlineNotifications,
  renderLoadingSpinner,
  renderRegionsRoot,
  renderSnackbars,
  setupPageTransitions,
  renderToasts,
  renderWorkspaceWindowsAndMenu,
  setupModals,
  showActionableNotification,
  showNotification,
  showSnackbar,
  showToast,
} from '@egen/ui-kit/internal';
import {
  subscribeActionableNotificationShown,
  subscribeNotificationShown,
  subscribeSnackbarShown,
  subscribeToastShown,
} from '@egen-civitas/esm-framework/src/internal';

/** Unique point de câblage entre le shell et le runtime du ui-kit. */

function showNotifications() {
  renderInlineNotifications(document.querySelector('.egen-inline-notifications-container'));
  return;
}

function showActionableNotifications() {
  renderActionableNotifications(document.querySelector('.egen-actionable-notifications-container'));
}

function showToasts() {
  renderToasts(document.querySelector('.egen-toasts-container'));
}

function showSnackbars() {
  renderSnackbars(document.querySelector('.egen-snackbars-container'));
}

/**
 * Hôte permanent d'une surface du shell dans une région de l'arbre. Une racine React montée DIRECTEMENT dans le nœud
 * d'une région est fragile : `createRoot` vide ce nœud (les éléments que l'arbre y a placés disparaissent), et si
 * l'arbre remonte la région (déplacée sous un autre parent, réorganisée), la racine reste dans un nœud détaché.
 * L'hôte est donc un enfant `display: contents` créé une fois ; un seul observateur le replace dans le nœud courant
 * de sa région dès qu'elle apparaît ou change. L'état React de la surface n'est jamais perdu.
 */
const regionHosts: Array<{ regionId: string; host: HTMLElement }> = [];
let regionHostWatcher: MutationObserver | null = null;
let regionHostFrame = 0;

function adoptRegionHosts() {
  regionHostFrame = 0;
  for (const { regionId, host } of regionHosts) {
    const region = document.querySelector<HTMLElement>(`[data-region-id='${regionId}']`);
    if (region && host.parentElement !== region) region.appendChild(host);
  }
}

function regionHost(regionId: string): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('data-egen-region-host', regionId);
  host.style.display = 'contents';
  regionHosts.push({ regionId, host });
  if (!regionHostWatcher) {
    regionHostWatcher = new MutationObserver(() => {
      if (!regionHostFrame) regionHostFrame = requestAnimationFrame(adoptRegionHosts);
    });
    regionHostWatcher.observe(document.body, { childList: true, subtree: true });
  }
  adoptRegionHosts();
  return host;
}

function showRegionsRoot() {
  renderRegionsRoot();
}

function showWorkbench() {
  // Zones du plan de travail dans l'arbre de régions : montées dans des hôtes permanents rattachés aux régions de
  // l'ossature (`page.zone-*`, `page.espace-travail`), qui peuvent apparaître plus tard ou être remontées. Les rails n'ont
  // plus d'hôte : leurs options sont des éléments de l'arbre (`RailOptionElements`, dans le fournisseur de régions).
  renderWorkbench({
    zoneLeft: regionHost('page.zone-gauche'),
    zoneRight: regionHost('page.zone-droite'),
    zoneBottom: regionHost('page.zone-bas'),
  });
  renderWorkspaceWindowsAndMenu(regionHost('page.espace-travail'));
}

function showModals() {
  setupModals(document.querySelector('.egen-modals-container'));
}

export function showLoadingSpinner() {
  return renderLoadingSpinner(document.body);
}

/** Monte toutes les surfaces du ui-kit puis relie les évènements du framework à leur affichage. L’ordre compte. */
export function mountUiSurfaces() {
  integrateBreakpoints();
  setupLayoutHeightSync();
  showToasts();
  showRegionsRoot();
  showWorkbench();
  setupPageTransitions();
  showModals();
  showNotifications();
  showActionableNotifications();
  showSnackbars();
  subscribeNotificationShown(showNotification);
  subscribeActionableNotificationShown(showActionableNotification);
  subscribeToastShown(showToast);
  subscribeSnackbarShown(showSnackbar);
}
