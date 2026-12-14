import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// La barre est neutre : ni session métier, ni zone figée, ni système de disposition propre.

const source = resolve(__dirname, '..');
const read = (file: string) => readFileSync(resolve(source, file), 'utf8');

describe('TopBar neutre', () => {
  it('ne porte aucune logique de redirection ni d’authentification', () => {
    expect(read('topbar/topbar.component.tsx')).not.toMatch(/getSessionStore|<Navigate\b|refetchCurrentUser/);
  });

  it('ne déclare qu’une extension : l’interrupteur d’édition des Paramètres', () => {
    const routes = JSON.parse(read('routes.json')) as { extensions: Array<{ slot: string }> };
    expect(routes.extensions.map((e) => e.slot)).toEqual(['global-settings-slot']);
  });

  it('aucune app n’impose d’emplacement dans la barre', () => {
    const apps = resolve(source, '../..');
    const offenders = readdirSync(apps).flatMap((app) => {
      let routes: { extensions?: Array<{ name: string; meta?: Record<string, unknown> }> };
      try {
        routes = JSON.parse(readFileSync(resolve(apps, app, 'src/routes.json'), 'utf8'));
      } catch {
        return [];
      }
      return (routes.extensions ?? []).filter((e) => e.meta?.topbar).map((e) => `${app} : ${e.name}`);
    });
    expect(offenders).toEqual([]);
  });
});
