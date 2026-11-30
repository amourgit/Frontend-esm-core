#!/usr/bin/env node
// =============================================================================
//  derive-groups — injecte `group` dans les stubs catalogue existants.
//
//  Le groupe d'affichage d'un item = la première section de son chemin dans le
//  registry partagé (registry/new-york-v4/<groupe>/…) : ui, examples, blocks,
//  charts… — la taxonomie native shadcn, comme sur ui.shadcn.com.
//
//  Usage : node scripts/derive-groups.mjs [--dry-run]
// =============================================================================
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS = join(PKG_ROOT, 'src', 'components');
const APP_CATALOG = join(PKG_ROOT, '..', 'apps', 'esm-ui-kit-app', 'src', 'ui-kit', 'catalog');
const dryRun = process.argv.includes('--dry-run');

const groups = new Map();
let touched = 0;
let skipped = 0;

for (const cat of await readdir(COMPONENTS, { withFileTypes: true })) {
  if (!cat.isDirectory()) continue;
  for (const file of await readdir(join(COMPONENTS, cat.name), { withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.ts')) continue;
    const slug = file.name.replace(/\.ts$/, '');
    const barrel = await readFile(join(COMPONENTS, cat.name, file.name), 'utf8');
    const m = barrel.match(/registry\/new-york-v4\/([a-z0-9-]+)\//);
    if (!m) {
      skipped += 1;
      continue;
    }
    const group = m[1];
    groups.set(group, (groups.get(group) ?? 0) + 1);

    const stubPath = join(APP_CATALOG, cat.name, slug, 'index.tsx');
    let stub;
    try {
      stub = await readFile(stubPath, 'utf8');
    } catch {
      continue; // pas de stub catalogue pour cet item
    }
    if (/\bgroup:/.test(stub)) continue; // déjà renseigné
    const next = stub.replace(/(const entry: UiKitComponentEntry = \{\n)/, `$1  group: '${group}',\n`);
    if (next === stub) {
      console.warn(`  ! motif introuvable : ${cat.name}/${slug}`);
      continue;
    }
    if (!dryRun) await writeFile(stubPath, next, 'utf8');
    touched += 1;
  }
}

console.log(`${dryRun ? '[dry-run] ' : ''}${touched} stub(s) mis à jour, ${skipped} item(s) sans registry, ${groups.size} groupe(s) :`);
for (const [g, n] of [...groups.entries()].sort()) console.log(`  ${g}: ${n}`);
