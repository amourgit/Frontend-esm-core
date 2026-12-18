#!/usr/bin/env node
/**
 * Contrôle des changesets en attente.
 *
 * Un changeset qui ne désigne QUE des paquets que Changesets ne versionne pas (paquet inconnu, ou `private` alors que
 * `privatePackages.version` vaut `false` dans `.changeset/config.json`) n'est jamais consommé : le fichier reste sur
 * `main`, chaque push relance l'action de release, qui rouvre aussitôt une PR « chore: release packages » VIDE, sans fin.
 * (Cas réel : un changeset pour une app privée.) Ce contrôle l'interdit.
 *
 * Usage : node tools/check-changesets.mjs        (code de sortie 1 s'il y a une violation)
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Paquets des espaces de travail : nom -> { private }. */
export function readPackages(root = ROOT) {
  const root_package = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const packages = new Map();
  for (const pattern of root_package.workspaces ?? []) {
    const star = pattern.endsWith('/*');
    const base = join(root, star ? pattern.slice(0, -2) : pattern);
    const dirs = star ? (existsSync(base) ? readdirSync(base).map((d) => join(base, d)) : []) : [base];
    for (const dir of dirs) {
      const file = join(dir, 'package.json');
      if (!existsSync(file)) continue;
      const { name, private: isPrivate } = JSON.parse(readFileSync(file, 'utf8'));
      if (name) packages.set(name, { private: isPrivate === true });
    }
  }
  return packages;
}

/** Noms de paquets de l'en-tête d'un changeset (`'nom': minor`). */
export function packagesOf(markdown) {
  const header = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)?.[1] ?? '';
  return [...header.matchAll(/^\s*['"]?([^'":\s][^'":]*?)['"]?\s*:\s*(major|minor|patch)\s*$/gm)].map((m) => m[1]);
}

/** Violations : un tableau de messages. */
export function check(root = ROOT) {
  const dir = join(root, '.changeset');
  if (!existsSync(dir)) return [];
  const config = JSON.parse(readFileSync(join(dir, 'config.json'), 'utf8'));
  const versionsPrivate = config.privatePackages?.version !== false;
  const packages = readPackages(root);
  const problems = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md')) {
    const names = packagesOf(readFileSync(join(dir, file), 'utf8'));
    if (names.length === 0) {
      problems.push(`.changeset/${file} : aucun paquet désigné (en-tête illisible ou vide).`);
      continue;
    }
    const versioned = names.filter((n) => packages.has(n) && (versionsPrivate || !packages.get(n).private));
    if (versioned.length === 0) {
      const why = names.map((n) => (packages.has(n) ? `${n} (privé, non versionné)` : `${n} (inconnu)`)).join(', ');
      problems.push(
        `.changeset/${file} : ne désigne aucun paquet versionné par Changesets — ${why}. Il ne serait jamais consommé et ` +
          `relancerait sans fin la PR de release. Supprimer ce fichier (les apps privées n'ont pas de changeset).`,
      );
      continue;
    }
    // Changesets refuse un fichier qui mêle des paquets versionnés et des paquets qu'il ignore (privés non versionnés,
    // inconnus) : `yarn release` échoue et la release entière est bloquée (cas réel : app-shell + ui-kit).
    const skipped = names.filter((n) => !versioned.includes(n));
    if (skipped.length > 0) {
      problems.push(
        `.changeset/${file} : mêle des paquets versionnés (${versioned.join(', ')}) et des paquets ignorés ` +
          `(${skipped.join(', ')}). Changesets refuse ce mélange et bloque la release : retirer les paquets ignorés.`,
      );
    }
  }
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const problems = check();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('✓ changesets en attente : tous consommables');
}
