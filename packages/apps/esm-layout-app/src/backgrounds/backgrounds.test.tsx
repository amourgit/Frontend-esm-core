import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GlassTilesBackground from './glass-tiles-background.component';
import ParticleAgentBackground from './particle-agent-background.component';
import MeshGradientBackground from './mesh-gradient-background.component';

// Le moteur de régions passe aussi les props single-spa : elles ne doivent pas atteindre le DOM.
const singleSpa = { name: 'egen-fond', mountParcel: () => null } as object;

describe.each([
  ['dégradé', MeshGradientBackground],
  ['tuiles', GlassTilesBackground],
  ['assistant', ParticleAgentBackground],
])('fond %s prêt à poser dans page.fond', (_, Background) => {
  it('porte le marqueur qui recouvre les niveaux inférieurs et ignore le reste de l’état', () => {
    render(<Background {...singleSpa} presence={0.3} />);
    // eslint-disable-next-line testing-library/no-node-access
    const root = document.querySelector('[data-page-background]')!;
    expect(root).toHaveStyle({ position: 'fixed' });
    // eslint-disable-next-line testing-library/no-node-access
    expect(root.firstElementChild).not.toHaveAttribute('name');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
