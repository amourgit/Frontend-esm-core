#!/usr/bin/env node
/**
 * `yarn build` — turbo run build sur tous les packages.
 * `yarn build --select` — choix interactif des packages à builder
 *   (le filtre `nom...` inclut les dépendances workspace nécessaires).
 * Tout autre argument est transmis tel quel à turbo.
 */
import { workspaceNames, hasSelect, stripSelect, selectFilters, run } from './build-lib.mjs';

const args = process.argv.slice(2);

if (!hasSelect(args)) {
  process.exit(run('yarn', ['turbo', 'run', 'build', ...args]));
}

const names = workspaceNames();
const filters = await selectFilters(names);
if (filters === null) {
  console.log('Aucune sélection : build annulé.');
  process.exit(0);
}
console.log(`${filters.length} package(s) sélectionné(s)`);
process.exit(run('yarn', ['turbo', 'run', 'build', ...filters, ...stripSelect(args)]));
