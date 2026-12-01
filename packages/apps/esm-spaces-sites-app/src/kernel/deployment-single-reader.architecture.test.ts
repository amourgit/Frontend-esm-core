import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Test d'architecture : `window.egenCtx*` n'est lu qu'à UN seul endroit (`kernel/deployment.ts`).
 * Si un autre fichier lit ces globals, l'interrupteur maître devient contournable : une app ou un composant pourrait
 * décider seul d'être « allumé » (docs/architecture-espace-site/05 §6).
 */
const SRC = resolve(__dirname, '..');
/** Seul le lecteur de production est autorisé ; les tests (et leurs utilitaires) posent les globals comme le fait le pont `.env`. */
const ALLOWED = new Set(['kernel/deployment.ts']);
const isTestFile = (file: string) => /\.test\.(ts|tsx)$/.test(file) || file.startsWith('test-utils/');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|json)$/.test(entry) ? [path] : [];
  });
}

describe('lecteur unique des réglages de déploiement', () => {
  it('seul kernel/deployment.ts, parmi les sources de production, mentionne window.egenCtx*', () => {
    const offenders = sourceFiles(SRC)
      .map((file) => relative(SRC, file).split('\\').join('/'))
      .filter((file) => !ALLOWED.has(file) && !isTestFile(file))
      .filter((file) => /egenCtx[A-Z]/.test(readFileSync(join(SRC, file), 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('le lecteur unique existe bel et bien (le test ne passe pas à vide)', () => {
    expect(readFileSync(join(SRC, 'kernel/deployment.ts'), 'utf8')).toMatch(/egenCtxMode/);
  });
});
