#!/usr/bin/env node
// Phase 0 — Inventaire des usages du framework dans le Core (XIV.7).
// Les comptes par expressions régulières sont APPROXIMATIFS ; pour migrer, utiliser un codemod (analyse syntaxique).
//   node tools/inventory.mjs [--json]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PATTERNS = {
  facade: /from ['"]@egen-civitas\/esm-framework['"]/g,
  TOPBAR_NAV: /TOPBAR_NAV_SLOT|isNavEntryMeta|NavEntryMeta/g,
  restBaseUrl: /\brestBaseUrl\b/g,
  access: /userHasAccess|isSuperUser|System Developer/g,
  installed: /installedModules/g,
};
const SKIP = new Set(['node_modules', 'dist', '.turbo', 'coverage']);

function* walk(dir) {
  for (const n of readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n);
    const s = statSync(p);
    if (s.isDirectory()) yield* walk(p);
    else if (/\.(ts|tsx)$/.test(n) && !/\.test\./.test(n)) yield p;
  }
}

export function inventory(root = ROOT) {
  const out = Object.fromEntries(Object.keys(PATTERNS).map((k) => [k, { occurrences: 0, files: new Set() }]));
  for (const f of walk(join(root, 'packages'))) {
    const t = readFileSync(f, 'utf8');
    for (const [k, re] of Object.entries(PATTERNS)) {
      const c = (t.match(re) ?? []).length;
      if (c) {
        out[k].occurrences += c;
        out[k].files.add(f.replace(root + '/', ''));
      }
    }
  }
  return Object.fromEntries(
    Object.entries(out).map(([k, v]) => [k, { occurrences: v.occurrences, files: [...v.files].sort() }]),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const inv = inventory();
  if (process.argv.includes('--json')) console.log(JSON.stringify(inv, null, 2));
  else
    for (const [k, v] of Object.entries(inv))
      console.log(k.padEnd(12), String(v.occurrences).padStart(5), 'occurrences,', v.files.length, 'fichiers');
}
