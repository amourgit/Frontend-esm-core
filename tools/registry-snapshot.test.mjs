import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSnapshot, BASELINE } from './registry-snapshot.mjs';

test('l’instantané est déterministe', () => {
  assert.deepEqual(buildSnapshot(), buildSnapshot());
});
test('l’instantané courant égale la référence commitée', () => {
  assert.deepEqual(buildSnapshot(), JSON.parse(readFileSync(BASELINE, 'utf8')));
});
test('chaque app a un nom de paquet et des tableaux', () => {
  for (const [name, a] of Object.entries(buildSnapshot().apps)) {
    assert.match(name, /^@egen-civitas\//);
    assert.ok(Array.isArray(a.pages) && Array.isArray(a.extensions) && Array.isArray(a.modals));
  }
});
