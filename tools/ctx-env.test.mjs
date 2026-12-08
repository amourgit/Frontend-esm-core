/**
 * Tests du contrôle de démarrage EGEN_CTX_* (tools/ctx-env.mjs). Lancer : node --test tools/ctx-env.test.mjs
 * Règle testée : activé (spaces/full) sans les noms par défaut ⇒ démarrage REFUSÉ, avec un message explicite.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { NAME_MAX_LENGTH, formatCtxEnvReport, nameProblem, validateCtxEnv } from './ctx-env.mjs';

const TOOL = resolve(dirname(fileURLToPath(import.meta.url)), 'ctx-env.mjs');
const vars = (result) => result.errors.map((e) => e.variable);

test('éteint (absent, vide ou « off ») : rien n’est exigé', () => {
  for (const env of [
    {},
    { EGEN_CTX_MODE: '' },
    { EGEN_CTX_MODE: '  ' },
    { EGEN_CTX_MODE: 'off' },
    { EGEN_CTX_MODE: 'OFF' },
  ]) {
    const result = validateCtxEnv(env);
    assert.equal(result.mode, 'off');
    assert.deepEqual(result.errors, []);
  }
});

test('éteint : les autres réglages invalides ne sont pas examinés (le système n’existe pas)', () => {
  assert.deepEqual(validateCtxEnv({ EGEN_CTX_MODE: 'off', EGEN_CTX_PERSIST: 'nimporte' }).errors, []);
});

test('mode « spaces » : seul le nom de l’Espace par défaut est exigé', () => {
  assert.deepEqual(vars(validateCtxEnv({ EGEN_CTX_MODE: 'spaces' })), ['EGEN_CTX_DEFAULT_SPACE_NAME']);
  assert.deepEqual(validateCtxEnv({ EGEN_CTX_MODE: 'spaces', EGEN_CTX_DEFAULT_SPACE_NAME: 'Mon espace' }).errors, []);
});

test('mode « full » : le nom de l’Espace ET celui du Site sont exigés', () => {
  assert.deepEqual(vars(validateCtxEnv({ EGEN_CTX_MODE: 'full' })), [
    'EGEN_CTX_DEFAULT_SPACE_NAME',
    'EGEN_CTX_DEFAULT_SITE_NAME',
  ]);
  assert.deepEqual(vars(validateCtxEnv({ EGEN_CTX_MODE: 'full', EGEN_CTX_DEFAULT_SPACE_NAME: 'E' })), [
    'EGEN_CTX_DEFAULT_SITE_NAME',
  ]);
  assert.deepEqual(vars(validateCtxEnv({ EGEN_CTX_MODE: 'full', EGEN_CTX_DEFAULT_SITE_NAME: 'S' })), [
    'EGEN_CTX_DEFAULT_SPACE_NAME',
  ]);
  assert.deepEqual(
    validateCtxEnv({ EGEN_CTX_MODE: 'full', EGEN_CTX_DEFAULT_SPACE_NAME: 'E', EGEN_CTX_DEFAULT_SITE_NAME: 'S' }).errors,
    [],
  );
});

test('en mode « spaces », le nom du Site n’est PAS exigé', () => {
  assert.deepEqual(validateCtxEnv({ EGEN_CTX_MODE: 'spaces', EGEN_CTX_DEFAULT_SPACE_NAME: 'E' }).errors, []);
});

test('la casse et les espaces autour du mode sont tolérés', () => {
  assert.deepEqual(vars(validateCtxEnv({ EGEN_CTX_MODE: '  FULL ' })), [
    'EGEN_CTX_DEFAULT_SPACE_NAME',
    'EGEN_CTX_DEFAULT_SITE_NAME',
  ]);
});

test('un mode inconnu est une ERREUR (jamais lu comme « off » en silence quand on a voulu activer)', () => {
  const result = validateCtxEnv({ EGEN_CTX_MODE: 'ful' });
  assert.deepEqual(vars(result), ['EGEN_CTX_MODE']);
  assert.match(result.errors[0].problem, /valeur inconnue/);
});

test('un nom blanc, trop long ou contenant des caractères interdits est refusé', () => {
  assert.equal(nameProblem('   '), 'absente ou vide');
  assert.equal(nameProblem(undefined), 'absente ou vide');
  assert.match(nameProblem('x'.repeat(NAME_MAX_LENGTH + 1)), /trop longue/);
  assert.match(nameProblem('Espace <b>'), /caractère interdit/);
  assert.match(nameProblem('Espace\nsuite'), /caractère interdit/);
  assert.match(nameProblem('Espace\u0000'), /caractère interdit/);
  assert.equal(nameProblem('x'.repeat(NAME_MAX_LENGTH)), null);
});

test('les noms accentués, avec apostrophe ou guillemets sont acceptés (rien d’une organisation n’est imposé)', () => {
  for (const name of ['Espace par défaut', "L'espace commun", 'Zone « partagée »', 'Espace 1', '協作空間']) {
    assert.equal(nameProblem(name), null, name);
  }
});

test('une valeur fournie mais invalide est une erreur (identifiant, privilège, paramètre, persistance)', () => {
  const base = { EGEN_CTX_MODE: 'spaces', EGEN_CTX_DEFAULT_SPACE_NAME: 'E' };
  assert.deepEqual(vars(validateCtxEnv({ ...base, EGEN_CTX_DEFAULT_SPACE: 'Mon Espace' })), ['EGEN_CTX_DEFAULT_SPACE']);
  assert.deepEqual(vars(validateCtxEnv({ ...base, EGEN_CTX_ADMIN_PRIVILEGE: 'a b' })), ['EGEN_CTX_ADMIN_PRIVILEGE']);
  assert.deepEqual(vars(validateCtxEnv({ ...base, EGEN_CTX_SPACE_PARAM: '1x' })), ['EGEN_CTX_SPACE_PARAM']);
  assert.deepEqual(vars(validateCtxEnv({ ...base, EGEN_CTX_PERSIST: 'cloud' })), ['EGEN_CTX_PERSIST']);
  assert.deepEqual(
    validateCtxEnv({ ...base, EGEN_CTX_DEFAULT_SPACE: 'mon-espace', EGEN_CTX_PERSIST: 'local' }).errors,
    [],
  );
});

test('persistance « http » : l’URL est exigée et ne doit être ni dangereuse ni porter d’identifiants (variable PUBLIQUE)', () => {
  const base = { EGEN_CTX_MODE: 'spaces', EGEN_CTX_DEFAULT_SPACE_NAME: 'E', EGEN_CTX_PERSIST: 'http' };
  assert.deepEqual(vars(validateCtxEnv(base)), ['EGEN_CTX_PERSIST_URL']);
  assert.deepEqual(validateCtxEnv({ ...base, EGEN_CTX_PERSIST_URL: '/egen-civitas/context' }).errors, []);
  assert.deepEqual(validateCtxEnv({ ...base, EGEN_CTX_PERSIST_URL: 'https://api.exemple.org/ctx' }).errors, []);
  for (const url of [
    'javascript:alert(1)',
    'data:text/html,x',
    '//evil.example/x',
    'https://user:secret@api.exemple.org/ctx',
  ]) {
    assert.deepEqual(vars(validateCtxEnv({ ...base, EGEN_CTX_PERSIST_URL: url })), ['EGEN_CTX_PERSIST_URL'], url);
  }
});

test('un booléen ambigu est un avertissement, jamais un blocage', () => {
  const result = validateCtxEnv({
    EGEN_CTX_MODE: 'spaces',
    EGEN_CTX_DEFAULT_SPACE_NAME: 'E',
    EGEN_CTX_LOCK: 'peut-être',
  });
  assert.deepEqual(result.errors, []);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /EGEN_CTX_LOCK/);
});

test('le rapport est EXPLICITE : variable, problème, valeur lue, valeur à définir, où, comment désactiver', () => {
  const report = formatCtxEnvReport(validateCtxEnv({ EGEN_CTX_MODE: 'full', EGEN_CTX_DEFAULT_SPACE_NAME: '<x>' }));
  for (const expected of [
    'DÉMARRAGE REFUSÉ',
    'EGEN_CTX_MODE=full',
    'EGEN_CTX_DEFAULT_SPACE_NAME',
    'Valeur lue : "<x>"',
    'caractère interdit',
    'EGEN_CTX_DEFAULT_SITE_NAME',
    'Valeur lue : (non définie)',
    'À définir : EGEN_CTX_DEFAULT_SITE_NAME="Site par défaut"',
    '.env.development',
    'EGEN_CTX_MODE=off',
    '14-espaces-et-sites-par-defaut.md',
  ]) {
    assert.ok(report.includes(expected), `le rapport doit contenir « ${expected} »`);
  }
});

test('le rapport n’affiche jamais une valeur démesurée en entier (tronquée)', () => {
  const report = formatCtxEnvReport(
    validateCtxEnv({ EGEN_CTX_MODE: 'spaces', EGEN_CTX_DEFAULT_SPACE_NAME: 'x'.repeat(500) }),
  );
  assert.ok(!report.includes('x'.repeat(200)));
});

test('exécutable : code 1 et rapport sur stderr quand le système est activé sans noms', () => {
  const result = spawnSync(process.execPath, [TOOL], {
    env: { PATH: process.env.PATH, EGEN_CTX_MODE: 'full' },
    encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /DÉMARRAGE REFUSÉ/);
  assert.match(result.stderr, /EGEN_CTX_DEFAULT_SPACE_NAME/);
  assert.match(result.stderr, /EGEN_CTX_DEFAULT_SITE_NAME/);
});

test('exécutable : code 0 quand tout est fourni, ou quand le système est éteint', () => {
  const ok = spawnSync(process.execPath, [TOOL], {
    env: {
      PATH: process.env.PATH,
      EGEN_CTX_MODE: 'full',
      EGEN_CTX_DEFAULT_SPACE_NAME: 'E',
      EGEN_CTX_DEFAULT_SITE_NAME: 'S',
    },
    encoding: 'utf8',
  });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(spawnSync(process.execPath, [TOOL], { env: { PATH: process.env.PATH }, encoding: 'utf8' }).status, 0);
});

test('serve-prod REFUSE de démarrer (code 1, rapport explicite) quand le système est activé sans noms par défaut', () => {
  const serveProd = resolve(dirname(TOOL), 'serve-prod.mjs');
  const result = spawnSync(process.execPath, [serveProd], {
    env: {
      PATH: process.env.PATH,
      PORT: '0',
      EGEN_CTX_MODE: 'spaces',
      // '' neutralise le repli sur .env/.env.production (loadDotenv ne remplit que les variables absentes).
      EGEN_CTX_DEFAULT_SPACE_NAME: '',
    },
    encoding: 'utf8',
    timeout: 20_000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /DÉMARRAGE REFUSÉ/);
  assert.match(result.stderr, /EGEN_CTX_DEFAULT_SPACE_NAME/);
  // Un seul problème signalé : le nom du Site n'est PAS exigé en mode « spaces » (il n'apparaît que dans le rappel général).
  assert.match(result.stderr, /ce 1 problème/);
  assert.doesNotMatch(result.stderr, /À définir : EGEN_CTX_DEFAULT_SITE_NAME/);
});
