import { defineConfigSchema, getSyncLifecycle } from '@egen-civitas/esm-framework';
import { configSchema } from './config-schema';
import rootComponent from './root.component';
import HistorySection from './quick-access/history-section.component';

// =============================================================================
//  ESM HISTORY-ACTION APP — Point d'entrée
//  Application « Historique des actions » : timeline complète et synchronisée de
//  toutes les actions effectuées par le compte courant dans les applications
//  EGEN. Chaque action est un document JSON (méta + détails propres à l'action).
//  Source actuelle : base JSON locale — l'API d'audit la remplacera sans changer
//  le contrat (`listHistoryActions`).
// =============================================================================

const moduleName = '@egen/esm-history-action-app';

const options = {
  featureName: 'history-action',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {
  defineConfigSchema(moduleName, configSchema);
}

export const root = getSyncLifecycle(rootComponent, options);

// Extension de navigation (slot `topbar-nav-slot`) : ne rend rien. Seule sa
// `meta` (déclarée dans routes.json) est lue par la TopBar du niveau 2.
export const navEntry = getSyncLifecycle(() => null, { ...options, featureName: 'history-action-nav-entry' });

// Section « Activité récente » du panneau Accès rapide (slot
// `quick-access-section-slot`, déclarée dans routes.json).
export const historySection = getSyncLifecycle(HistorySection, {
  ...options,
  featureName: 'history-action-quick-access',
});
