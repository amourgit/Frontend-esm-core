import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GlassTilesBackground from './glass-tiles-background.component';
import ImageBackground from './image-background.component';
import ParticleAgentBackground from './particle-agent-background.component';
import MeshGradientBackground from './mesh-gradient-background.component';
import NoelLogoBackground from './noel-logo-background.component';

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

describe('fond de Noël du système', () => {
  it('rend la neige plein cadre avec le logo de l’entreprise et son bouton « secouer »', () => {
    render(<NoelLogoBackground {...singleSpa} />);
    // eslint-disable-next-line testing-library/no-node-access
    const root = document.querySelector('[data-page-background]')!;
    expect(root).toHaveStyle({ position: 'fixed' });
    // Le canvas de la neige et le bouton invisible du logo.
    expect(screen.getByRole('img')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('ignore le reste de l’état single-spa et accepte un logo externe via props.src', () => {
    render(<NoelLogoBackground {...singleSpa} src="https://example.com/logo.png" interactive={false} />);
    // eslint-disable-next-line testing-library/no-node-access
    const root = document.querySelector('[data-page-background]')!;
    // eslint-disable-next-line testing-library/no-node-access
    expect(root.firstElementChild).not.toHaveAttribute('name');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('fond image prêt à poser dans page.fond', () => {
  it('rend l’illustration bundlée en plein cadre, avec son voile et son flou léger', () => {
    render(<ImageBackground {...singleSpa} blur={2} />);
    // eslint-disable-next-line testing-library/no-node-access
    const root = document.querySelector('[data-page-background]')!;
    // DefaultPageBackground est en Tailwind (`fixed inset-0`), pas en style inline.
    expect(root).toHaveClass('fixed', 'inset-0');
    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('src', expect.stringContaining('jeune-afrique-cartoon'));
    // La couche de flou par-dessus est un calque sans contenu, en `absolute inset-0`.
    // eslint-disable-next-line testing-library/no-node-access
    const blurLayer = root.querySelector('div[style*="backdrop-filter"]');
    expect(blurLayer).not.toBeNull();
  });

  it('accepte une image externe via props et désactive le flou avec blur=0', () => {
    render(<ImageBackground imageSrc="https://example.com/fond.png" blur={0} />);
    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://example.com/fond.png');
    // eslint-disable-next-line testing-library/no-node-access
    expect(document.querySelector('[data-page-background] div[style*="backdrop-filter"]')).toBeNull();
  });
});
