#!/usr/bin/env node
// Garde-fou : le ui-kit ne se publie que via tools/ci-publish.mjs, qui renomme `@egen/ui-kit` (nom de workspace)
// en `@egen-civitas/ui-kit`. Un `npm publish` / `changeset publish` direct depuis le workspace est refusé.
import { readFileSync } from 'node:fs';

const { name } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (!name.startsWith('@egen-civitas/')) {
  console.error(`✗ « ${name} » n'est pas publiable tel quel : passer par « yarn ci:publish » (publie @egen-civitas/ui-kit).`);
  process.exit(1);
}
