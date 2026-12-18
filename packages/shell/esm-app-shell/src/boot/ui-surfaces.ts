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

/** Racine unique et permanente de l'arbre de régions : aucune disposition n'y est écrite, les apps la proposent. */
/**
 * Attend qu'une région de l'arbre soit rendue (le fournisseur et les compositions des apps se montent
 * de façon asynchrone). Résout `null` si le document ne la connaît pas — l'appelant décide alors.
 */
function whenRegion(id: string): Promise<HTMLElement | null> {
  const found = document.querySelector<HTMLElement>(`[data-region-id='${id}']`);
  if (found) return Promise.resolve(found);
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const element = document.querySelector<HTMLElement>(`[data-region-id='${id}']`);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

function showRegionsRoot() {
  renderRegionsRoot();
}

function showWorkbench() {
  // Plan de travail dans l'arbre de régions : rails et zones montés dans les régions de l'ossature
  // (`page.rail-*`, `page.zone-*`). Les rails partagent une seule racine React (glisser-déposer
  // commun) : on attend les deux conteneurs avant de monter.
  void Promise.all([
    whenRegion('page.rail-gauche'),
    whenRegion('page.rail-droite'),
    whenRegion('page.zone-gauche'),
    whenRegion('page.zone-droite'),
    whenRegion('page.zone-bas'),
  ]).then(([railLeft, railRight, zoneLeft, zoneRight, zoneBottom]) => {
    renderWorkbench({ railLeft, railRight, zoneLeft, zoneRight, zoneBottom });
  });
  void whenRegion('page.espace-travail').then((target) => {
    renderWorkspaceWindowsAndMenu(target);
  });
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
