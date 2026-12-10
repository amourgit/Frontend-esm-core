#!/usr/bin/env node
/**
 * Migration des apps : `@egen-civitas/ui-kit/components/autres/<nom>` → `…/components/<section>/<nom>`.
 * La section est lue dans le paquet installé (aucune table à maintenir).
 *
 *   node node_modules/@egen-civitas/ui-kit/scripts/migrate-autres.mjs src [--dry-run]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function sectionIndex(componentsDir = [join(root, 'src/components'), join(root, 'dist/components')].find(existsSync)) {
  const index = new Map();
  for (const section of readdirSync(componentsDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const file of readdirSync(join(componentsDir, section.name))) {
      const name = file.match(/^([a-z0-9-]+)\.(ts|js)$/)?.[1];
      if (name) index.set(name, [...new Set([...(index.get(name) ?? []), section.name])]);
    }
  }
  return index;
}

/** Réécrit les imports ; un nom inconnu ou ambigu est laissé tel quel et signalé. */
export function migrate(source, index) {
  const unresolved = [];
  const code = source.replace(/(@egen(?:-civitas)?\/ui-kit\/components\/)autres\/([a-z0-9-]+)/g, (match, prefix, name) => {
    const sections = name === 'utils' ? ['ui'] : index.get(name);
    if (sections?.length === 1) return `${prefix}${sections[0]}/${name}`;
    unresolved.push(name);
    return match;
  });
  return { code, unresolved };
}

function* sources(path) {
  if (statSync(path).isFile()) return yield path;
  for (const entry of readdirSync(path)) {
    if (!['node_modules', 'dist', '.git'].includes(entry)) yield* sources(join(path, entry));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [target, ...flags] = process.argv.slice(2);
  if (!target) {
    console.error('Usage : migrate-autres.mjs <dossier> [--dry-run]');
    process.exit(1);
  }
  const index = sectionIndex();
  let changed = 0;
  const unresolved = [];
  for (const file of sources(resolve(target))) {
    if (!/\.(tsx?|jsx?|mjs)$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    const result = migrate(source, index);
    unresolved.push(...result.unresolved.map((name) => `${file} → ${name}`));
    if (result.code === source) continue;
    changed += 1;
    if (!flags.includes('--dry-run')) writeFileSync(file, result.code);
  }
  console.log(`${changed} fichier(s) ${flags.includes('--dry-run') ? 'à migrer' : 'migré(s)'}`);
  if (unresolved.length) {
    console.error(`À traiter à la main :\n  ${unresolved.join('\n  ')}`);
    process.exit(1);
  }
}
