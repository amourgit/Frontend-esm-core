/**
 * Modules à état d'exécution (modales, toasts, workspaces, workbench, sons, fond de page) : une seule instance par page.
 * Exportés UNIQUEMENT par `@egen/ui-kit/internal`, que le shell fournit en singleton Module Federation.
 */
export * from './registry/new-york-v4/lib/ui-sound';
export * from './registry/new-york-v4/layout/page-background';
export * from './registry/new-york-v4/layout/regions-root';
export * from './registry/new-york-v4/feedback/notifications';
export * from './registry/new-york-v4/feedback/notifications/actionable-notification.component';
export * from './registry/new-york-v4/feedback/notifications/notification.component';
export * from './registry/new-york-v4/feedback/snackbars';
export * from './registry/new-york-v4/feedback/snackbars/snackbar.component';
export * from './registry/new-york-v4/feedback/toasts';
export * from './registry/new-york-v4/feedback/toasts/toast.component';
export * from './registry/new-york-v4/overlays/modals';
export * from './registry/new-york-v4/workspaces/workbench';
export * from './registry/new-york-v4/workspaces/workspaces';
export * from './registry/new-york-v4/workspaces/workspaces2';
export * from './registry/new-york-v4/workspaces/workspaces2/workspace-windows-and-menu.component';
export * from './theme/boot';
export * from './theme/base-theme';
export * from './theme/override';
export * from './theme/override-live';
export * from './registry/new-york-v4/layout/region-layout';
