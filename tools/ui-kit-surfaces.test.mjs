import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const src = new URL('../packages/ui-kit/src/', import.meta.url);
const exportsOf = (file) =>
  [...readFileSync(new URL(file, src), 'utf8').matchAll(/^export \* from '([^']+)';/gm)].map((m) => m[1]);
const runtime = exportsOf('runtime.ts');

test('aucun module n’est listé deux fois dans les barrels', () => {
  for (const surface of [['foundation.ts', 'runtime.ts'], ['foundation.ts', 'index.ts']]) {
    const all = surface.flatMap(exportsOf).filter((name) => name !== './foundation');
    assert.deepEqual(all.filter((name, i) => all.indexOf(name) !== i), [], surface.join(' + '));
  }
});

test('la racine @egen-civitas/ui-kit n’exporte aucun module à état (sinon le singleton est contourné)', () => {
  const root = [...exportsOf('index.ts'), ...exportsOf('foundation.ts')];
  assert.deepEqual(root.filter((name) => runtime.includes(name) || name === './runtime'), []);
});

test('pas de catégorie fourre-tout dans les composants publics', () => {
  assert.ok(!existsSync(new URL('components/autres', src)));
});
