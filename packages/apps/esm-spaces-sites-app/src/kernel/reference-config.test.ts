import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeLayer, withDefaults } from './model';
import { validateRuntimeConfig } from './validate';

/**
 * La structure du déploiement de RÉFÉRENCE du Core (`egen-config.json`, chargé par `yarn start`) est de la
 * CONFIGURATION, pas du code : elle peut porter des identifiants propres à ce déploiement. Ce test garantit seulement
 * qu'elle reste valide pour le noyau (aucun avertissement) — le jour où elle casserait, le portail perdrait ses Espaces.
 */
const MODULE = '@egen-civitas/esm-spaces-sites-app';
const file = JSON.parse(readFileSync(resolve(__dirname, '../../../../../egen-config.json'), 'utf8')) as Record<
  string,
  unknown
>;

describe('configuration de structure du déploiement de référence (egen-config.json)', () => {
  const { layer, issues: shapeIssues } = normalizeLayer(file[MODULE]);
  const { config, issues } = validateRuntimeConfig(withDefaults(layer));

  it('est lisible par le noyau, sans aucun problème de forme ni de validation', () => {
    expect(shapeIssues).toEqual([]);
    expect(issues).toEqual([]);
  });

  it('déclare des Espaces et un Espace par défaut existant et activé', () => {
    expect(config.spaces.length).toBeGreaterThan(0);
    const fallback = config.spaces.find((space) => space.id === config.defaultSpaceId);
    expect(fallback?.enabled).toBe(true);
  });

  it('donne un nom à chaque Espace', () => {
    for (const space of config.spaces) expect(space.name.trim()).not.toBe('');
  });
});
