import { setupLayoutHeightSync } from '../layout-sync';
import {
  integrateBreakpoints,
  renderActionableNotifications,
  renderWorkbench,
  renderInlineNotifications,
  renderLoadingSpinner,
  renderPageBackground,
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

function showWorkspacesAndActionMenu() {
  renderWorkspaceWindowsAndMenu(document.querySelector('#egen-workspaces-container'));
}

function showSnackbars() {
  renderSnackbars(document.querySelector('.egen-snackbars-container'));
}

function showPageBackground() {
  renderPageBackground(document.querySelector('#egen-page-background-container'));
}

/** Racine unique et permanente de l'arbre de régions : aucune disposition n'y est écrite, les apps la proposent. */
function showRegionsRoot() {
  renderRegionsRoot();
}

function showWorkbench() {
  renderWorkbench({
    railLeft: document.querySelector('#egen-rail-left-container'),
    railRight: document.querySelector('#egen-rail-right-container'),
    zoneLeft: document.querySelector('#egen-zone-left-container'),
    zoneRight: document.querySelector('#egen-zone-right-container'),
    zoneBottom: document.querySelector('#egen-zone-bottom-container'),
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
  showPageBackground();
  showRegionsRoot();
  showWorkbench();
  setupPageTransitions();
  showModals();
  showNotifications();
  showActionableNotifications();
  showSnackbars();
  showWorkspacesAndActionMenu();
  subscribeNotificationShown(showNotification);
  subscribeActionableNotificationShown(showActionableNotification);
  subscribeToastShown(showToast);
  subscribeSnackbarShown(showSnackbar);
}
