#!/usr/bin/env node
/**
 * Publication npm pour la CI : `changeset publish`, précédée d'un contrôle d'accès, et dont l'échec est remonté en
 * annotation GitHub lisible (sinon l'action n'affiche que « Publish command exited with code 1 »).
 * Aucun secret n'est écrit : GitHub masque la valeur du token dans les logs.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const REGISTRY = 'https://registry.npmjs.org';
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

// npm (10.x) ignore la variable d'env `npm_config_//registry.npmjs.org/:_authToken` (ENEEDAUTH alors que le secret est
// présent) : le jeton doit passer par un fichier .npmrc. Le fichier ne contient que `${NPM_AUTH_TOKEN}` (expansion par
// npm) : le secret n'est jamais écrit sur disque.
const userconfig = join(mkdtempSync(join(tmpdir(), 'npmrc-')), '.npmrc');
writeFileSync(userconfig, `//registry.npmjs.org/:_authToken=\${NPM_AUTH_TOKEN}\nregistry=${REGISTRY}/\n`, { mode: 0o600 });
const env = { ...process.env, NPM_AUTH_TOKEN: token, NPM_CONFIG_USERCONFIG: userconfig };
const whoami = spawnSync('npm', ['whoami', '--registry', REGISTRY], { env, encoding: 'utf8' });
if (whoami.status !== 0) {
  annotate('error', 'Token npm refusé', redact(`npm whoami a échoué : ${(whoami.stderr || whoami.stdout).trim().slice(-400)}`));
  process.exit(1);
}
annotate('notice', 'npm', `Publication en tant que « ${whoami.stdout.trim()} ».`);

const lines = [];
const publish = spawn('yarn', ['changeset', 'publish'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const stream of [publish.stdout, publish.stderr]) {
  stream.on('data', (chunk) => {
    const text = redact(chunk.toString());
    process.stdout.write(text);
    lines.push(...text.split('\n').filter(Boolean));
  });
}
publish.on('close', (code) => {
  if (code !== 0) {
    const failures = lines.filter((line) => /error|E40[13]|E404|forbidden|permission|not in this registry|unauthorized/i.test(line));
    annotate('error', 'Publication npm échouée', (failures.length ? failures : lines).slice(-14).join('\n'));
  }
  process.exit(code ?? 1);
});
