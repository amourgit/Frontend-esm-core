#!/usr/bin/env node
/**
 * Distribution « mode copie » : génère dist/r/*.json au format standard shadcn (registry / registry-item)
 * à partir des primitives `ui` et des hooks qu'elles utilisent. Rien n'est maintenu à la main.
 *
 * Côté app consommatrice (components.json) : "registries": { "@egen": "<url de dist/r>/{name}.json" }
 * puis `npx shadcn@latest add @egen-civitas/button`.
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'src/registry/new-york-v4');
const IMPORT = /((?:from|import)\s*\(?\s*)'([^']+)'/g;
const HOST_PROVIDED = new Set(['react', 'react-dom']);

const packageName = (spec) => spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');

export async function buildRegistry() {
  const manifest = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  const ranges = { ...manifest.peerDependencies, ...manifest.dependencies };
  const available = new Map();
  for (const folder of ['ui', 'hooks']) {
    for (const file of await readdir(path.join(SOURCE, folder))) {
      if (!/\.tsx?$/.test(file) || /\.test\./.test(file)) continue;
      available.set(file.replace(/\.tsx?$/, ''), { folder, file });
    }
  }

  const items = new Map();
  const add = async (name) => {
    if (items.has(name)) return;
    const { folder, file } = available.get(name);
    const dependencies = new Set();
    const registryDependencies = new Set();
    const source = await readFile(path.join(SOURCE, folder, file), 'utf8');
    const content = source.replace(IMPORT, (match, head, spec) => {
      if (!spec.startsWith('.')) {
        const dependency = packageName(spec);
        if (!HOST_PROVIDED.has(dependency)) {
          if (!ranges[dependency]) throw new Error(`${file} : « ${dependency} » absent de package.json`);
          dependencies.add(`${dependency}@${ranges[dependency]}`);
        }
        return match;
      }
      const target = path.relative(SOURCE, path.resolve(SOURCE, folder, spec)).split(path.sep).join('/');
      const [targetFolder, targetName] = target.split('/');
      if (available.get(targetName)?.folder !== targetFolder) {
        throw new Error(`${file} : « ${spec} » sort des primitives distribuables`);
      }
      registryDependencies.add(targetName);
      return `${head}'@/registry/new-york-v4/${target}'`;
    });
    const type = folder === 'ui' ? 'registry:ui' : 'registry:hook';
    items.set(name, {
      name,
      type,
      dependencies: [...dependencies].sort(),
      registryDependencies: [...registryDependencies].sort().map((dependency) => `@egen-civitas/${dependency}`),
      files: [{ path: `registry/new-york-v4/${folder}/${file}`, type, content }],
    });
    for (const dependency of registryDependencies) await add(dependency);
  };

  for (const [name, { folder }] of available) if (folder === 'ui') await add(name);
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Thème de base EGEN, item OPTIONNEL (`shadcn add @egen-civitas/theme`) : aucun composant n'en dépend, pour ne jamais
 * écraser le thème d'une app sans qu'elle le demande.
 */
export async function buildThemeItem() {
  const { light, dark } = JSON.parse(await readFile(path.join(ROOT, 'src/theme/base-theme.json'), 'utf8'));
  return { name: 'theme', type: 'registry:theme', cssVars: { light, dark } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(ROOT, 'dist/r');
  await mkdir(out, { recursive: true });
  const items = [...(await buildRegistry()), await buildThemeItem()];
  const write = (file, data) => writeFile(path.join(out, file), `${JSON.stringify(data, null, 2)}\n`);
  for (const item of items) {
    await write(`${item.name}.json`, { $schema: 'https://ui.shadcn.com/schema/registry-item.json', ...item });
  }
  await write('registry.json', {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'egen',
    homepage: 'https://github.com/amourgit/Frontend-esm-core',
    items: items.map(({ files, ...item }) =>
      files ? { ...item, files: files.map(({ content, ...file }) => file) } : item,
    ),
  });
  console.log(`registry shadcn : ${items.length} item(s) → dist/r/`);
}
