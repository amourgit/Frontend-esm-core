#!/usr/bin/env node
// Phase 0 — Instantané de référence du registre des apps du Core (XIV.6, XIV.7).
// Lit chaque packages/apps/*/src/routes.json et produit un instantané déterministe
// (nom, ordre, slot, privilèges, meta). Sert de non-régression à chaque version du framework.
//   node tools/registry-snapshot.mjs --write   écrit docs/systeme-plugin-complet/baseline/registry-snapshot.json
//   node tools/registry-snapshot.mjs --check   compare avec la référence commitée (code 1 si écart)
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BASELINE = join(ROOT, 'docs', 'systeme-plugin-complet', 'baseline', 'registry-snapshot.json');

const keep = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

export function buildSnapshot(root = ROOT) {
  const appsDir = join(root, 'packages', 'apps');
  const apps = {};
  for (const dir of readdirSync(appsDir).sort()) {
    const routesPath = join(appsDir, dir, 'src', 'routes.json');
    const pkgPath = join(appsDir, dir, 'package.json');
    if (!existsSync(routesPath) || !existsSync(pkgPath)) continue;
    const routes = JSON.parse(readFileSync(routesPath, 'utf8'));
    const name = JSON.parse(readFileSync(pkgPath, 'utf8')).name;
    apps[name] = {
      dir,
      pages: (routes.pages ?? []).map((p) =>
        keep(p, ['component', 'route', 'online', 'offline', 'order', 'privileges', 'meta']),
      ),
      extensions: (routes.extensions ?? []).map((e) =>
        keep(e, [
          'name',
          'slot',
          'slots',
          'component',
          'order',
          'privileges',
          'online',
          'offline',
          'featureFlag',
          'displayExpression',
          'meta',
        ]),
      ),
      modals: (routes.modals ?? []).map((m) => keep(m, ['name', 'component'])),
    };
  }
  const list = Object.values(apps);
  const slots = new Set();
  for (const a of list)
    for (const e of a.extensions) [e.slot, ...(e.slots ?? [])].filter(Boolean).forEach((s) => slots.add(s));
  return {
    schema: 1,
    totals: {
      apps: list.length,
      pages: list.reduce((n, a) => n + a.pages.length, 0),
      extensions: list.reduce((n, a) => n + a.extensions.length, 0),
      modals: list.reduce((n, a) => n + a.modals.length, 0),
      slots: slots.size,
    },
    apps,
  };
}

const serialize = (s) => JSON.stringify(s, null, 2) + '\n';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  const snap = buildSnapshot();
  if (mode === '--write') {
    mkdirSync(dirname(BASELINE), { recursive: true });
    writeFileSync(BASELINE, serialize(snap));
    console.log('Instantané écrit :', JSON.stringify(snap.totals));
  } else if (mode === '--check') {
    const ref = existsSync(BASELINE) ? readFileSync(BASELINE, 'utf8') : null;
    if (ref === serialize(snap)) console.log('Instantané identique :', JSON.stringify(snap.totals));
    else {
      console.error('Écart avec l’instantané de référence. Totaux actuels :', JSON.stringify(snap.totals));
      process.exit(1);
    }
  } else {
    console.error('Usage : --write | --check');
    process.exit(2);
  }
}
