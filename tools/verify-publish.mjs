#!/usr/bin/env node
/**
 * Verrou de publication : pour chaque cible de tools/publish-targets.mjs, lance `publint` contre le VRAI tarball (`npm pack`,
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
import { PUBLISH_TARGETS } from './publish-targets.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publint = join(root, 'node_modules', '.bin', 'publint');

const env = { ...process.env, npm_config_ignore_scripts: 'true' };
let failed = false;

for (const { dir, expectedFiles: expected, npmName } of PUBLISH_TARGETS) {
  const cwd = join(root, dir);
  const name = `${JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).name} → ${npmName}`;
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
  // npm < 11 : tableau ; npm >= 11 : objet indexé par nom de paquet.
  const packed = JSON.parse(pack.stdout);
  const entry = Array.isArray(packed) ? packed[0] : Object.values(packed)[0];
  const files = new Set(entry.files.map((file) => file.path));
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
