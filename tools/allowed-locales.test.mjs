import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const allowed = JSON.parse(readFileSync(join(root, 'tools', 'allowed-locales.json'), 'utf8'));

// `uz@Latn` n'est pas une balise BCP 47 : sa traduction ne peut pas être chargée, `uz` la couvre.
const EXCLUDED = new Set(['uz@Latn']);

test('le modal propose toutes les langues dont les traductions sont déclarées', () => {
  const dir = join(root, 'node_modules', '@egen-civitas', 'esm-translations', 'translations');
  const declared = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5))
    .filter((l) => !EXCLUDED.has(l))
    .sort();
  assert.deepEqual([...allowed].sort(), declared);
});

test('chaque langue est une balise valide, fr et en comprises', () => {
  for (const locale of allowed) assert.doesNotThrow(() => new Intl.Locale(locale.replace(/_/g, '-')), locale);
  assert.ok(allowed.includes('fr') && allowed.includes('en'));
});

/** Exécute le script d'amorçage dans un faux navigateur. */
function bootstrap(extra = {}) {
  const store = new Map();
  const calls = [];
  const window = {
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { href: 'http://egen.com/', origin: 'http://egen.com', pathname: '/' },
    fetch: async (url, init) => (calls.push([url, init?.method]), new Response('backend', { status: 502 })),
    atob: (s) => Buffer.from(s, 'base64').toString(),
    ...extra,
  };
  window.window = window;
  vm.runInNewContext(readFileSync(join(root, 'tools', 'oidc-bootstrap.js'), 'utf8'), {
    window,
    document: { cookie: '' },
    Response,
    Request,
    URL,
    URLSearchParams,
    JSON,
    Promise,
    console,
    setTimeout,
    clearTimeout,
    Date,
    decodeURIComponent,
    encodeURIComponent,
  });
  return { window, store, calls };
}

test('le script d’amorçage mémorise la langue choisie (POST /user/<uuid>) sans appeler le backend', async () => {
  const { window, store, calls } = bootstrap();
  const response = await window.fetch('/egen/ws/rest/v1/user/abc-1', {
    method: 'POST',
    body: JSON.stringify({ userProperties: { defaultLocale: 'en' } }),
  });
  assert.equal(response.status, 200);
  assert.equal(store.get('egen.oidc.locale'), 'en');
  assert.deepEqual(calls, []);
});

test('le script d’amorçage laisse passer une mise à jour sans langue', async () => {
  const { window, store, calls } = bootstrap();
  await window.fetch('/egen/ws/rest/v1/user/abc-1', {
    method: 'POST',
    body: JSON.stringify({ userProperties: { a: 1 } }),
  });
  assert.equal(store.has('egen.oidc.locale'), false);
  assert.equal(calls.length, 1);
});
