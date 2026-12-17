import { describe, expect, it } from 'vitest';
import { GLASS_TILES_DEFAULTS, GLASS_TILES_PALETTES, GLASS_TILES_PRESETS } from '../glass-tiles/glass-tiles.presets';
import { MESH_GRADIENT_DEFAULTS, MESH_GRADIENT_PRESETS } from '../mesh-gradient/mesh-gradient.presets';
import { resolvePresence } from './theme-tokens';

describe('les fonds suivent le thème', () => {
  it('aucun défaut, palette ou preset ne porte de couleur propre', () => {
    const all = JSON.stringify([
      GLASS_TILES_DEFAULTS,
      GLASS_TILES_PALETTES,
      GLASS_TILES_PRESETS,
      MESH_GRADIENT_DEFAULTS,
      MESH_GRADIENT_PRESETS,
    ]);
    expect(all).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|oklab)\(/i);
  });

  it('le fond dominant est --background', () => {
    expect(MESH_GRADIENT_DEFAULTS.base).toContain('var(--background');
    for (const palette of Object.values(GLASS_TILES_PALETTES)) {
      expect(palette.ground).toContain('var(--background');
    }
  });

  it('borne la présence et la distingue par mode', () => {
    expect(resolvePresence(undefined, 0.3, 0.4)).toEqual([0.3, 0.4]);
    expect(resolvePresence({ dark: 2 }, 0.3, 0.4)).toEqual([0.3, 1]);
    expect(resolvePresence(0.5, 0.3, 0.4)).toEqual([0.5, 0.5]);
  });
});
