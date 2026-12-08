import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { removeTrailingSlash } from './helpers';

/**
 * Chemins EGEN_* (EGEN_SPA_PATH, EGEN_PUBLIC_PATH, EGEN_API_URL) : jamais de valeur en dur
 * dans le code — elles viennent exclusivement des variables d'environnement. `resolvePublicEnv`
 * ne les expose pas (il ne filtre que les préfixes EGEN_DEV_ et EGEN_CTX_), d'où ce chargeur dédié, aligné sur
 * la hiérarchie de loadMonorepoEnv : .env < .env.local < .env.<mode> < .env.<mode>.local,
 * puis process.env en couche prioritaire. Absente ou vide : erreur explicite.
 */

function parseDotenv(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

/**
 * Racine du projet : package.json ancêtre déclarant des `workspaces` (même règle que
 * findMonorepoRoot du framework). À défaut, le cwd lui-même — le .env d'un projet
 * autonome est alors cherché dans le dossier courant.
 */
function findEnvRoot(startDir: string): string {
  let dir = startDir;
  for (let i = 0; i < 10; i++) {
    const pkgFile = resolve(dir, 'package.json');
    if (existsSync(pkgFile)) {
      try {
        const pkg = JSON.parse(readFileSync(pkgFile, 'utf8'));
        if (Array.isArray(pkg.workspaces) || Array.isArray(pkg.workspaces?.packages)) return dir;
      } catch {
        // package.json illisible — on continue de remonter
      }
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

/** Environnement fusionné : .env* de la racine projet puis process.env par-dessus. */
export function resolvePathEnv(cwd: string, mode = 'development'): Record<string, string | undefined> {
  const root = findEnvRoot(cwd);
  const merged: Record<string, string> = {};
  for (const name of ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]) {
    const file = resolve(root, name);
    if (existsSync(file)) Object.assign(merged, parseDotenv(file));
  }
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

export function requireEnvPath(env: Record<string, string | undefined>, key: string): string {
  const raw = env[key]?.trim();
  const value = raw ? removeTrailingSlash(raw) : '';
  if (!value) {
    throw new Error(
      `${key} est obligatoire mais n'est pas définie. ` +
        `La définir dans le .env du projet (ou .env.<mode>), ou dans l'environnement.`,
    );
  }
  return value;
}
