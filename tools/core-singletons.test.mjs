import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('le shell fournit tous les singletons que les apps consomment', () => {
  const source = readFileSync(new URL('../packages/tooling/egen/default-rspack-config.cjs', import.meta.url), 'utf8');
  const singletons = JSON.parse(source.match(/CORE_SINGLETONS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
  const provided = json('packages/shell/esm-app-shell/dependencies.json');
  for (const name of singletons) assert.ok(provided.includes(name), `${name} absent de dependencies.json du shell`);
});

test('toute app qui dépend du ui-kit passe par le preset rspack du Core', () => {
  for (const app of readdirSync(new URL('../packages/apps/', import.meta.url))) {
    const manifest = json(`packages/apps/${app}/package.json`);
    if (!manifest.dependencies?.['@egen-civitas/ui-kit']) continue;
    const config = require(`../packages/apps/${app}/rspack.config.js`);
    assert.ok(config.CORE_SINGLETONS, `${app} contourne @egen-civitas/egen/default-rspack-config`);
  }
});
