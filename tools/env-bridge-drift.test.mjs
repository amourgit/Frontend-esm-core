/**
 * Test de dérive du pont de production EGEN_CTX_* (chantier Espace/Site, étape 1.9).
 * Lancer : node --test tools/env-bridge-drift.test.mjs
 *
 * `serve-prod.mjs` recopie à la main la liste des variables relayées au navigateur (`BRIDGED`). Une variable
 * oubliée serait ignorée EN SILENCE. Ce test vérifie que la liste contient exactement les 15 couples
 * `EGEN_CTX_* -> egenCtx*` attendus, dans l'ordre, et que chaque clé `window` est typée dans le paquet publié
 * `@egen-civitas/esm-globals` (donc connue du framework). Le serveur démarre à l'import : on lit donc le fichier.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Les 15 variables du système de contexte (docs/architecture-espace-site/05-activation-et-desactivation.md §3). */
const EXPECTED = [
  ['EGEN_CTX_MODE', 'egenCtxMode'],
  ['EGEN_CTX_DEFAULT_SPACE', 'egenCtxDefaultSpace'],
  ['EGEN_CTX_DEFAULT_SPACE_NAME', 'egenCtxDefaultSpaceName'],
  ['EGEN_CTX_DEFAULT_SITE_NAME', 'egenCtxDefaultSiteName'],
  ['EGEN_CTX_PRESET', 'egenCtxPreset'],
  ['EGEN_CTX_BOOTSTRAP_URL', 'egenCtxBootstrapUrl'],
  ['EGEN_CTX_ADMIN', 'egenCtxAdmin'],
  ['EGEN_CTX_ADMIN_PRIVILEGE', 'egenCtxAdminPrivilege'],
  ['EGEN_CTX_LOCK', 'egenCtxLock'],
  ['EGEN_CTX_PERSIST', 'egenCtxPersist'],
  ['EGEN_CTX_PERSIST_URL', 'egenCtxPersistUrl'],
  ['EGEN_CTX_REMEMBER', 'egenCtxRemember'],
  ['EGEN_CTX_URL_SYNC', 'egenCtxUrlSync'],
  ['EGEN_CTX_SPACE_PARAM', 'egenCtxSpaceParam'],
  ['EGEN_CTX_TENANT_SCOPED', 'egenCtxTenantScoped'],
];

const source = readFileSync(resolve(ROOT, 'tools/serve-prod.mjs'), 'utf8');
const bridged = [...source.matchAll(/^\s*\['(EGEN_[A-Z_]+)',\s*'(egen[A-Za-z]+)',\s*'(string|boolean)'\],$/gm)];
const ctx = bridged.filter((m) => m[1].startsWith('EGEN_CTX_'));

test('serve-prod : la liste BRIDGED relaie exactement les 15 variables EGEN_CTX_*, dans l’ordre', () => {
  assert.deepEqual(
    ctx.map((m) => [m[1], m[2]]),
    EXPECTED,
  );
});

test('serve-prod : les variables du contexte sont relayées comme chaînes (la normalisation vit dans le Core)', () => {
  assert.ok(ctx.length > 0);
  for (const m of ctx) assert.equal(m[3], 'string', `${m[1]} doit être relayée en chaîne`);
});

test('serve-prod : aucun doublon de variable ni de clé window dans BRIDGED', () => {
  assert.equal(new Set(bridged.map((m) => m[1])).size, bridged.length);
  assert.equal(new Set(bridged.map((m) => m[2])).size, bridged.length);
});

test('les clés window sont déclarées dans les types Window du framework installé', () => {
  const types = readFileSync(resolve(ROOT, 'node_modules/@egen-civitas/esm-globals/dist/types.d.ts'), 'utf8');
  for (const [, windowKey] of EXPECTED) {
    assert.match(
      types,
      new RegExp(`\\b${windowKey}\\?:`),
      `${windowKey} absent des types Window (framework trop ancien ?)`,
    );
  }
});

test('le pont de build du shell installé relaie les mêmes variables (même ordre)', () => {
  const shell = readFileSync(resolve(ROOT, 'node_modules/@egen-civitas/esm-app-shell/rspack.config.js'), 'utf8');
  const body = shell.match(/const EGEN_CTX_ENV_TO_WINDOW_KEY = \{([\s\S]*?)\};/)?.[1] ?? '';
  const shellPairs = [...body.matchAll(/(EGEN_CTX_[A-Z_]+):\s*'(egenCtx[A-Za-z]+)'/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(shellPairs, EXPECTED);
});
