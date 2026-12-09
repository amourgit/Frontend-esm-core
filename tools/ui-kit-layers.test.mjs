import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const kit = fileURLToPath(new URL('../packages/ui-kit/', import.meta.url));
const root = join(kit, 'src/registry/new-york-v4');
const { couches } = JSON.parse(readFileSync(join(kit, 'layers.json'), 'utf8'));
const rank = new Map(couches.flatMap((folders, level) => folders.map((folder) => [folder, level])));
const folders = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

test('chaque dossier du registry a une couche déclarée, et une seule', () => {
  const declared = [...rank.keys()];
  assert.deepEqual([...declared].sort(), [...folders].sort());
});

test('aucune dépendance remontante', () => {
  const violations = [];
  for (const entry of readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(entry) || /\.test\./.test(entry)) continue;
    const from = entry.split(/[\\/]/)[0];
    for (const [, spec] of readFileSync(join(root, entry), 'utf8').matchAll(/(?:from|import\()\s*'(\.[^']*)'/g)) {
      const to = relative(root, resolve(root, dirname(entry), spec)).split(/[\\/]/)[0];
      if (to === from || !folders.includes(to)) continue;
      const allowed = rank.get(to) < rank.get(from);
      if (!allowed) violations.push(`${entry} → ${to}`);
    }
  }
  assert.deepEqual(violations, []);
});

test('les démos amont restent hors du paquet (elles vivent dans la vitrine)', () => {
  for (const demo of ['examples', 'blocks', 'charts', 'internal']) assert.ok(!folders.includes(demo), demo);
});
