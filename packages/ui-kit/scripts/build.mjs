#!/usr/bin/env node
/**
 * Build @egen-civitas/ui-kit — calqué sur le pattern des packages framework
 * (swc transpile src → dist + tsc pour les .d.ts, voir tsconfig.build.json).
 *
 * - .ts/.tsx (hors *.test.*, *.d.ts) → transpilés en .js ESM (JSX automatique)
 * - tout le reste (.css, .module.css, .json, .d.ts) → copié tel quel dans dist/
 * - dist/ est vidé avant chaque build
 */
import { transform } from '@swc/core';
import { mkdir, readdir, readFile, rm, stat, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const TRANSPILED = /\.(ts|tsx)$/;
const SKIPPED = /\.(test|spec)\.(ts|tsx)$|\.d\.ts$/;

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else yield full;
  }
}

await rm(DIST, { recursive: true, force: true });

let transpiled = 0;
let copied = 0;
for await (const file of walk(SRC)) {
  const rel = path.relative(SRC, file);
  const out = path.join(DIST, rel);
  await mkdir(path.dirname(out), { recursive: true });

  if (SKIPPED.test(rel)) continue;

  if (TRANSPILED.test(rel)) {
    const source = await readFile(file, 'utf8');
    const { code } = await transform(source, {
      filename: file,
      jsc: {
        parser: { syntax: 'typescript', tsx: rel.endsWith('.tsx') },
        target: 'es2020',
        transform: { react: { runtime: 'automatic' } },
      },
      module: { type: 'es6' },
      sourceMaps: false,
    });
    await writeFile(out.replace(/\.(ts|tsx)$/, '.js'), code);
    transpiled += 1;
  } else {
    await copyFile(file, out);
    copied += 1;
  }
}

console.log(`@egen-civitas/ui-kit build: ${transpiled} fichier(s) transpilé(s), ${copied} copié(s) → dist/`);
