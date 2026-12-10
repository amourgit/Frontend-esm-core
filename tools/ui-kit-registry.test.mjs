import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRegistry, buildThemeItem } from '../packages/ui-kit/scripts/build-registry.mjs';

test('le registry distribué est autonome', async () => {
  const items = await buildRegistry();
  const names = new Set(items.map((item) => `@egen-civitas/${item.name}`));
  assert.ok(names.has('@egen-civitas/button'));
  for (const item of items) {
    for (const dependency of item.registryDependencies) assert.ok(names.has(dependency), `${item.name} → ${dependency}`);
    assert.doesNotMatch(item.files[0].content, /(from|import)\s*\(?\s*'\.\.?\//, `${item.name} : import relatif`);
  }
});

test('le thème est un item à part, en clair et en sombre, dont aucun composant ne dépend', async () => {
  const { cssVars } = await buildThemeItem();
  assert.deepEqual(Object.keys(cssVars.light).sort(), Object.keys(cssVars.dark).sort());
  for (const value of [...Object.values(cssVars.light), ...Object.values(cssVars.dark)]) assert.equal(typeof value, 'string');
  assert.ok((await buildRegistry()).every((item) => !item.registryDependencies.includes('@egen-civitas/theme')));
});
