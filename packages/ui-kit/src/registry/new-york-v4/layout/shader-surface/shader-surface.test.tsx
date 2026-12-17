import React from 'react';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GlassTiles, GLASS_TILES_PRESETS, type GlassTilesPreset } from '../glass-tiles';
import { MeshGradient, MESH_GRADIENT_PRESETS, type MeshGradientPreset } from '../mesh-gradient';
import { mergeOptions } from './merge-options';

afterEach(() => vi.unstubAllGlobals());

describe('mergeOptions', () => {
  it('donne la priorité aux dernières couches sans laisser `undefined` écraser', () => {
    expect(mergeOptions({ a: 1, b: 2 }, { a: 3 }, { a: undefined, b: 4 })).toEqual({ a: 3, b: 4 });
  });
});

describe('surfaces animées sans WebGL', () => {
  it('rend le contenu, garde le fond de repli et signale l’erreur', () => {
    // Sans IntersectionObserver, la surface est considérée visible et tente WebGL.
    vi.stubGlobal('IntersectionObserver', undefined);
    const onError = vi.fn();
    render(
      <GlassTiles onError={onError}>
        <h1>Titre</h1>
      </GlassTiles>,
    );
    expect(screen.getByRole('heading', { name: 'Titre' })).toBeInTheDocument();
    expect(onError).toHaveBeenCalledWith('WebGL indisponible');
  });

  it('ne transmet pas les réglages de variante au DOM', () => {
    render(<MeshGradient pattern="liquid" swirl={1} grain={0.1} id="fond" data-testid="fond" data-testid="fond" />);
    const root = screen.getByTestId('fond');
    expect(root).toHaveAttribute('id', 'fond');
    expect(root).not.toHaveAttribute('pattern');
    expect(root).not.toHaveAttribute('swirl');
  });

  it('accepte chaque preset et des variantes GLSL du consommateur', () => {
    for (const preset of Object.keys(GLASS_TILES_PRESETS) as GlassTilesPreset[]) {
      expect(() => render(<GlassTiles preset={preset} />).unmount()).not.toThrow();
    }
    for (const preset of Object.keys(MESH_GRADIENT_PRESETS) as MeshGradientPreset[]) {
      expect(() => render(<MeshGradient preset={preset} />).unmount()).not.toThrow();
    }
    expect(() =>
      render(<GlassTiles light={{ glsl: 'float sourceLight(vec2 p){ return p.x; }' }} />).unmount(),
    ).not.toThrow();
  });
});
