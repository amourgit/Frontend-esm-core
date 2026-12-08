#!/usr/bin/env node
// =============================================================================
//  Génère src/ui-kit/kit/catalog-index.generated.ts
//
//  Le catalog de la vitrine est découvert par convention : chaque dossier
//  `src/ui-kit/catalog/<catégorie>/<nom>/index.tsx` exporte une entrée par
//  défaut. `import.meta.glob` n'étant pas supporté par rspack (API Vite), on
//  matérialise la découverte en imports explicites — déterministe et identique
//  sous rspack (build/serve) comme sous vitest.
//
//  Appelé automatiquement par rspack.config.js et vitest.config.ts ; le script
//  `typescript` le rejoue aussi pour que tsc voie toujours un index frais.
//  Le fichier généré est commité : l'IDE et tsc fonctionnent sans le lancer.
// =============================================================================

import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalogDir = join(appRoot, 'src', 'ui-kit', 'catalog');
const outFile = join(appRoot, 'src', 'ui-kit', 'kit', 'catalog-index.generated.ts');

const dirNames = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

/** Liste triée des entrées `{ category, name }` présentes dans le catalog. */
export function listCatalogEntries() {
  const entries = [];
  for (const category of dirNames(catalogDir)) {
    const categoryDir = join(catalogDir, category);
    for (const name of dirNames(categoryDir)) {
      if (existsSync(join(categoryDir, name, 'index.tsx'))) {
        entries.push({ category, name });
      }
    }
  }
  return entries;
}

/** Contenu du fichier généré pour une liste d'entrées. */
export function renderCatalogIndex(entries) {
  const imports = entries.map(
    ({ category, name }, i) => `import catalogEntry${i} from '../catalog/${category}/${name}/index';`,
  );
  const modules = entries.map(
    ({ category, name }, i) => `  { category: '${category}', entry: catalogEntry${i} }, // ${name}`,
  );
  return `/* eslint-disable */
// ⚠️  FICHIER GÉNÉRÉ — ne pas éditer à la main.
//  Régénéré par scripts/generate-catalog.mjs (rspack.config.js, vitest.config.ts,
//  script \`typescript\`). Une entrée = un dossier
//  src/ui-kit/catalog/<catégorie>/<nom>/index.tsx exportant une entrée par défaut.

${imports.join('\n')}

export interface UiKitCatalogModule {
  category: string;
  entry: unknown;
}

export const uiKitCatalogModules: UiKitCatalogModule[] = [
${modules.join('\n')}
];
`;
}

/** Écrit l'index généré ; retourne true si le fichier a changé. */
export function generateCatalogIndex() {
  const content = renderCatalogIndex(listCatalogEntries());
  if (existsSync(outFile) && readFileSync(outFile, 'utf8') === content) {
    return false;
  }
  writeFileSync(outFile, content);
  return true;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const changed = generateCatalogIndex();
  process.stdout.write(
    `${changed ? 'catalog-index.generated.ts régénéré' : 'catalog-index.generated.ts déjà à jour'} (${listCatalogEntries().length} entrées)\n`,
  );
}
