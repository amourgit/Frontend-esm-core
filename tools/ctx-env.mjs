#!/usr/bin/env node
/**
 * Contrôle de DÉMARRAGE des variables EGEN_CTX_* (système de contexte Espace / Site).
 *
 * Règle (docs/architecture-espace-site/05 et 14) : le système de contexte est éteint par défaut ; dès qu'il est ACTIVÉ
 * explicitement (EGEN_CTX_MODE = spaces | full), le déploiement DOIT fournir les noms par défaut, sinon le serveur REFUSE
 * de démarrer, avec un message explicite :
 *   - mode « spaces » : EGEN_CTX_DEFAULT_SPACE_NAME (nom de l'Espace par défaut) ;
 *   - mode « full »   : EGEN_CTX_DEFAULT_SPACE_NAME ET EGEN_CTX_DEFAULT_SITE_NAME.
 * Éteint (off ou absent), rien n'est exigé.
 *
 * Aucune valeur d'organisation n'est codée ici : ce sont des règles de FORME (présence, longueur, caractères). Les noms
 * eux-mêmes vivent dans le .env du déploiement et se renomment ensuite à chaud depuis l'administration.
 *
 * Usage :
 *   node tools/ctx-env.mjs --dev   # lit les .env comme `egen develop` (défauts du framework + .env + .env.development + process.env)
 *   node tools/ctx-env.mjs         # lit process.env seul (production)
 *   import { validateCtxEnv, formatCtxEnvReport } from './ctx-env.mjs'   # serve-prod.mjs
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

/** Longueur maximale d'un nom par défaut. */
export const NAME_MAX_LENGTH = 80;
/** Caractères refusés dans un nom : contrôles et chevrons (le nom est injecté dans une page HTML par le pont). */
const hasForbiddenCharacter = (name) =>
  Array.from(name).some((char) => {
    const code = char.codePointAt(0) ?? 0;
    return code <= 0x1f || code === 0x7f || char === '<' || char === '>';
  });
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const PARAM_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/;
const PRIVILEGE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const MODES = ['off', 'spaces', 'full'];
const PERSISTENCE = ['memory', 'local', 'http'];
const BOOLEANS = ['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'];

const clean = (value) => (typeof value === 'string' ? value.trim() : '');
const shown = (value) => {
  const text = JSON.stringify(String(value ?? ''));
  return text.length > 70 ? `${text.slice(0, 67)}…"` : text;
};

/** Contrôle de forme d'un nom par défaut. Retourne un texte d'erreur, ou null. */
export function nameProblem(value) {
  const name = clean(value);
  if (name === '') return 'absente ou vide';
  if (name.length > NAME_MAX_LENGTH) return `trop longue (${name.length} caractères, maximum ${NAME_MAX_LENGTH})`;
  if (hasForbiddenCharacter(name)) return 'contient un caractère interdit (caractère de contrôle, « < » ou « > »)';
  return null;
}

/**
 * Valide les variables EGEN_CTX_* d'un environnement. Pure : ne lit rien, ne quitte rien.
 * @param {Record<string, string | undefined>} env
 * @returns {{ mode: 'off'|'spaces'|'full', errors: Array<{ variable: string, found: string|null, problem: string, hint: string }>, warnings: string[] }}
 */
export function validateCtxEnv(env) {
  const errors = [];
  const warnings = [];
  const get = (key) => clean(env[key]);
  const fail = (variable, problem, hint) =>
    errors.push({
      variable,
      found: env[variable] === undefined || get(variable) === '' ? null : shown(env[variable]),
      problem,
      hint,
    });

  const rawMode = get('EGEN_CTX_MODE').toLowerCase();
  if (rawMode !== '' && !MODES.includes(rawMode)) {
    fail(
      'EGEN_CTX_MODE',
      `valeur inconnue (valeurs admises : ${MODES.join(', ')})`,
      'EGEN_CTX_MODE=off   (ou spaces, ou full)',
    );
    return { mode: 'off', errors, warnings };
  }
  const mode = rawMode === '' ? 'off' : rawMode;
  if (mode === 'off') return { mode, errors, warnings };

  // ── Noms par défaut, OBLIGATOIRES quand le système est activé ─────────────────────────────────
  const spaceName = nameProblem(env.EGEN_CTX_DEFAULT_SPACE_NAME);
  if (spaceName) {
    fail(
      'EGEN_CTX_DEFAULT_SPACE_NAME',
      `${spaceName} — le nom affiché de l'Espace par défaut est obligatoire dès que le mode est « ${mode} »`,
      'EGEN_CTX_DEFAULT_SPACE_NAME="Espace par défaut"',
    );
  }
  if (mode === 'full') {
    const siteName = nameProblem(env.EGEN_CTX_DEFAULT_SITE_NAME);
    if (siteName) {
      fail(
        'EGEN_CTX_DEFAULT_SITE_NAME',
        `${siteName} — le nom affiché du Site par défaut est obligatoire en mode « full »`,
        'EGEN_CTX_DEFAULT_SITE_NAME="Site par défaut"',
      );
    }
  }

  // ── Autres réglages : une valeur FOURNIE mais invalide est une erreur (jamais corrigée en silence) ─
  const pointer = get('EGEN_CTX_DEFAULT_SPACE');
  if (pointer !== '' && !ID_PATTERN.test(pointer)) {
    fail(
      'EGEN_CTX_DEFAULT_SPACE',
      'identifiant invalide (slug : a-z, 0-9, « - » ou « _ », 1 à 64 caractères, jamais en tête)',
      'EGEN_CTX_DEFAULT_SPACE=mon-espace',
    );
  }
  const privilege = get('EGEN_CTX_ADMIN_PRIVILEGE');
  if (privilege !== '' && !PRIVILEGE_PATTERN.test(privilege)) {
    fail(
      'EGEN_CTX_ADMIN_PRIVILEGE',
      'nom de privilège invalide (lettres, chiffres, « . », « : », « _ », « - », 64 caractères maximum)',
      'EGEN_CTX_ADMIN_PRIVILEGE=context.admin',
    );
  }
  const param = get('EGEN_CTX_SPACE_PARAM');
  if (param !== '' && !PARAM_PATTERN.test(param)) {
    fail(
      'EGEN_CTX_SPACE_PARAM',
      "nom de paramètre d'URL invalide (commence par une lettre ; lettres, chiffres, « _ », « - » ; 32 caractères maximum)",
      'EGEN_CTX_SPACE_PARAM=space',
    );
  }
  const persist = get('EGEN_CTX_PERSIST').toLowerCase();
  if (persist !== '' && !PERSISTENCE.includes(persist)) {
    fail(
      'EGEN_CTX_PERSIST',
      `valeur inconnue (valeurs admises : ${PERSISTENCE.join(', ')})`,
      'EGEN_CTX_PERSIST=memory',
    );
  }
  const persistUrl = get('EGEN_CTX_PERSIST_URL');
  if (persist === 'http' && persistUrl === '') {
    fail(
      'EGEN_CTX_PERSIST_URL',
      'absente alors que EGEN_CTX_PERSIST=http',
      'EGEN_CTX_PERSIST_URL=/egen-civitas/context',
    );
  }
  if (persistUrl !== '') {
    if (/^\s*(javascript|data|vbscript):/i.test(persistUrl) || persistUrl.startsWith('//')) {
      fail(
        'EGEN_CTX_PERSIST_URL',
        'schéma ou forme interdits (javascript:, data:, vbscript:, URL « //hôte »)',
        'EGEN_CTX_PERSIST_URL=/egen-civitas/context',
      );
    } else if (/^[a-z][a-z0-9+.-]*:\/\/[^/@\s]*@/i.test(persistUrl)) {
      fail(
        'EGEN_CTX_PERSIST_URL',
        'contient des identifiants (« utilisateur:mot-de-passe@ ») : cette variable est PUBLIQUE, servie au navigateur',
        'EGEN_CTX_PERSIST_URL=/egen-civitas/context',
      );
    }
  }

  // ── Booléens ambigus : avertissement seulement (le Core les lit : faux = false/0/no/off, tout le reste = vrai) ─
  for (const key of [
    'EGEN_CTX_ADMIN',
    'EGEN_CTX_LOCK',
    'EGEN_CTX_REMEMBER',
    'EGEN_CTX_URL_SYNC',
    'EGEN_CTX_TENANT_SCOPED',
  ]) {
    const value = get(key).toLowerCase();
    if (value !== '' && !BOOLEANS.includes(value)) {
      warnings.push(
        `${key}=${shown(env[key])} n'est pas un booléen reconnu (${BOOLEANS.join(', ')}) : lu comme « vrai ».`,
      );
    }
  }
  return { mode, errors, warnings };
}

/** Rapport lisible d'un démarrage refusé : QUOI, POURQUOI, OÙ le définir, COMMENT désactiver. */
export function formatCtxEnvReport({ mode, errors, warnings = [] }, { source = 'les variables d’environnement' } = {}) {
  const bar = '═'.repeat(78);
  const lines = [
    '',
    bar,
    ' ✖ DÉMARRAGE REFUSÉ — configuration du système de contexte (EGEN_CTX_*) invalide',
    bar,
    ` Le système de contexte (Espace / Site) est ACTIVÉ (EGEN_CTX_MODE=${mode}) mais sa configuration est incomplète ou invalide.`,
    ` Le serveur ne démarre pas tant que ${errors.length > 1 ? 'ces' : 'ce'} ${errors.length} problème${errors.length > 1 ? 's ne sont pas corrigés' : ' n’est pas corrigé'} :`,
    '',
  ];
  errors.forEach((error, index) => {
    lines.push(`  ${index + 1}. ${error.variable}`);
    lines.push(`     Problème : ${error.problem}`);
    lines.push(`     Valeur lue : ${error.found ?? '(non définie)'}`);
    lines.push(`     À définir : ${error.hint}`);
    lines.push('');
  });
  lines.push(
    ` Où les définir (lu depuis ${source}) :`,
    '   • développement : .env.development (ou .env) à la racine du Core ;',
    '   • production    : variables d’environnement du serveur (EGEN_CTX_*).',
    '',
    ' Pour DÉSACTIVER le système de contexte : EGEN_CTX_MODE=off (ou retirer la variable).',
    ' Exigences : mode « spaces » → EGEN_CTX_DEFAULT_SPACE_NAME ; mode « full » → EGEN_CTX_DEFAULT_SPACE_NAME et EGEN_CTX_DEFAULT_SITE_NAME.',
    ' Documentation : example.env (section « SYSTÈME DE CONTEXTE ») et docs/architecture-espace-site/14-espaces-et-sites-par-defaut.md.',
  );
  if (warnings.length > 0) lines.push('', ' Avertissements :', ...warnings.map((w) => `   • ${w}`));
  lines.push(bar, '');
  return lines.join('\n');
}

/** Valide et QUITTE (code 1) avec le rapport en cas d'erreur. À appeler au démarrage d'un serveur. */
export function assertCtxEnv(env, options) {
  const result = validateCtxEnv(env);
  if (result.errors.length > 0) {
    console.error(formatCtxEnvReport(result, options));
    process.exit(1);
  }
  for (const warning of result.warnings) console.warn(`[ctx] ${warning}`);
  return result;
}

// ── Exécution directe : `node tools/ctx-env.mjs [--dev]` ───────────────────────────────────────
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dev = process.argv.includes('--dev');
  let env = process.env;
  let source = 'process.env';
  if (dev) {
    // Même résolution que `egen develop` : défauts du framework < .env < .env.development < process.env.
    const { resolvePublicEnv } = createRequire(import.meta.url)('@egen-civitas/rspack-config');
    env = resolvePublicEnv(process.cwd(), 'development');
    source = 'les .env du Core (défauts du framework, .env, .env.development) et process.env';
  }
  const { mode } = assertCtxEnv(env, { source });
  console.log(`[ctx] EGEN_CTX_MODE=${mode} — configuration du système de contexte valide.`);
}
