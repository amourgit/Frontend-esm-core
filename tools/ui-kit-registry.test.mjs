import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRegistry } from '../packages/ui-kit/scripts/build-registry.mjs';

test('le registry distribué est autonome', async () => {
  const items = await buildRegistry();
  const names = new Set(items.map((item) => `@egen/${item.name}`));
  assert.ok(names.has('@egen/button'));
  for (const item of items) {
    for (const dependency of item.registryDependencies) assert.ok(names.has(dependency), `${item.name} → ${dependency}`);
    assert.doesNotMatch(item.files[0].content, /(from|import)\s*\(?\s*'\.\.?\//, `${item.name} : import relatif`);
  }
});
