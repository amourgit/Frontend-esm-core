#!/usr/bin/env node
/**
 * Répare les ré-écritures : le codemod a transformé les `export … from` en `import … from`
 * et ajouté des `{  }` vides. Compare chaque fichier migré à l'original dans git
 * (Frontend-esm-framework @ ec863f4^) et restaure les `export` + nettoie les accolades vides.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(HERE, '..');
const REG = path.join(PKG, 'src/registry/new-york-v4');
const FRAMEWORK = '/home/president/Github/National/EGEN/FRONTEND ALLs/Frontend-esm-framework';
const REV = 'ec863f4^';
const PREFIX = 'packages/framework/esm-styleguide/src/';

const MODULES = [
  'animations', 'breakpoints', 'ui-sound', 'content-section', 'glass-card', 'hero-mosaic',
  'master-detail', 'containers', 'cards', 'sheet', 'page-header', 'page-background',
  'responsive-wrapper', 'fields', 'selections', 'datepicker', 'filters', 'pagination',
  'notifications', 'snackbars', 'toasts', 'error-state', 'empty-card', 'spinner',
  'classification-tags', 'data-table-batch-actions', 'sites', 'carousel', 'icons',
  'pictograms', 'dialogs', 'modals', 'staggered-menu', 'cascading-nav-dropdown',
  'custom-overflow-menu', 'top-bar', 'workspaces', 'workspaces2', 'workbench',
];
const CATS = ['lib', 'layout', 'forms', 'feedback', 'data', 'media', 'overlays', 'navigation', 'workspaces'];

const EXPORT_RE = /(^|\n)([ \t]*)export\s+(type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;
const IMPORT_RE = /(^|\n)([ \t]*)import\s+(type\s+)?([\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;

const namesOf = (clause) => {
  const m = clause.match(/\{([\s\S]*)\}/);
  if (!m) return [];
  return m[1].split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const body = s.startsWith('type ') ? s.slice(5).trim() : s;
    return body.split(/\s+as\s+/)[0].trim();
  });
};

const origText = (rel) => {
  try {
    return execFileSync('git', ['-C', FRAMEWORK, 'show', `${REV}:${PREFIX}${rel}`], { encoding: 'utf8', maxBuffer: 1 << 24 });
  } catch { return null; }
};

const walk = async (dir, cb) => {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p, cb);
    else if (/\.(ts|tsx)$/.test(e.name)) await cb(p);
  }
};

let fixed = 0;
for (const mod of MODULES) {
  const dir = CATS.map(c => path.join(REG, c, mod)).find(existsSync);
  if (!dir) continue;
  await walk(dir, async (file) => {
    const relInMod = path.relative(dir, file).split(path.sep).join('/');
    const orig = origText(`${mod}/${relInMod}`);
    if (orig === null) return;
    let text = await readFile(file, 'utf8');
    let changed = false;

    const origExports = [];
    let m;
    EXPORT_RE.lastIndex = 0;
    while ((m = EXPORT_RE.exec(orig))) origExports.push({ clause: m[4], typeOnly: !!m[3], spec: m[5].replace(/\.js$/, '') });

    if (origExports.length) {
      const imps = [];
      let im;
      IMPORT_RE.lastIndex = 0;
      while ((im = IMPORT_RE.exec(text))) imps.push({ start: im.index, end: im.index + im[0].length, prefix: im[1] + im[2], typeOnly: !!im[3], clause: im[4], spec: im[5] });
      for (const imp of [...imps].reverse()) {
        const inNames = namesOf(imp.clause).sort().join(',');
        if (!inNames) continue;
        let hit = origExports.find(e => namesOf(e.clause).sort().join(',') === inNames && e.spec === imp.spec);
        if (!hit) hit = origExports.find(e => namesOf(e.clause).sort().join(',') === inNames);
        if (hit) {
          const kw = hit.typeOnly || imp.typeOnly ? 'export type' : 'export';
          const innerClause = imp.clause.replace(/^type\s+/, '');
          const stmt = `${imp.prefix}${kw} ${innerClause} from '${imp.spec}'`;
          text = text.slice(0, imp.start) + stmt + text.slice(imp.end);
          changed = true;
          fixed++;
          console.log(`export restauré: ${mod}/${relInMod} ← ${imp.spec}`);
        }
      }
    }

    const before = text;
    text = text
      .replace(/, \{\s*\} from/g, ' from')
      .replace(/import \{\s*\} from '([^']+)';?/g, (s, sp) => `import '${sp}';`);
    if (text !== before) changed = true;

    if (changed) await writeFile(file, text);
  });
}
console.log(`\n${fixed} exports restaurés.`);
