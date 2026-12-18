import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(process.cwd(), 'styles.css'), 'utf-8');
const block = (selector: string) => css.split(`\n${selector} {`)[1]?.split('}')[0] ?? '';

describe('mise en page du shell : l’arbre de régions est la page', () => {
  it('la région `page` couvre le viewport, sans grille historique sur le body', () => {
    const page = block("#egen-regions-root > [data-region-id='page']");
    expect(page).toContain('position: fixed');
    expect(page).toContain('inset: 0;');
    expect(css).not.toContain('grid-template-areas');
    expect(css).not.toMatch(/body\s*\{[^}]*display:\s*grid/);
  });

  it('la hauteur de barre vaut 0 avant sa mesure par le shell', () => {
    // La feuille compte plusieurs blocs `:root` : on vérifie toutes les valeurs initiales déclarées.
    const initial = [...css.matchAll(/--egen-navbar-height:\s*([^;]+);/g)].map((match) => match[1]);
    expect(initial).toEqual(['0px']);
  });

  it('les pages des apps passent par `page.principal` en `display: contents`', () => {
    const principal = block("[data-region-id='page.principal'] > [data-element-id]:not([aria-hidden='true'])");
    expect(principal).toContain('display: contents');
    expect(css).not.toContain('#egen-apps-container');
    expect(css).not.toContain('#egen-scroll-region');
  });
});
