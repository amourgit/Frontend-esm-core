import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Test d'architecture — AUCUNE structure d'organisation dans le dépôt (docs/architecture-espace-site/14, décision D32).
 *
 * Les Espaces et les Sites d'une organisation se créent par configuration (administration, couche persistée, gabarit
 * externe). Le dépôt ne porte que le socle et les deux entités par défaut du système :
 *  - `egen-config.json` du Core ne déclare ni Espace ni Site ;
 *  - aucune app ne déclare dans son `routes.json` un `id` d'Espace ou de Site propre à une organisation : seule la valeur
 *    joker `"*"` (« tous ») est admise.
 */
const ROOT = resolve(__dirname, '../../../../..');
const APPS = join(ROOT, 'packages/apps');
const MODULE = '@egen-civitas/esm-spaces-sites-app';

const walk = (value: unknown, visit: (key: string, value: unknown, path: string) => void, path = ''): void => {
  if (Array.isArray(value)) value.forEach((item, i) => walk(item, visit, `${path}[${i}]`));
  else if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      visit(key, child, `${path}.${key}`);
      walk(child, visit, `${path}.${key}`);
    }
  }
};

describe('aucune structure d’organisation dans le dépôt', () => {
  it('egen-config.json du Core ne déclare ni Espace ni Site', () => {
    const file = JSON.parse(readFileSync(join(ROOT, 'egen-config.json'), 'utf8')) as Record<
      string,
      Record<string, unknown>
    >;
    const module = file[MODULE] ?? {};
    const spaces = (module.spaces as unknown[] | undefined) ?? [];
    const sites = ((module.sites as { items?: unknown[] } | undefined)?.items ?? []) as unknown[];
    expect(spaces).toEqual([]);
    expect(sites).toEqual([]);
    expect(module.defaultSpaceId ?? '').toBe('');
    expect(module.defaultSiteId ?? '').toBe('');
  });

  it('les routes.json des apps ne ciblent aucun Espace ni Site par identifiant (seul "*" est admis)', () => {
    const offenders: string[] = [];
    for (const app of readdirSync(APPS).filter((name) => /^esm-.*-app$/.test(name))) {
      const routes = JSON.parse(readFileSync(join(APPS, app, 'src/routes.json'), 'utf8')) as unknown;
      walk(routes, (key, value, path) => {
        if (!['workspaces', 'spaces', 'sites'].includes(key) || !Array.isArray(value)) return;
        const specific = value.filter((id) => id !== '*');
        if (specific.length > 0) offenders.push(`${app}${path} = ${JSON.stringify(value)}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  it('le test lit bien les routes (il ne passe pas à vide)', () => {
    expect(readdirSync(APPS).filter((name) => /^esm-.*-app$/.test(name)).length).toBeGreaterThan(20);
  });
});
