import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const manifests = execFileSync('git', ['ls-files', 'package.json', 'packages/*/package.json', 'packages/*/*/package.json'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter(Boolean)
  .map((file) => ({ file, ...JSON.parse(readFileSync(file, 'utf8')) }))
  .filter((manifest) => manifest.name && !manifest.name.includes('__'));

const publics = manifests.filter((manifest) => !manifest.private);

test('tout paquet du Core est sous le scope npm @egen-civitas (le scope @egen n’est pas publiable)', () => {
  assert.deepEqual(manifests.filter(({ name }) => !name.startsWith('@egen-civitas/')).map(({ name }) => name), []);
});

/** Liste blanche : seuls ces paquets sortent sur npm. Tout autre paquet doit rester `private` (apps comprises). */
const PUBLIC_PACKAGES = ['@egen-civitas/egen', '@egen-civitas/esm-app-shell', '@egen-civitas/ui-kit'];

test('seuls les paquets de la liste blanche sont publics', () => {
  assert.deepEqual(publics.map(({ name }) => name).sort(), PUBLIC_PACKAGES);
});

test('un paquet public porte les métadonnées de publication', () => {
  const incomplete = publics.filter(
    (manifest) => manifest.publishConfig?.access !== 'public' || !manifest.repository?.directory || !manifest.license,
  );
  assert.deepEqual(incomplete.map(({ name }) => name), []);
});

test('chaque changeset vise un paquet existant du dépôt', () => {
  const names = new Set(manifests.map(({ name }) => name));
  for (const file of readdirSync('.changeset').filter((name) => name.endsWith('.md') && name !== 'README.md')) {
    const header = readFileSync(`.changeset/${file}`, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    for (const [, name] of header.matchAll(/^['"]?(@[^'":]+)['"]?\s*:/gm)) assert.ok(names.has(name), `${file} → ${name}`);
  }
});

test('seuls release.yml et publish-next.yml publient', () => {
  for (const file of readdirSync('.github/workflows')) {
    const content = readFileSync(`.github/workflows/${file}`, 'utf8');
    const publishes = /ci:publish|changeset publish|npm publish/.test(content) || /NPM_(AUTH_)?TOKEN/.test(content);
    assert.equal(publishes, ['release.yml', 'publish-next.yml'].includes(file), file);
  }
});
