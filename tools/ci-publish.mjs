#!/usr/bin/env node
/**
 * Publication npm du Core (CI) : seuls les paquets de tools/publish-targets.mjs sortent, sous leur nom npm
 * `@egen-civitas/*`, alors que le workspace garde `@egen/*` (consommé en `workspace:*` par le Shell, les apps et
 * le tooling). Pour chaque cible absente du registre : `npm pack` (sans scripts, `dist/` déjà construit), renommage
 * du manifeste dans le tarball extrait, puis `npm publish`. `changeset publish` n'est pas utilisé : il publierait
 * le nom de workspace.
 *
 * Usage : node tools/ci-publish.mjs [--tag next]. Échecs remontés en annotations GitHub ; aucun secret écrit.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISH_TARGETS, toPublishedManifest } from './publish-targets.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const REGISTRY = 'https://registry.npmjs.org';
const tagIndex = process.argv.indexOf('--tag');
const TAG = tagIndex > 0 ? process.argv[tagIndex + 1] : 'latest';
const token = process.env.YARN_NPM_AUTH_TOKEN || process.env.NPM_AUTH_TOKEN;
const escape = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const annotate = (level, title, message) => console.log(`::${level} title=${title}::${escape(message)}`);
const redact = (text) => (token ? text.split(token).join('***') : text);

if (!token) {
  annotate(
    'error',
    'Secret npm absent',
    'Ni NPM_TOKEN ni NPM_AUTH_TOKEN ne sont visibles par ce workflow. Ajouter un secret de DÉPÔT (Settings > Secrets and variables > Actions > Repository secrets), pas un secret d’environnement.',
  );
  process.exit(1);
}

// npm (10.x) ignore `npm_config_//registry.npmjs.org/:_authToken` (ENEEDAUTH) : le jeton passe par un .npmrc
// temporaire qui ne contient que `${NPM_AUTH_TOKEN}` (expansion par npm), jamais le secret lui-même.
const work = mkdtempSync(join(tmpdir(), 'egen-publish-'));
const userconfig = join(work, '.npmrc');
writeFileSync(userconfig, `//registry.npmjs.org/:_authToken=\${NPM_AUTH_TOKEN}\nregistry=${REGISTRY}/\n`, { mode: 0o600 });
const env = { ...process.env, NPM_AUTH_TOKEN: token, NPM_CONFIG_USERCONFIG: userconfig };
const run = (cmd, args, options = {}) => spawnSync(cmd, args, { env, encoding: 'utf8', ...options });
const fail = (title, result) => {
  annotate('error', title, redact(`${result.stderr || ''}${result.stdout || ''}`.trim().slice(-1200)));
  process.exit(1);
};

const whoami = run('npm', ['whoami', '--registry', REGISTRY]);
if (whoami.status !== 0) fail('Token npm refusé', whoami);
annotate('notice', 'npm', `Publication en tant que « ${whoami.stdout.trim()} » (tag ${TAG}).`);

for (const target of PUBLISH_TARGETS) {
  const cwd = join(ROOT, target.dir);
  const manifest = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  const spec = `${target.npmName}@${manifest.version}`;

  const view = run('npm', ['view', spec, 'version', '--registry', REGISTRY]);
  if (view.status === 0 && view.stdout.trim() === manifest.version) {
    console.log(`= ${spec} déjà publié`);
    continue;
  }

  const packDir = join(work, target.npmName.replace('/', '__'));
  mkdirSync(packDir, { recursive: true });
  const pack = run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', packDir], { cwd });
  if (pack.status !== 0) fail(`npm pack ${target.workspaceName}`, pack);
  const tarball = join(packDir, JSON.parse(pack.stdout)[0].filename);
  const untar = run('tar', ['-xzf', tarball, '-C', packDir]);
  if (untar.status !== 0) fail(`Extraction ${target.workspaceName}`, untar);

  const staged = join(packDir, 'package');
  const stagedManifest = JSON.parse(readFileSync(join(staged, 'package.json'), 'utf8'));
  writeFileSync(join(staged, 'package.json'), `${JSON.stringify(toPublishedManifest(stagedManifest, target), null, 2)}\n`);

  const publish = run('npm', ['publish', staged, '--access', 'public', '--tag', TAG, '--ignore-scripts', '--registry', REGISTRY], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  process.stdout.write(redact(publish.stdout || ''));
  if (publish.status !== 0) fail(`Publication npm échouée (${spec})`, publish);
  annotate('notice', 'Publié', `${spec} (depuis ${target.workspaceName})`);
}
