#!/usr/bin/env node
/**
 * Verrou de publication : pour chaque bibliothèque publiée, lance `publint` contre le VRAI tarball (`npm pack`,
 * le mécanisme de `changeset publish`) et vérifie que les fichiers promis aux consommateurs y sont.
 * Ne construit rien : `dist/` doit exister (yarn build). `prepack` est neutralisé pour ne pas reconstruire.
 *
 * Les applications (`*-app`) ne sont pas des bibliothèques importables : elles sont chargées via import map.
 * `attw` n'est volontairement pas un verrou : ces paquets ciblent les bundlers. Le `dist` du ui-kit est de l'ESM aux imports
 * sans extension : il NE faut PAS déclarer `"type": "module"` (rspack refuse alors ces imports). Niveau publint : erreurs seules.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publint = join(root, 'node_modules', '.bin', 'publint');

/** dir → fichiers qui doivent figurer dans le tarball. */
const LIBRARIES = {
  'packages/ui-kit': [
    'dist/index.js',
    'dist/internal.js',
    'dist/r/registry.json',
    'dist/r/button.json',
    'dist/r/theme.json',
    'egen.tw.css',
    'styles.css',
  ],
  'packages/tooling/egen': ['default-rspack-config.cjs', 'dist/cli.js'],
  'packages/shell/esm-app-shell': ['dist/index.html'],
};

const env = { ...process.env, npm_config_ignore_scripts: 'true' };
let failed = false;

for (const [dir, expected] of Object.entries(LIBRARIES)) {
  const cwd = join(root, dir);
  const { name } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  if (!existsSync(join(cwd, 'dist'))) {
    console.error(`✗ ${name} : dist/ absent (lancer « yarn build » avant)`);
    failed = true;
    continue;
  }

  const pack = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd, env, encoding: 'utf8' });
  if (pack.status !== 0) {
    console.error(`✗ ${name} : npm pack a échoué\n${pack.stderr}`);
    failed = true;
    continue;
  }
  const files = new Set(JSON.parse(pack.stdout)[0].files.map((file) => file.path));
  const missing = expected.filter((file) => !files.has(file));
  if (missing.length) {
    console.error(`✗ ${name} : absent du tarball : ${missing.join(', ')}`);
    failed = true;
  }

  const lint = spawnSync(publint, ['.', '--pack', 'npm', '--level', 'error'], { cwd, env, encoding: 'utf8' });
  if (lint.status !== 0) {
    console.error(`✗ ${name} : publint\n${lint.stdout}${lint.stderr}`);
    failed = true;
  } else if (!missing.length) {
    console.log(`✓ ${name} : tarball conforme (${files.size} fichiers)`);
  }
}

process.exit(failed ? 1 : 0);
