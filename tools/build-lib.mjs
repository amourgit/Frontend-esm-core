/** Socle commun des wrappers `build` / `build:prod` : liste des workspaces, sélection interactive, exécution turbo. */
import { execFileSync, spawnSync } from 'node:child_process';
import { selectIndexes } from './clean-lib.mjs';

/** Noms de tous les workspaces du dépôt, triés. */
export function workspaceNames() {
  const out = execFileSync('yarn', ['workspaces', 'list', '--json'], { encoding: 'utf8' });
  return out
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l).name)
    .filter(Boolean)
    .sort();
}

export const hasSelect = (args) => args.includes('--select') || args.includes('-s');
export const stripSelect = (args) => args.filter((a) => a !== '--select' && a !== '-s');

/** Sélection interactive → arguments `--filter=<nom>...` (package + dépendances). `null` si annulé. */
export async function selectFilters(names) {
  const idx = await selectIndexes(names);
  if (idx.length === 0) return null;
  return idx.map((i) => `--filter=${names[i]}...`);
}

/** Exécute une commande en héritant des stdio ; retourne le code de sortie. */
export function run(cmd, args) {
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  return r.status ?? 1;
}
