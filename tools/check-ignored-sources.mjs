#!/usr/bin/env node
/**
 * Garde-fou : aucun fichier source d'un paquet ne doit être masqué par .gitignore.
 * Un tel fichier compile chez son auteur mais manque dans le dépôt.
 */
import { execFileSync } from 'node:child_process';

const out = execFileSync(
  'git',
  ['ls-files', '--others', '--ignored', '--exclude-standard', '--', ':(glob)packages/**/src/**'],
  { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
);

const hidden = out
  .split('\n')
  .filter(Boolean)
  .filter((file) => !/(^|\/)(node_modules|dist|coverage|\.turbo)\//.test(file) && !/(\.log|\.DS_Store)$/.test(file));

if (hidden.length) {
  console.error(`✗ ${hidden.length} fichier(s) source ignoré(s) par git :\n  ${hidden.join('\n  ')}`);
  process.exit(1);
}
console.log('✓ aucun fichier source ignoré par git');
