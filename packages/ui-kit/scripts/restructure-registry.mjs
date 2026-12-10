#!/usr/bin/env node
// =============================================================================
//  restructure-registry — migration one-shot des imports registry shadcn
//
//  Les items importés par add-component vivent chacun dans
//  src/components/<cat>/<slug>/registry/new-york-v4/** avec des imports
//  `@/registry/new-york-v4/...` qui supposent un projet shadcn plat.
//
//  Ce script :
//    1. déplace tous les fichiers registry/* vers src/registry/new-york-v4/
//       (arborescence partagée, déduplication premier-venu)
//    2. réécrit les imports `@/registry/new-york-v4/X` en chemins relatifs
//    3. régénère src/components/<cat>/<slug>/index.ts pour ne ré-exporter
//       que les fichiers propres à l'item
//    4. nettoie les dossiers registry/ vidés dans les items
//
//  Après ça, `autres/*` est hors du barrel racine (src/index.ts) : les items
//  sont consommés par import profond `@egen-civitas/ui-kit/src/components/<cat>/<slug>`.
// =============================================================================

import { mkdir, writeFile, readFile, readdir, rename, rm, access } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const COMPONENTS = join(SRC, 'components');
const SHARED = join(SRC, 'registry', 'new-york-v4');
const REGISTRY_PREFIX = '@/registry/new-york-v4/';

const exists = async (p) => access(p).then(() => true, () => false);
const walk = async (dir, base = dir, out = []) => {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, base, out);
    else out.push(relative(base, p));
  }
  return out;
};

// Chemin relatif POSIX entre deux fichiers (sans extension pour les imports)
const relImport = (fromFile, toNoExt) => {
  let r = relative(dirname(fromFile), toNoExt).replace(/\\/g, '/');
  if (!r.startsWith('.')) r = `./${r}`;
  return r;
};

const main = async () => {
  // 1. Inventaire : pour chaque item, la liste de ses fichiers registry
  const items = []; // { slugDir, files: [relpaths under registry/new-york-v4] }
  for (const cat of await readdir(COMPONENTS, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const slug of await readdir(join(COMPONENTS, cat.name), { withFileTypes: true })) {
      if (!slug.isDirectory()) continue;
      const itemDir = join(COMPONENTS, cat.name, slug.name);
      const marker = join(itemDir, 'registry', 'new-york-v4');
      if (!(await exists(marker))) continue;
      const files = await walk(marker);
      items.push({ cat: cat.name, slug: slug.name, dir: itemDir, marker, files });
    }
  }
  console.log(`${items.length} items avec fichiers registry`);

  // 2. Déplacement + déduplication (premier venu gagne)
  const moved = new Map(); // relUnderShared -> absolute target
  const conflicts = [];
  for (const item of items) {
    for (const rel of item.files) {
      const src = join(item.marker, rel);
      const dst = join(SHARED, rel);
      if (await exists(dst)) {
        conflicts.push(`${item.slug}: ${rel} (doublon ignoré)`);
        continue;
      }
      await mkdir(dirname(dst), { recursive: true });
      await rename(src, dst);
      moved.set(`${item.cat}/${item.slug}/${rel}`, dst);
    }
  }
  if (conflicts.length) {
    console.log(`${conflicts.length} doublons ignorés (exemples):`);
    conflicts.slice(0, 10).forEach((c) => console.log(`  · ${c}`));
  }

  // 3. Réécriture des imports @/registry/new-york-v4/X → relatifs
  const sharedFiles = await walk(SHARED);
  let rewrites = 0;
  const importRe = /(@\/registry\/new-york-v4\/)([A-Za-z0-9_./-]+)/g;
  for (const rel of sharedFiles) {
    if (!/\.(ts|tsx|js|jsx)$/.test(rel)) continue;
    const file = join(SHARED, rel);
    const content = await readFile(file, 'utf8');
    if (!content.includes(REGISTRY_PREFIX)) continue;
    const next = content.replace(importRe, (_m, _p, spec) => {
      rewrites += 1;
      // spec peut être 'ui/button' ou 'ui/button.tsx' — on vise le fichier sans ext
      const target = join(SHARED, spec.replace(/\.(tsx?|jsx?)$/, ''));
      return relImport(file, target);
    });
    await writeFile(file, next, 'utf8');
  }
  console.log(`${rewrites} imports @/registry réécrits`);

  // 4. index.ts par item : ne ré-exporte que SES fichiers (ceux qu'il a fournis)
  for (const item of items) {
    const lines = [];
    for (const rel of item.files) {
      if (!/\.(ts|tsx)$/.test(rel) || /index\.(ts|tsx)$/.test(rel) || /\.test\.(ts|tsx)$/.test(rel) || /\.d\.ts$/.test(rel)) continue;
      // Le fichier a pu être un doublon (pas déplacé) : on pointe quand même
      // vers l'emplacement partagé — le contenu y est (premier venu).
      const target = join(SHARED, rel).replace(/\.(ts|tsx)$/, '');
      lines.push(`export * from '${relImport(join(item.dir, 'index.ts'), target)}';`);
    }
    await writeFile(join(item.dir, 'index.ts'), `${[...new Set(lines)].join('\n')}\n`, 'utf8');
    // 5. Nettoyage des dossiers registry/ vidés
    await rm(join(item.dir, 'registry'), { recursive: true, force: true });
  }
  console.log('index.ts régénérés, dossiers registry/ nettoyés');
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
