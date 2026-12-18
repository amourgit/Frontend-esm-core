import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { check, packagesOf } from './check-changesets.mjs';

function repo({ privateVersion = false, changesets = {} }) {
  const root = mkdtempSync(join(tmpdir(), 'changesets-'));
  const write = (path, data) => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), typeof data === 'string' ? data : JSON.stringify(data));
  };
  write('package.json', { workspaces: ['packages/apps/*', 'packages/ui-kit'] });
  write('packages/apps/esm-priv-app/package.json', { name: '@egen/esm-priv-app', private: true });
  write('packages/ui-kit/package.json', { name: '@egen/ui-kit' });
  write('.changeset/config.json', { privatePackages: { version: privateVersion, tag: false } });
  write('.changeset/README.md', '# changesets');
  for (const [file, text] of Object.entries(changesets)) write(`.changeset/${file}`, text);
  return root;
}
const md = (...pairs) => `---\n${pairs.map(([n, b]) => `'${n}': ${b}`).join('\n')}\n---\n\nfeat: x\n`;

test('lit les paquets de l’en-tête', () => {
  assert.deepEqual(packagesOf(md(['@egen/a', 'minor'], ['b', 'patch'])), ['@egen/a', 'b']);
  assert.deepEqual(packagesOf('pas d’en-tête'), []);
});

test('un changeset pour un paquet versionné est accepté', () => {
  assert.deepEqual(check(repo({ changesets: { 'a.md': md(['@egen/ui-kit', 'minor']) } })), []);
});

test('un changeset visant seulement une app privée est refusé (boucle de PR vides)', () => {
  const problems = check(repo({ changesets: { 'a.md': md(['@egen/esm-priv-app', 'minor']) } }));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /privé, non versionné/);
});

test('un paquet inconnu est refusé', () => {
  assert.match(check(repo({ changesets: { 'a.md': md(['@egen/inexistant', 'patch']) } }))[0], /inconnu/);
});

test('un changeset mêlant privé et versionné est refusé (Changesets bloque la release)', () => {
  const root = repo({ changesets: { 'a.md': md(['@egen/esm-priv-app', 'minor'], ['@egen/ui-kit', 'patch']) } });
  const problems = check(root);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /mêle des paquets versionnés \(@egen\/ui-kit\) et des paquets ignorés \(@egen\/esm-priv-app\)/);
});

test('si les paquets privés sont versionnés, le changeset privé est accepté', () => {
  const root = repo({ privateVersion: true, changesets: { 'a.md': md(['@egen/esm-priv-app', 'minor']) } });
  assert.deepEqual(check(root), []);
});

test('le dépôt courant ne contient aucun changeset bloqué', () => {
  assert.deepEqual(check(), []);
});
