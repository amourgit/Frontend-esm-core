import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { NPM_SCOPE, PUBLISH_TARGETS, toPublishedManifest } from './publish-targets.mjs';

const manifests = execFileSync('git', ['ls-files', 'package.json', 'packages/*/package.json', 'packages/*/*/package.json'], {
  encoding: 'utf8',
})
  .split('\n')
  .filter(Boolean)
  .map((file) => ({ file, ...JSON.parse(readFileSync(file, 'utf8')) }))
  .filter((manifest) => manifest.name && !manifest.name.includes('__'));

const publics = manifests.filter((manifest) => !manifest.private);

test('le workspace garde le scope @egen ; seul le nom publié est sous @egen-civitas', () => {
  assert.deepEqual(manifests.filter(({ name }) => !name.startsWith('@egen/')).map(({ name }) => name), []);
  for (const target of PUBLISH_TARGETS) assert.ok(target.npmName.startsWith(NPM_SCOPE), target.npmName);
});

test('seul le ui-kit est public, et il est déclaré comme cible de publication', () => {
  assert.deepEqual(publics.map(({ name }) => name).sort(), ['@egen/ui-kit']);
  assert.deepEqual(PUBLISH_TARGETS.map(({ workspaceName }) => workspaceName).sort(), ['@egen/ui-kit']);
  for (const target of PUBLISH_TARGETS) {
    assert.equal(JSON.parse(readFileSync(`${target.dir}/package.json`, 'utf8')).name, target.workspaceName);
  }
});

test('le Shell, les apps et le tooling consomment le ui-kit du workspace, jamais npm', () => {
  for (const manifest of manifests) {
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
      assert.equal(manifest[field]?.['@egen-civitas/ui-kit'], undefined, `${manifest.file} → ${field}`);
      const range = manifest[field]?.['@egen/ui-kit'];
      if (range && field !== 'peerDependencies') assert.match(range, /^workspace:/, `${manifest.file} → ${field}`);
    }
  }
});

test('le manifeste publié est renommé, non privé, sans workspace: ni scripts de cycle de vie', () => {
  const [target] = PUBLISH_TARGETS;
  const source = JSON.parse(readFileSync(`${target.dir}/package.json`, 'utf8'));
  const published = toPublishedManifest({ ...source, private: true }, target);
  assert.equal(published.name, '@egen-civitas/ui-kit');
  assert.equal(published.private, undefined);
  assert.equal(published.scripts?.prepublishOnly, undefined);
  assert.equal(published.version, source.version);
  assert.throws(() => toPublishedManifest({ ...source, dependencies: { x: 'workspace:*' } }, target), /workspace:/);
  assert.throws(() => toPublishedManifest({ ...source, name: '@egen/autre' }, target), /attendu/);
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
