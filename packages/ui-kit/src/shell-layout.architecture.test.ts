import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'styles.css'), 'utf-8');
const block = (selector: string) => css.split(`\n${selector} {`)[1]?.split('}')[0] ?? '';

describe('mise en page du shell : la TopBar suit son contenu', () => {
  const container = block('#egen-top-nav-app-container');

  it('hauteur au contenu, sans plancher ni valeur fixe', () => {
    expect(container).toContain('height: auto;');
    expect(container).toContain('min-height: 0;');
    expect(css).not.toMatch(/--egen-topnav-height:\s*[\d.]+(rem|px)/);
  });

  it('occupe toute la largeur disponible', () => {
    expect(container).toContain('width: 100%;');
    expect(container).toContain('justify-self: stretch;');
  });

  it('la zone des applications ne fixe aucune taille minimum', () => {
    const apps = block('#egen-apps-container');
    expect(apps).toContain('min-height: 0;');
    expect(apps).not.toMatch(/min-(height|width):\s*[1-9]/);
  });

  it('la hauteur de barre vaut 0 avant sa mesure par le shell', () => {
    // La feuille compte plusieurs blocs `:root` : on vérifie toutes les valeurs initiales déclarées.
    const initial = [...css.matchAll(/--egen-navbar-height:\s*([^;]+);/g)].map((match) => match[1]);
    expect(initial).toEqual(['0px']);
  });
});
