#!/usr/bin/env node
// =============================================================================
//  add-component — importe des composants depuis un registry open-source
//  (format shadcn : `{ files: [{ path, content }] }`) dans @egen-civitas/ui-kit.
//
//  Usage :
//    yarn workspace @egen-civitas/ui-kit add:component <source|url> <item> [options]
//    yarn workspace @egen-civitas/ui-kit add:component <source> --all [options]
//    yarn workspace @egen-civitas/ui-kit add:component <source> --list=<fichier.json> [options]
//
//  Options :
//    --category=<cat>   Catégorie de l'item (data, forms, feedback, layout,
//                       navigation, media…). Défaut : la section du registry.
//    --name=<slug>      Slug de l'item (défaut : nom de l'item registry).
//    --no-catalog       Ne pas générer le stub de vitrine côté esm-ui-kit-app.
//
//  Architecture produite (identique à une installation shadcn) :
//    · les fichiers registry (`registry/<style>/**`) sont fusionnés dans
//      src/registry/new-york-v4/** — arborescence PARTAGÉE entre tous les items
//    · les imports `@/registry/new-york-v4/X` sont réécrits en chemins relatifs
//    · src/components/<cat>/<slug>.ts ré-exporte les fichiers de l'item
//      (export * + export { default as X } pour les defaults nommés)
//    · un stub de vitrine est généré dans
//      packages/apps/esm-ui-kit-app/src/ui-kit/catalog/<cat>/<slug>/index.tsx
//
//  Les items IMPORTANT `next/*` (Server Components, next/link, next/font…)
//  sont ignorés : incompatibles avec le runtime micro-frontend.
// =============================================================================

import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { dirname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_ROOT = join(PKG_ROOT, 'src');
const COMPONENTS_ROOT = join(SRC_ROOT, 'components');
const SHARED_REGISTRY = join(SRC_ROOT, 'registry', 'new-york-v4');
const SOURCES_PATH = join(PKG_ROOT, 'sources.json');
const APP_ROOT = resolve(PKG_ROOT, '..', 'apps', 'esm-ui-kit-app', 'src');
const APP_CATALOG_ROOT = join(APP_ROOT, 'ui-kit', 'catalog');
// Les démos (exemples, blocs, graphiques…) ne font pas partie du paquet : elles vivent dans la vitrine.
const DEMOS_ROOT = join(APP_ROOT, 'demos');
const DEMO_SECTIONS = new Set(['examples', 'blocks', 'charts', 'internal']);
const isDemo = (rel) => DEMO_SECTIONS.has(rel.split('/')[0]);
const REGISTRY_PREFIX = '@/registry/new-york-v4/';

const slugify = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const parseArgs = (argv) => {
  const positional = [];
  const flags = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq === -1) flags[arg.slice(2)] = true;
      else flags[arg.slice(2, eq)] = arg.slice(eq + 1);
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
};

const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

const warn = (message) => console.warn(`  ⚠ ${message}`);

const exists = async (path) =>
  access(path).then(
    () => true,
    () => false,
  );

const loadSources = async () => {
  try {
    return JSON.parse(await readFile(SOURCES_PATH, 'utf8'));
  } catch {
    return [];
  }
};

const registryBase = async (sourceOrUrl) => {
  if (/^https?:\/\//.test(sourceOrUrl)) return sourceOrUrl.replace(/\/+$/, '');
  const sources = await loadSources();
  const source = sources.find((s) => s.name === sourceOrUrl);
  if (!source) {
    fail(
      `Source inconnue « ${sourceOrUrl} ». Connues : ${sources.map((s) => s.name).join(', ') || '(aucune — créer packages/ui-kit/sources.json)'}`,
    );
  }
  return source.registry.replace(/\/+$/, '');
};

const itemUrl = (base, item) => {
  if (/^https?:\/\//.test(item)) return item;
  return `${base}/${String(item).replace(/\.json$/, '')}.json`;
};

const fetchJson = async (url) => {
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
};

const extractFiles = (json) => {
  if (Array.isArray(json?.files)) {
    return json.files
      .filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string')
      .map((f) => ({ path: f.path, content: f.content }));
  }
  if (typeof json?.content === 'string' && typeof json?.target === 'string') {
    return [{ path: json.target, content: json.content }];
  }
  return null;
};

/** Chemin relatif dans le registry partagé : retire le préfixe `registry/<style>/`. */
const sharedRelPath = (path) => {
  const cleaned = path.replace(/\\/g, '/').replace(/^\/+/, '');
  const stripped = cleaned.replace(/^registry\/[^/]+\//, '');
  const normalized = normalize(stripped);
  if (normalized.includes('..') || normalized.startsWith(sep) || /^[a-zA-Z]:/.test(normalized)) {
    fail(`Chemin de fichier refusé : « ${path} »`);
  }
  if (/\.(exe|sh|bat|cmd|ps1)$/i.test(normalized)) {
    fail(`Type de fichier refusé : « ${path} »`);
  }
  return normalized;
};

const usesNext = (files) => files.some((f) => /from\s+['"]next\//.test(f.content));

/** Détecte le nom du composant exporté (named export prioritaire, sinon default). */
const detectExportName = (files) => {
  for (const file of files) {
    if (!/\.(tsx|jsx|ts|js)$/.test(file.path)) continue;
    const named = file.content.match(/export\s+(?:async\s+)?(?:function|const|class)\s+([A-Z]\w+)/);
    if (named) return named[1];
    const list = file.content.match(/export\s*{([^}]+)}/);
    if (list) {
      const first = list[1]
        .split(',')[0]
        .trim()
        .split(/\s+as\s+/)
        .pop();
      if (/^[A-Z]\w*$/.test(first)) return first;
    }
    const def = file.content.match(/export\s+default\s+(?:function|class)?\s*([A-Z]\w+)/);
    if (def) return def[1];
  }
  return null;
};

const defaultExportName = (content) => {
  const m = content.match(
    /export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)|export\s+default\s+([A-Za-z_$][\w$]*)\s*;?\s*$/m,
  );
  return m?.[1] ?? m?.[2] ?? null;
};

const relImport = (fromFile, toNoExt) => {
  let r = relative(dirname(fromFile), toNoExt).replace(/\\/g, '/');
  if (!r.startsWith('.')) r = `./${r}`;
  return r;
};

/**
 * Réécrit `@/registry/new-york-v4/X` : relatif dans le registry du paquet ; pour une démo, relatif entre démos et
 * `@egen-civitas/ui-kit/registry/...` vers le paquet. Le paquet n'importe jamais une démo (couches : layers.json).
 */
const rewriteRegistryImports = (content, filePath) => {
  const demo = filePath.startsWith(DEMOS_ROOT + sep);
  return content.replace(/(@\/registry\/new-york-v4\/)([A-Za-z0-9_./-]+)/g, (_m, _p, spec) => {
    const targetIsDemo = isDemo(spec);
    if (!demo && targetIsDemo) fail(`« ${spec} » est une démo : le paquet ne peut pas l'importer (${filePath})`);
    if (demo && !targetIsDemo) return `@egen-civitas/ui-kit/registry/new-york-v4/${spec.replace(/\.(tsx?|jsx?)$/, '')}`;
    const root = targetIsDemo ? DEMOS_ROOT : SHARED_REGISTRY;
    return relImport(filePath, join(root, spec.replace(/\.(tsx?|jsx?)$/, '')));
  });
};

// ── Catalogue vitrine (esm-ui-kit-app) ──────────────────────────────────────

const catalogStub = ({ slug, importLine, componentName, group }) => `import type React from 'react';
${importLine}
import type { UiKitComponentEntry } from '../../../kit/types';

// =============================================================================
//  ${slug} — entrée vitrine générée par packages/ui-kit/scripts/add-component.mjs
//  Données de démo + documentation (le composant vit dans @egen-civitas/ui-kit, ou dans src/demos pour une démo).
// =============================================================================

const entry: UiKitComponentEntry = {
${group ? `  group: '${group}',\n` : ''}  name: '${slug}',
  description: 'À documenter.',
  component: ${componentName} as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  usage: '<${componentName} />',
  propsDoc: [],
};

export default entry;
`;

const ensureCatalogStub = async ({ slug, category, componentName, group, importLine }) => {
  if (!(await exists(APP_CATALOG_ROOT))) return;
  const dir = join(APP_CATALOG_ROOT, category, slug);
  if (await exists(dir)) return;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.tsx'), catalogStub({ slug, importLine, componentName, group }), 'utf8');
};

// ── Import d'un item ────────────────────────────────────────────────────────

const importItem = async ({ url, slug, category: requestedCategory, catalog }) => {
  let category = requestedCategory;
  const json = await fetchJson(url);
  if (!json) {
    warn(`Ignoré (HTTP/format) : ${url}`);
    return false;
  }
  const files = extractFiles(json);
  if (!files || files.length === 0) {
    warn(`Ignoré (aucun fichier) : ${url}`);
    return false;
  }
  if (usesNext(files)) {
    warn(`Ignoré (dépend de next/* — incompatible MF) : ${url}`);
    return false;
  }

  const deps = [...new Set([...(json.dependencies ?? []), ...(json.devDependencies ?? [])])].filter(
    (d) => typeof d === 'string' && !d.startsWith('workspace:'),
  );
  if (deps.length > 0) {
    console.log(`  · dépendances npm requises : ${deps.join(', ')}`);
  }

  // Catégorie = section native du registry (ui, examples, blocks, charts…), sauf --category explicite.
  category ??= sharedRelPath(files[0].path).split('/')[0];
  const demo = isDemo(category);
  const itemFile = join(COMPONENTS_ROOT, category, `${slug}.ts`);
  const itemDir = join(COMPONENTS_ROOT, category, slug);
  const taken = demo ? join(APP_CATALOG_ROOT, category, slug) : null;
  if (demo ? await exists(taken) : (await exists(itemFile)) || (await exists(itemDir))) {
    warn(`Ignoré (existe déjà) : ${category}/${slug}`);
    return false;
  }

  // 1. Écriture dans le registry partagé (dédup : le fichier existant gagne)
  const contributed = []; // { rel, abs }
  for (const file of files) {
    const rel = sharedRelPath(file.path);
    if (!/\.(ts|tsx|js|jsx|css)$/.test(rel)) continue;
    const base = isDemo(rel) ? DEMOS_ROOT : SHARED_REGISTRY;
    const abs = join(base, rel);
    const isNew = !(await exists(abs));
    if (isNew) {
      if (!abs.startsWith(base + sep)) fail(`Chemin de fichier refusé : « ${file.path} »`);
      await mkdir(dirname(abs), { recursive: true });
      const rewritten = /\.(ts|tsx|js|jsx)$/.test(rel) ? rewriteRegistryImports(file.content, abs) : file.content;
      await writeFile(abs, rewritten, 'utf8');
    }
    contributed.push({ rel, abs });
  }
  if (contributed.length === 0) {
    warn(`Ignoré (aucun fichier source) : ${url}`);
    return false;
  }

  // 2. Redirecteur public de l'item (export * + defaults nommés) — seulement pour le paquet ; une démo est importée directement.
  const lines = [];
  if (!demo) {
    const seenNames = new Set();
    for (const { rel, abs } of contributed) {
      if (
        !/\.(ts|tsx)$/.test(rel) ||
        /index\.(ts|tsx)$/.test(rel) ||
        /\.test\.(ts|tsx)$/.test(rel) ||
        /\.d\.ts$/.test(rel)
      )
        continue;
      const noExt = abs.replace(/\.(ts|tsx)$/, '');
      const relImportPath = relImport(itemFile, noExt);
      lines.push(`export * from '${relImportPath}';`);
      try {
        const name = defaultExportName(await readFile(abs, 'utf8'));
        if (name && !seenNames.has(name)) {
          seenNames.add(name);
          lines.push(`export { default as ${name} } from '${relImportPath}';`);
        }
      } catch {
        /* fichier binaire/cassé : ignoré */
      }
    }
    await mkdir(join(COMPONENTS_ROOT, category), { recursive: true });
    await writeFile(itemFile, `${[...new Set(lines)].join('\n')}\n`, 'utf8');
  }

  // 3. Stub de vitrine — `group` = première section du registry (ui, examples,
  //    blocks, charts…) pour le regroupement façon shadcn.com.
  const componentName = detectExportName(files);
  const group = contributed.map(({ rel }) => rel.split('/')[0]).find(Boolean);
  if (catalog && componentName) {
    const main = contributed.find(({ rel }) => /\.(tsx?)$/.test(rel) && !/index\.|\.test\./.test(rel))?.abs;
    const named =
      main &&
      new RegExp(`export\\s+(?:async\\s+)?(?:function|const|class)\\s+${componentName}\\b`).test(
        await readFile(main, 'utf8'),
      );
    const target =
      demo && main
        ? relImport(join(APP_CATALOG_ROOT, category, slug, 'index.tsx'), main.replace(/\.(tsx?)$/, ''))
        : `@egen-civitas/ui-kit/components/${category}/${slug}`;
    const importLine =
      demo && !named ? `import ${componentName} from '${target}';` : `import { ${componentName} } from '${target}';`;
    await ensureCatalogStub({ slug, category, componentName, group, importLine });
    console.log(`  ✓ ${category}/${slug} — composant « ${componentName} », stub catalogue généré`);
  } else {
    if (catalog) warn(`pas de composant détecté — créez l'entrée catalogue manuellement`);
    console.log(`  ✓ ${category}/${slug} — ${contributed.length} fichier(s)`);
  }
  return true;
};

// ── Liste d'items (index du registry ou fichier local) ──────────────────────

const normalizeItemList = (json) => {
  const arr = Array.isArray(json) ? json : Array.isArray(json?.items) ? json.items : null;
  if (!arr) return null;
  return arr
    .map((item) => (typeof item === 'string' ? { name: item } : item))
    .filter((item) => item && (item.name || item.url))
    .map((item) => item.url ?? item.name);
};

const resolveItems = async ({ base, all, listFile }) => {
  if (listFile) {
    const json = JSON.parse(await readFile(resolve(process.cwd(), listFile), 'utf8'));
    const items = normalizeItemList(json);
    if (!items) fail(`--list : format non reconnu (attendu tableau de noms/urls ou { items: [...] })`);
    return items;
  }
  if (all) {
    for (const candidate of ['index.json', 'registry.json', 'items.json']) {
      const json = await fetchJson(`${base}/${candidate}`);
      const items = json ? normalizeItemList(json) : null;
      if (items) return items;
    }
    fail(
      `Aucun index de registry trouvé sur ${base} (index.json / registry.json / items.json). Utilisez --list=<fichier> ou importez les items un par un.`,
    );
  }
  return null;
};

// ── Main ────────────────────────────────────────────────────────────────────

const main = async () => {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [sourceOrUrl, itemArg] = positional;
  const category = flags.category ? slugify(String(flags.category)) : undefined;
  const catalog = flags['no-catalog'] !== true;

  if (!sourceOrUrl) {
    fail(
      'Usage : yarn workspace @egen-civitas/ui-kit add:component <source|url> <item|--all|--list=f> [--category=cat] [--name=slug] [--no-catalog]',
    );
  }

  const base = await registryBase(sourceOrUrl);
  const items = await resolveItems({ base, all: flags.all === true, listFile: flags.list });

  if (items) {
    console.log(`↙ ${items.length} item(s) depuis ${base} → catégorie « ${category ?? 'selon le registry'} »`);
    let ok = 0;
    let ko = 0;
    for (const item of items) {
      // En mode groupé, --name est ignoré : chaque item garde son propre slug.
      const slug = slugify(String(item).replace(/\.json$/, ''));
      const done = await importItem({ url: itemUrl(base, item), slug, category, catalog });
      if (done) ok += 1;
      else ko += 1;
    }
    console.log(`\nTerminé : ${ok} importé(s), ${ko} ignoré(s).`);
    return;
  }

  if (!itemArg) {
    fail('Item manquant : précisez <item>, --all ou --list=<fichier>');
  }

  const slug = slugify(String(flags.name ?? itemArg).replace(/\.json$/, ''));
  const url = itemUrl(base, itemArg);
  console.log(`↙ ${url}`);
  await importItem({ url, slug, category, catalog });
};

main().catch((err) => fail(err?.message ?? String(err)));
