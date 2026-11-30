import { uiKitComponents } from './registry';
import type { UiKitComponentEntry } from './types';

// =============================================================================
//  Groupes d'affichage de la vitrine — taxonomie registry (façon shadcn.com)
//
//  `entry.group` = première section du chemin registry (ui, examples, blocks,
//  charts…), injecté par add-component.mjs / derive-groups.mjs. À défaut, repli
//  sur `entry.category` (dossier catalog). Les sections de support du registry
//  (internal, hooks, lib) ne sont pas des composants : exclues de l'affichage.
// =============================================================================

export interface UiKitGroup {
  /** Identifiant d'URL et clé de groupe (`ui`, `examples`, `data`…). */
  id: string;
  /** Libellé affiché dans la zone gauche et les en-têtes. */
  label: string;
  entries: UiKitComponentEntry[];
}

const GROUP_LABELS: Record<string, string> = {
  ui: 'UI — primitives',
  examples: 'Exemples',
  blocks: 'Blocks',
  charts: 'Charts',
  data: 'Data',
  forms: 'Formulaires',
  feedback: 'Feedback',
  layout: 'Layout',
  navigation: 'Navigation',
  media: 'Media',
  loading: 'Chargement',
  autres: 'Autres',
};

/** Ordre d'affichage des groupes connus ; les autres suivent alphabétiquement. */
const GROUP_ORDER = ['ui', 'examples', 'blocks', 'charts'];

const HIDDEN_GROUPS = new Set(['internal', 'hooks', 'lib']);

export const displayGroupOf = (entry: UiKitComponentEntry): string => entry.group ?? entry.category ?? 'autres';

const byId = new Map<string, UiKitComponentEntry[]>();
for (const entry of uiKitComponents) {
  const id = displayGroupOf(entry);
  if (HIDDEN_GROUPS.has(id)) continue;
  const list = byId.get(id) ?? [];
  list.push(entry);
  byId.set(id, list);
}

export const uiKitGroups: UiKitGroup[] = [...byId.entries()]
  .map(([id, entries]) => ({
    id,
    label: GROUP_LABELS[id] ?? id,
    entries: entries.sort((a, b) => a.name.localeCompare(b.name)),
  }))
  .sort((a, b) => {
    const ia = GROUP_ORDER.indexOf(a.id);
    const ib = GROUP_ORDER.indexOf(b.id);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.id.localeCompare(b.id);
  });

export const findKitEntry = (groupId: string | undefined, name: string | undefined) => {
  if (!groupId) return undefined;
  const group = uiKitGroups.find((g) => g.id === groupId);
  return group?.entries.find((e) => e.name === name);
};
