/** Les pages RH à colonnes passent par la mise en page commune (voir AGENTS.md, « Mise en page des pages »). */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../packages/apps/esm-rh-app/src/features/', import.meta.url));

/** Une page migrée s'ajoute ici et n'en sort plus. */
const MIGRATED = [
  'personnel/directory/personnel-directory.component.tsx',
  'personnel/fiche/fiche-layout.component.tsx',
  'evenements-presence/evenements-presence-page.component.tsx',
];
/** Dette connue : cette liste ne doit que raccourcir. */
const OWN_STRUCTURE = [];
/** Signes qu'une page construit sa propre structure de régions ou mesure elle-même ses hauteurs. */
const OWN = /getRegionSystem|regionStyle\(|useFillHeight|100vh|data-egen-fill/;

const sources = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });

test('les pages migrées passent par la mise en page commune', () => {
  for (const file of MIGRATED) {
    assert.match(readFileSync(join(ROOT, file), 'utf8'), /<(ThreeColumnsLayout|RegionLayout)\b/, file);
  }
});

test('aucune page ne construit sa propre structure, hors dette listée', () => {
  const offenders = sources(ROOT)
    .filter((path) => OWN.test(readFileSync(path, 'utf8')))
    .map((path) => relative(ROOT, path).replace(/\\/g, '/'));
  assert.deepEqual(offenders.sort(), OWN_STRUCTURE);
});
