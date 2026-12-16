import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(join(process.cwd(), 'src', 'topbar', file), 'utf-8');

describe('TopBar : aucune taille imposée', () => {
  it('la feuille de la barre ne fixe aucune hauteur', () => {
    expect(read('topbar.module.css')).not.toMatch(/(^|[\s;{])(min-|max-)?height\s*:/);
  });

  it('un niveau temporaire suit la taille de son contenu', () => {
    expect(read('transient/TransientLevels.component.tsx')).not.toMatch(/\b(h|min-h)-(?!0\b)[\d.[]/);
  });
});
