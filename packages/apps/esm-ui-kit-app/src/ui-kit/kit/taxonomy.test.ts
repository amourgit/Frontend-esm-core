import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KIT_FAMILIES, KIT_SECTIONS } from './taxonomy';

// =============================================================================
//  taxonomy — la vitrine reste alignée sur l'organisation du paquet @egen/ui-kit
//
//  Le paquet est la référence : `layers.json` (ordre des couches du registry) et
//  les dossiers de `registry/new-york-v4`. Ces tests échouent dès qu'une section
//  est ajoutée / retirée / réordonnée d'un côté sans l'autre.
// =============================================================================

// Les tests tournent depuis la racine de l'app (packages/apps/esm-ui-kit-app) ; le paquet est un workspace voisin.
const pkg = (path: string) => join(process.cwd(), '..', '..', 'ui-kit', path);
const app = (path: string) => join(process.cwd(), 'src', path);

const layers: string[][] = JSON.parse(readFileSync(pkg('layers.json'), 'utf8')).couches;
const registryDirs = readdirSync(pkg('src/registry/new-york-v4'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const catalogDirs = readdirSync(app('ui-kit/catalog'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const componentIds = KIT_SECTIONS.filter((s) => s.family === 'components').map((s) => s.id);

describe('taxonomie de la vitrine', () => {
  it('les sections « Composants » = les dossiers du registry (aucune en trop, aucune oubliée)', () => {
    expect([...componentIds].sort()).toEqual([...registryDirs].sort());
  });

  it('suit l’ordre des couches de layers.json (couche par couche)', () => {
    const rank = (id: string) => layers.findIndex((layer) => layer.includes(id));
    const ranks = componentIds.map(rank);
    expect(ranks.every((r) => r >= 0)).toBe(true);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('chaque dossier du catalogue est une section connue', () => {
    const known = new Set(KIT_SECTIONS.map((s) => s.id));
    expect(catalogDirs.filter((dir) => !known.has(dir))).toEqual([]);
  });

  it('identifiants uniques, familles déclarées, libellés et descriptions renseignés', () => {
    const ids = KIT_SECTIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const families = new Set(KIT_FAMILIES.map((f) => f.id));
    for (const section of KIT_SECTIONS) {
      expect(families.has(section.family)).toBe(true);
      expect(section.label.length).toBeGreaterThan(0);
      expect(section.description.length).toBeGreaterThan(0);
    }
  });

  it('les démos de la vitrine correspondent aux démos hors paquet (src/demos)', () => {
    const demoIds = KIT_SECTIONS.filter((s) => s.family === 'demos').map((s) => s.id);
    const demoDirs = readdirSync(app('demos'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);
    expect([...demoIds].sort()).toEqual([...demoDirs].sort());
  });
});
