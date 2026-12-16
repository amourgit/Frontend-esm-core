#!/usr/bin/env node
/**
 * Toute app traduit TOUS ses textes en français ET en anglais : mêmes clés dans `en.json` et `fr.json`,
 * clés `t('…')` du code et clés `*Key` de `routes.json` présentes, et pas de français dans `en.json`.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(import.meta.url), '../..');
const APPS = join(ROOT, 'packages/apps');
// Vitrine développeur : textes de démonstration, hors périmètre.
const EXEMPT = new Set(['esm-ui-kit-app']);

const readJson = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
const sources = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|spec|d)\.tsx?$/.test(entry.name) ? [path] : [];
  });

const problems = [];
for (const app of readdirSync(APPS).filter((name) => !EXEMPT.has(name))) {
  const src = join(APPS, app, 'src');
  if (!existsSync(src)) continue;
  const en = readJson(join(APPS, app, 'translations/en.json'));
  const fr = readJson(join(APPS, app, 'translations/fr.json'));
  const used = new Set([...Object.keys(en), ...Object.keys(fr)]);
  for (const file of sources(src)) {
    for (const [, key] of readFileSync(file, 'utf8').matchAll(/(?<![\w.])t\(\s*['"]([\w-]+)['"]/g)) used.add(key);
  }
  for (const { meta = {} } of readJson(join(src, 'routes.json')).extensions ?? []) {
    for (const [name, value] of Object.entries(meta)) if (name.endsWith('Key') && name !== 'iconKey') used.add(value);
  }
  for (const key of used) {
    // Les pluriels i18next (`clé_one`, `clé_other`) couvrent la clé de base.
    const has = (dictionary) => key in dictionary || `${key}_other` in dictionary;
    if (!has(en)) problems.push(`${app} : « ${key} » absent de en.json`);
    if (!has(fr)) problems.push(`${app} : « ${key} » absent de fr.json`);
  }
  for (const [key, value] of Object.entries(en)) {
    if (/[éèêàçùîô]/.test(value)) problems.push(`${app} : en.json « ${key} » contient du français`);
  }
}

if (problems.length) {
  console.error(problems.sort().join('\n'));
  console.error(`\n${problems.length} problème(s) de traduction.`);
  process.exit(1);
}
console.log('Traductions complètes (fr, en).');
