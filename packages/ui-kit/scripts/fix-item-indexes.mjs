#!/usr/bin/env node
// =============================================================================
//  fix-item-indexes — complète les index.ts des items après restructure-registry
//
//  `export *` ne ré-exporte pas les `export default`. Les fichiers registry
//  shadcn utilisent massivement `export default function XDemo` : on ajoute donc
//  `export { default as <Nom> } from '<fichier>'` pour chaque default nommé,
//  afin que les entrées catalogue (`import { X } from '@egen-civitas/ui-kit/src/...')
//  résolvent correctement.
// =============================================================================

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const COMPONENTS = join(SRC, 'components');

const defaultNameRe = /export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)|export\s+default\s+([A-Za-z_$][\w$]*)\s*;?\s*$/m;

const main = async () => {
  let items = 0;
  let added = 0;
  for (const cat of await readdir(COMPONENTS, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const slug of await readdir(join(COMPONENTS, cat.name), { withFileTypes: true })) {
      if (!slug.isDirectory()) continue;
      const indexPath = join(COMPONENTS, cat.name, slug.name, 'index.ts');
      let content;
      try {
        content = await readFile(indexPath, 'utf8');
      } catch {
        continue;
      }
      const dir = dirname(indexPath);
      const extra = [];
      const seen = new Set();
      for (const line of content.split('\n')) {
        const m = line.match(/export \* from '([^']+)';/);
        if (!m) continue;
        const base = resolve(dir, m[1]);
        let src;
        for (const candidate of [`${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')]) {
          try {
            src = await readFile(candidate, 'utf8');
            break;
          } catch {
            /* essaie le suivant */
          }
        }
        if (src === undefined) continue;
        const dm = src.match(defaultNameRe);
        const name = dm?.[1] ?? dm?.[2];
        if (name && !seen.has(name)) {
          seen.add(name);
          extra.push(`export { default as ${name} } from '${m[1]}';`);
          added += 1;
        }
      }
      if (extra.length > 0) {
        await writeFile(indexPath, `${content.trimEnd()}\n${extra.join('\n')}\n`, 'utf8');
        items += 1;
      }
    }
  }
  console.log(`${items} index.ts enrichis, ${added} ré-exports default ajoutés`);
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
