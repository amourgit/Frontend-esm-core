import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Les tests du paquet se lancent depuis `packages/ui-kit`.
const css = readFileSync(join(process.cwd(), 'styles.css'), 'utf8');

/** Le corps déclaré (sans commentaires) de la première règle dont le sélecteur est exactement `selector`. */
function rule(selector: string): string {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const start = flat.search(new RegExp(`(^|\\})\\s*${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{`));
  expect(start, `règle absente : ${selector}`).toBeGreaterThanOrEqual(0);
  const open = flat.indexOf('{', start);
  return flat.slice(open + 1, flat.indexOf('}', open));
}

/**
 * `page.fond` doit rester sous TOUT l'arbre de la page, à toute profondeur. Ce contrat tient en quelques déclarations
 * CSS que rien d'autre ne vérifie : les voici gardées (le rendu réel a été contrôlé dans le shell).
 */
describe('empilement de la région page.fond', () => {
  it('est fixée plein cadre, hors flux, sans capter un seul clic', () => {
    const body = rule("[data-region-id='page.fond']");
    // `!important` : le moteur de régions pose `position: relative` en ligne.
    expect(body).toMatch(/position:\s*fixed\s*!important/);
    expect(body).toMatch(/inset:\s*0/);
    expect(body).toMatch(/pointer-events:\s*none/);
  });

  it('prend le z-index le plus bas possible : aucun descendant de page.haut, page.corps, page.bas ne passe dessous', () => {
    expect(rule("[data-region-id='page.fond']")).toMatch(/z-index:\s*-2147483647\b/);
  });

  it('reste contenue dans le contexte d’empilement de `page` (fixée, avec un z-index) : aucun ancêtre ne la recouvre', () => {
    const body = rule("#egen-regions-root > [data-region-id='page']");
    expect(body).toMatch(/position:\s*fixed/);
    expect(body).toMatch(/z-index:/);
  });

  it('un niveau masqué ne recouvre pas ceux du dessous', () => {
    expect(css).toContain(":has(~ [data-element-id]:not([aria-hidden='true']) [data-page-background])");
  });
});
