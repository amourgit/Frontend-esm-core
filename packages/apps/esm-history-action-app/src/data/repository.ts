import actions from './actions.json';
import type { HistoryAction, HistoryActionList } from './history';

// =============================================================================
//  ACCÈS AUX DONNÉES — historique des actions
//
//  Source actuelle : liste JSON locale (`actions.json`) — la « base de
//  données » du chantier, en attendant l'API d'audit. Le contrat est
//  `Promise<HistoryActionList>` triée du plus récent au plus ancien : le
//  branchement backend ne changera que cette fonction.
// =============================================================================

const DATABASE: HistoryActionList = actions as HistoryActionList;

/** Toutes les actions du compte courant, triées par `occurredAt` décroissant. */
export async function listHistoryActions(): Promise<HistoryActionList> {
  return [...DATABASE].sort((a, b) => b.meta.occurredAt.localeCompare(a.meta.occurredAt));
}

/** Applications distinctes présentes dans les données (pour le filtre). */
export function listHistoryApps(actions: HistoryActionList): Array<{ id: string; name: string }> {
  const byId = new Map<string, string>();
  for (const action of actions) byId.set(action.meta.app.id, action.meta.app.name);
  return [...byId.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}
