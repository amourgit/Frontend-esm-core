#!/usr/bin/env node
/**
 * `yarn build:prod` — build des apps (`@egen-civitas/*-app`, concurrence 2) + précompression brotli.
 * `yarn build:prod --select` — choix interactif des apps à builder, puis précompression.
 * Tout autre argument est transmis tel quel à turbo.
 */
import { workspaceNames, hasSelect, stripSelect, selectFilters, run } from './build-lib.mjs';

const args = process.argv.slice(2);
// `@egen-civitas/ui-kit` n'est pas une app (`packages/ui-kit/`) mais fait partie du build prod :
// le filtre turbo `@egen-civitas/*-app` l'incluait via les dépendances. On le rend sélectionnable.
// `@egen-civitas/esm-app-shell` (`packages/shell/`) non plus : serve-prod/egen servent son dist/.
const EXTRA = new Set(['@egen-civitas/ui-kit', '@egen-civitas/esm-app-shell']);
const isProdTarget = (n) => (n.startsWith('@egen-civitas/') && n.endsWith('-app')) || EXTRA.has(n);

async function prod(filters) {
  const code = run('yarn', ['turbo', 'run', 'build', ...filters, '--concurrency=2', ...stripSelect(args)]);
  if (code !== 0) process.exit(code);
  process.exit(run('node', ['tools/precompress.mjs']));
}

if (!hasSelect(args)) {
  await prod(['--filter=@egen-civitas/*-app', '--filter=@egen-civitas/esm-app-shell']);
}

const names = workspaceNames().filter(isProdTarget);
const filters = await selectFilters(names);
if (filters === null) {
  console.log('Aucune sélection : build annulé.');
  process.exit(0);
}
console.log(`${filters.length} app(s) sélectionnée(s)`);
await prod(filters);
