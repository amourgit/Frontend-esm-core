#!/usr/bin/env node
/**
 * Migration progressive esm-styleguide → registry/new-york-v4.
 *
 * Usage : node scripts/migrate-styleguide.mjs <module> [<module>...]
 *
 * Déplace packages/styleguide/esm-styleguide/src/<module>/ vers
 * src/registry/new-york-v4/<categorie>/<module>/ et réécrit les imports :
 *  - '../ui/index.js' / '../../ui/index.js' → imports unitaires vers le registre
 *  - '…/ui/cn.js', '…/page-background.utils.js' → package 'cn'
 *  - '../<module>/…' → nouvel emplacement (module cible déjà migré)
 *  - fichiers infra (svg-utils, utils→tag-colors, config-schema, brand) → lib/
 *  - 'framer-motion' → 'motion/react'
 * Les *.stories.tsx restent dans la copie (pas de storybook dans ui-kit).
 */
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(HERE, '..');
const SRC = path.resolve(PKG, '../styleguide/esm-styleguide/src');
const REG = path.join(PKG, 'src/registry/new-york-v4');

const MODULE_MAP = {
  animations: 'lib', breakpoints: 'lib', 'ui-sound': 'lib',
  'content-section': 'layout', 'glass-card': 'layout', 'hero-mosaic': 'layout',
  'master-detail': 'layout', containers: 'layout', cards: 'layout', sheet: 'layout',
  'page-header': 'layout', 'page-background': 'layout', 'responsive-wrapper': 'layout',
  fields: 'forms', selections: 'forms', datepicker: 'forms', filters: 'forms', pagination: 'forms',
  notifications: 'feedback', snackbars: 'feedback', toasts: 'feedback',
  'error-state': 'feedback', 'empty-card': 'feedback', spinner: 'feedback',
  'classification-tags': 'data', 'data-table-batch-actions': 'data', sites: 'data',
  carousel: 'media', icons: 'media', pictograms: 'media',
  dialogs: 'overlays', modals: 'overlays',
  'staggered-menu': 'navigation', 'cascading-nav-dropdown': 'navigation',
  'custom-overflow-menu': 'navigation', 'top-bar': 'navigation',
  workspaces: 'workspaces', workspaces2: 'workspaces', workbench: 'workspaces',
};

// exports de ui/index.ts → fichier registre (sans extension)
const UI_MAP = {
  Button: 'ui/button', buttonVariants: 'ui/button', ButtonProps: 'ui/button',
  IconButton: 'buttons/icon-button', IconButtonProps: 'buttons/icon-button',
  TextLink: 'navigation/text-link', TextLinkProps: 'navigation/text-link',
  Badge: 'ui/badge', badgeVariants: 'ui/badge',
  Separator: 'ui/separator', Label: 'ui/label', Input: 'ui/input',
  TextInput: 'forms/text-input', TextInputProps: 'forms/text-input',
  PasswordInput: 'forms/password-input', PasswordInputProps: 'forms/password-input',
  SearchInput: 'forms/search-input', SearchInputProps: 'forms/search-input',
  Switch: 'ui/switch', Spinner: 'ui/spinner',
  InlineLoading: 'feedback/inline-loading', InlineLoadingProps: 'feedback/inline-loading',
  Layer: 'layout/layer',
  Tooltip: 'ui/tooltip', TooltipTrigger: 'ui/tooltip', TooltipContent: 'ui/tooltip', TooltipProvider: 'ui/tooltip',
  Tile: 'layout/tile', TileHeader: 'layout/tile', TileTitle: 'layout/tile', TileDescription: 'layout/tile',
  TileAction: 'layout/tile', TileContent: 'layout/tile', TileFooter: 'layout/tile',
  Alert: 'ui/alert', AlertTitle: 'ui/alert', AlertDescription: 'ui/alert',
  Dialog: 'ui/dialog', DialogTrigger: 'ui/dialog', DialogPortal: 'ui/dialog', DialogClose: 'ui/dialog',
  DialogOverlay: 'ui/dialog', DialogContent: 'ui/dialog', DialogHeader: 'ui/dialog', DialogFooter: 'ui/dialog',
  DialogTitle: 'ui/dialog', DialogDescription: 'ui/dialog',
  DropdownMenu: 'ui/dropdown-menu', DropdownMenuPortal: 'ui/dropdown-menu', DropdownMenuTrigger: 'ui/dropdown-menu',
  DropdownMenuContent: 'ui/dropdown-menu', DropdownMenuGroup: 'ui/dropdown-menu', DropdownMenuLabel: 'ui/dropdown-menu',
  DropdownMenuItem: 'ui/dropdown-menu', DropdownMenuCheckboxItem: 'ui/dropdown-menu',
  DropdownMenuRadioGroup: 'ui/dropdown-menu', DropdownMenuRadioItem: 'ui/dropdown-menu',
  DropdownMenuSeparator: 'ui/dropdown-menu', DropdownMenuShortcut: 'ui/dropdown-menu',
  DropdownMenuSub: 'ui/dropdown-menu', DropdownMenuSubTrigger: 'ui/dropdown-menu', DropdownMenuSubContent: 'ui/dropdown-menu',
  Tabs: 'ui/tabs', TabsList: 'ui/tabs', TabsTrigger: 'ui/tabs', TabsContent: 'ui/tabs',
  Table: 'ui/table', TableHeader: 'ui/table', TableBody: 'ui/table', TableFooter: 'ui/table',
  TableRow: 'ui/table', TableHead: 'ui/table', TableCell: 'ui/table', TableCaption: 'ui/table',
  Checkbox: 'ui/checkbox', Skeleton: 'ui/skeleton',
  Accordion: 'ui/accordion', AccordionItem: 'ui/accordion', AccordionTrigger: 'ui/accordion', AccordionContent: 'ui/accordion',
  RadioGroup: 'ui/radio-group', RadioGroupItem: 'ui/radio-group',
  ModalHeader: 'overlays/modal', ModalBody: 'overlays/modal', ModalFooter: 'overlays/modal', ModalHeaderProps: 'overlays/modal',
  NotificationBanner: 'feedback/notification-banner', NotificationBannerProps: 'feedback/notification-banner',
  NotificationKind: 'feedback/notification-banner',
  AppHeader: 'navigation/app-header', AppHeaderName: 'navigation/app-header',
  AppHeaderBar: 'navigation/app-header', AppHeaderAction: 'navigation/app-header',
  MenuList: 'navigation/menu-list', MenuItem: 'navigation/menu-list', MenuDivider: 'navigation/menu-list',
  MenuItemProps: 'navigation/menu-list',
  StructuredList: 'data/structured-list', StructuredListHead: 'data/structured-list',
  StructuredListBody: 'data/structured-list', StructuredListRow: 'data/structured-list', StructuredListCell: 'data/structured-list',
};

// fichiers infra déjà déplacés à la racine src/ → lib/
const INFRA = {
  'svg-utils': 'lib/svg-utils',
  utils: 'lib/tag-colors',
  'config-schema': 'lib/config-schema',
  brand: 'lib/brand',
};

const rel = (fromDir, toNoExt) => {
  let r = path.relative(fromDir, path.join(REG, toNoExt)).split(path.sep).join('/');
  if (!r.startsWith('.')) r = './' + r;
  return r;
};

// parse les statements import/export ... from 'x' et import 'x'
const IMPORT_RE = /(^|\n)([ \t]*)(import|export)\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"]|(^|\n)([ \t]*)import\s*['"]([^'"]+)['"]/g;

const parseImports = (text) => {
  const out = [];
  let m;
  IMPORT_RE.lastIndex = 0;
  while ((m = IMPORT_RE.exec(text))) {
    if (m[6] !== undefined) {
      out.push({ start: m.index, end: m.index + m[0].length, prefix: m[5] + m[6], kw: 'import', clause: '', spec: m[7], sideEffect: true });
    } else {
      out.push({ start: m.index, end: m.index + m[0].length, prefix: m[1] + m[2], kw: m[3], clause: m[4], spec: m[5], sideEffect: false });
    }
  }
  return out;
};

const splitClause = (clause) => {
  const namedMatch = clause.match(/\{([\s\S]*)\}/);
  const named = namedMatch
    ? namedMatch[1].split(',').map(s => s.trim()).filter(Boolean).map(s => {
        const isType = s.startsWith('type ');
        const body = isType ? s.slice(5).trim() : s;
        const [imported, local] = body.split(/\s+as\s+/).map(x => x.trim());
        return { imported, local: local || imported, isType };
      })
    : [];
  const def = clause.replace(/\{[\s\S]*\}/, '').replace(/,$/, '').trim();
  return { def, named };
};

const namedStr = (ns) => ns.map(n => `${n.isType ? 'type ' : ''}${n.imported}${n.local !== n.imported ? ' as ' + n.local : ''}`).join(', ');

const modules = process.argv.slice(2);
if (!modules.length) { console.error('usage: migrate-styleguide.mjs <module>...'); process.exit(1); }

const unresolved = [];
const depsNeeded = new Set();
let movedFiles = 0, skippedStories = 0;

for (const mod of modules) {
  const cat = MODULE_MAP[mod];
  if (!cat) { console.error(`module inconnu du mapping: ${mod}`); continue; }
  const srcDir = path.join(SRC, mod);
  const dstDir = path.join(REG, cat, mod);
  if (!existsSync(srcDir)) { console.error(`source absente: ${mod}`); continue; }

  const files = [];
  const walk = async (dir, relDir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      const r = path.join(relDir, e.name);
      if (e.isDirectory()) await walk(p, r);
      else files.push({ src: p, rel: r });
    }
  };
  await walk(srcDir, '');
  for (const f of files) {
    if (/\.stories\.tsx?$/.test(f.rel)) { skippedStories++; continue; }
    const dst = path.join(dstDir, f.rel);
    await mkdir(path.dirname(dst), { recursive: true });
    await rename(f.src, dst);
    movedFiles++;
  }
  await rm(srcDir, { recursive: true, force: true });

  const rewriteDir = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { await rewriteDir(p); continue; }
      if (!/\.(ts|tsx)$/.test(e.name)) continue;
      const content = await readFile(p, 'utf8');
      const fileDirRel = path.relative(REG, path.dirname(p));
      const absFileDir = path.dirname(p);
      const report = [];
      let text = content;

      for (const imp of [...parseImports(text)].reverse()) {
        const { spec, sideEffect, kw, clause, prefix } = imp;
        const isJs = spec.endsWith('.js');
        const bare = isJs ? spec.slice(0, -3) : spec;
        let replacement = null;

        // résolution d'un specifier relatif ancien → cible registre (ou null)
        const resolveRel = () => {
          const oldDir = path.join(SRC, mod, path.dirname(path.relative(dstDir, p)));
          const absNoExt = path.resolve(oldDir, bare);
          const relToSrc = path.relative(SRC, absNoExt).split(path.sep).join('/');
          const topMod = relToSrc.split('/')[0];
          const rest = relToSrc.split('/').slice(1).join('/');
          return { relToSrc, topMod, rest };
        };

        if (sideEffect) {
          if (spec === 'framer-motion') replacement = `import 'motion/react'`;
          else if (/^\.{1,2}\//.test(spec) && isJs) {
            const { topMod, rest } = resolveRel();
            if (topMod === mod) {
              const nr = path.relative(absFileDir, path.join(dstDir, rest)).split(path.sep).join('/');
              replacement = `import '${nr.startsWith('.') ? nr : './' + nr}'`;
            } else if (MODULE_MAP[topMod] && existsSync(path.join(REG, MODULE_MAP[topMod], topMod))) {
              const t = `${MODULE_MAP[topMod]}/${topMod}${rest ? '/' + rest : ''}`;
              replacement = `import '${rel(absFileDir, t)}'`;
            } else if (INFRA[topMod]) {
              replacement = `import '${rel(absFileDir, INFRA[topMod])}'`;
            } else report.push(`side-effect non résolu: ${spec}`);
          } else if (/^\.{1,2}\//.test(spec)) {
            report.push(`side-effect sans .js: ${spec}`);
          }
        } else {
          const { def, named } = splitClause(clause);
          const isTypeOnly = /^type[\s{]/.test(clause.trim());
          const typeKw = isTypeOnly ? 'type ' : '';
          const defStr = def && def !== 'type' ? def + (def.endsWith(',') ? ' ' : ', ') : '';

          if (spec === 'framer-motion') {
            replacement = `import ${defStr}{ ${namedStr(named)} } from 'motion/react'`;
          } else if (/(^|\/)ui\/cn$/.test(bare) || /(^|\/)page-background\.utils$/.test(bare)) {
            const others = named.filter(n => n.imported !== 'cn');
            if (others.length) report.push(`${others.map(n => n.imported).join(',')} depuis ${spec} — vérif`);
            replacement = `import { cn } from 'cn'`;
          } else if (/(^|\/)ui\/index$/.test(bare)) {
            const groups = new Map();
            for (const n of named) {
              const t = UI_MAP[n.imported];
              if (!t) { report.push(`symbole ui/index inconnu: ${n.imported}`); continue; }
              if (!groups.has(t)) groups.set(t, []);
              groups.get(t).push(n);
            }
            const stmts = [...groups.entries()].map(([t, ns]) => {
              const allType = ns.every(n => n.isType);
              const inner = ns.map(n => `${n.isType && !allType ? 'type ' : ''}${n.imported}${n.local !== n.imported ? ' as ' + n.local : ''}`).join(', ');
              return `import ${allType ? 'type ' : ''}{ ${inner} } from '${rel(absFileDir, t)}'`;
            });
            if (defStr) { report.push(`default+named depuis ui/index (${defStr})`); stmts.unshift(`import ${typeKw}${defStr}`); }
            replacement = stmts.join('\n' + prefix);
          } else if (/^\.{1,2}\//.test(spec)) {
            if (!isJs) {
              if (/\.(css|module\.css|json)$/.test(spec)) { /* import de style : inchangé */ }
              else report.push(`relative non-.js: ${spec}`);
            } else {
              const { relToSrc, topMod, rest } = resolveRel();
              const emitNamed = (targetNoExt) => `import ${typeKw}${defStr}{ ${namedStr(named)} } from '${rel(absFileDir, targetNoExt)}'`;
              if (topMod === mod) {
                const nr = path.relative(absFileDir, path.join(dstDir, rest)).split(path.sep).join('/');
                const localTarget = nr.startsWith('.') ? nr : './' + nr;
                replacement = `import ${typeKw}${defStr}{ ${namedStr(named)} } from '${localTarget}'`;
              } else if (MODULE_MAP[topMod]) {
                if (existsSync(path.join(REG, MODULE_MAP[topMod], topMod))) {
                  replacement = emitNamed(`${MODULE_MAP[topMod]}/${topMod}${rest ? '/' + rest : ''}`);
                } else {
                  report.push(`module non migré: ${spec} → ${MODULE_MAP[topMod]}/${topMod}/${rest}`);
                }
              } else if (INFRA[topMod] || relToSrc in INFRA) {
                const key = INFRA[topMod] ? topMod : relToSrc;
                if (INFRA[key]) replacement = emitNamed(INFRA[key]);
                else report.push(`infra non résolu: ${spec} (${relToSrc})`);
              } else {
                report.push(`relatif non résolu: ${spec} (${relToSrc})`);
              }
            }
          } else if (/^\.{1,2}\//.test(spec) === false && !isJs) {
            // paquet sans .js : rien à faire
          }
        }

        // collecte des deps externes
        if (!replacement && !sideEffect && !/^\.{1,2}\//.test(spec)) {
          const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
          if (!['react', 'react-dom', 'cn', 'classnames', 'vitest', 'motion', 'motion/react', 'node:path', 'node:fs', 'node:url'].includes(pkg)) depsNeeded.add(pkg);
        }
        if (!replacement && /esm-styleguide/.test(spec)) report.push(`self-import: ${spec}`);

        if (replacement !== null) text = text.slice(0, imp.start) + prefix + replacement + text.slice(imp.end);
      }
      if (text !== content) await writeFile(p, text);
      for (const r of report) unresolved.push(`[${cat}/${mod}/${path.relative(dstDir, p)}] ${r}`);
    }
  };
  await rewriteDir(dstDir);
  console.log(`✔ ${mod} → ${cat}/${mod}`);
}

console.log(`\n=== ${movedFiles} fichiers déplacés, ${skippedStories} stories laissées dans la copie ===`);
if (depsNeeded.size) console.log('Deps externes détectées :', [...depsNeeded].sort().join(', '));
if (unresolved.length) { console.log('\n=== À TRAITER MANUELLEMENT ==='); unresolved.forEach(u => console.log(' ', u)); }
else console.log('Aucun import non résolu. ✔');
