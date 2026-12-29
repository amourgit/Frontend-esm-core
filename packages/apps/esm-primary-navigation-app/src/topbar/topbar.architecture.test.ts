import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { configSchema } from '../config-schema';

// La barre est neutre : ni session métier, ni zone figée, ni système de disposition propre. Elle est la région
// `page.haut` de l'arbre global ; cette app n'en rend plus rien.

const source = resolve(__dirname, '..');
const read = (file: string) => readFileSync(resolve(source, file), 'utf8');

describe('TopBar neutre', () => {
  it('ne rend rien et n’a plus de moteur de régions ni de conteneur à elle', () => {
    expect(read('root.component.tsx')).not.toMatch(/RegionsProvider|createRegionSystem|getSessionStore|<Navigate\b/);
    for (const gone of ['topbar/topbar.component.tsx', 'topbar/regions.ts', 'topbar/context.tsx']) {
      expect(existsSync(resolve(source, gone)), gone).toBe(false);
    }
    const routes = JSON.parse(read('routes.json')) as { pages: Array<Record<string, unknown>> };
    expect(routes.pages.map((p) => p.containerDomId)).toEqual([undefined]);
  });

  it('ne déclare qu’une extension : l’interrupteur d’édition des Paramètres', () => {
    const routes = JSON.parse(read('routes.json')) as { extensions: Array<{ slot: string }> };
    expect(routes.extensions.map((e) => e.slot)).toEqual(['global-settings-slot']);
  });

  it('aucune app ne contribue encore à l’ancien slot `topbar-slot` : tout passe par les régions', () => {
    const apps = resolve(source, '../..');
    const offenders = readdirSync(apps).flatMap((app) => {
      let routes: {
        extensions?: Array<{ name: string; slot?: string; slots?: string[]; meta?: Record<string, unknown> }>;
      };
      try {
        routes = JSON.parse(readFileSync(resolve(apps, app, 'src/routes.json'), 'utf8'));
      } catch {
        return [];
      }
      return (routes.extensions ?? [])
        .filter((e) => e.slot === 'topbar-slot' || e.slots?.includes('topbar-slot') || e.meta?.topbar)
        .map((e) => `${app} : ${e.name}`);
    });
    expect(offenders).toEqual([]);
  });

  it('la configuration propose `topbar.principal` et ses deux niveaux sans pré-placer d’élément', () => {
    const layout = configSchema.topbar.layout._default as {
      regions: Record<
        string,
        {
          parent?: string;
          layout?: { direction?: string; justify?: string };
          size?: { width?: string; height?: string };
        }
      >;
      elements: Record<string, unknown>;
    };
    expect(layout.regions['topbar.principal']?.layout?.direction).toBe('column');
    for (const level of ['topbar.main', 'topbar.secondary']) {
      expect(layout.regions[level]?.parent).toBe('topbar.principal');
      expect(layout.regions[level]?.layout?.direction).toBe('row');
      // Chaque niveau prend toute la largeur du conteneur, contenu aligné au début, hauteur libre.
      expect(layout.regions[level]?.layout?.justify).toBe('flex-start');
      expect(layout.regions[level]?.size?.width).toBe('100%');
      expect(layout.regions[level]?.size?.height).toBeUndefined();
    }
    // Le parent propose son conteneur, jamais ses enfants : les options injectées restent dans le tiroir.
    expect(Object.keys(layout.elements)).toEqual([]);
  });
});
