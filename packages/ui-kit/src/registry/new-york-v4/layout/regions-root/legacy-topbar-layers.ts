import { TOPBAR_PREFIX, TOPBAR_PRINCIPAL, TOP_REGION } from './constants';

// Migration (étape 4b de docs/SUIVI-SHELL-REGIONS.md). La TopBar avait un moteur de régions à elle : ses couches
// vivaient sous `egen:topbar-regions:`, et ses régions de premier niveau (`topbar.*`) n'avaient PAS de parent. Il n'y a
// plus qu'un seul arbre : `topbar.principal` se range sous `page.haut` et les niveaux `topbar.*` sous `topbar.principal`.

const OLD_PREFIX = 'egen:topbar-regions:';
const NEW_PREFIX = 'egen:regions:';

type Plain = Record<string, unknown>;
const isObject = (value: unknown): value is Plain => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Range les régions `topbar.*` sans parent d'un document : `topbar.principal` sous `page.haut`, les niveaux sous
 * `topbar.principal`. Un parent déjà posé n'est jamais touché ; `null` (« revenir au défaut » dans une couche) non plus.
 */
export function adoptTopBarRoots<T>(document: T): T {
  if (!isObject(document) || !isObject(document.regions)) return document;
  const regions: Plain = {};
  for (const [id, node] of Object.entries(document.regions)) {
    regions[id] =
      id.startsWith(TOPBAR_PREFIX) && isObject(node) && node.parent === undefined
        ? { ...node, parent: id === TOPBAR_PRINCIPAL ? TOP_REGION : TOPBAR_PRINCIPAL }
        : node;
  }
  return { ...document, regions };
}

/**
 * Reprend les couches de l'ancien moteur de la barre dans le stockage de l'arbre global, historique compris, puis les
 * supprime. Ne remplace jamais une couche déjà présente côté nouveau stockage. Retourne le nombre de couches reprises.
 */
export function migrateLegacyTopBarLayers(storage: Storage = window.localStorage): number {
  let migrated = 0;
  try {
    for (const key of Object.keys(storage).filter((k) => k.startsWith(OLD_PREFIX))) {
      const target = NEW_PREFIX + key.slice(OLD_PREFIX.length);
      try {
        const records: unknown = JSON.parse(storage.getItem(key) ?? '[]');
        if (Array.isArray(records) && records.length && storage.getItem(target) === null) {
          const adopted = records.map((record) =>
            isObject(record) ? { ...record, document: adoptTopBarRoots(record.document) } : record,
          );
          storage.setItem(target, JSON.stringify(adopted));
          migrated += 1;
        }
        storage.removeItem(key);
      } catch {
        /* couche illisible ou quota atteint : on la garde, elle sera retentée au prochain chargement */
      }
    }
  } catch {
    /* stockage indisponible */
  }
  return migrated;
}
