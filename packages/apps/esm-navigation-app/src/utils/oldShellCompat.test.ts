import { describe, it, expect, vi } from 'vitest';

// Simule un shell livré avec un framework antérieur à 1.2 : cet export n'existe pas à l'exécution.
vi.mock('@egen-civitas/esm-framework', () => ({ getNavBehavior: undefined }));

import { selectNavTarget } from './navSelection';

describe('compatibilité avec un shell dont le framework est antérieur à 1.2', () => {
  it("un clic applique la logique globale (aucun comportement d'app disponible)", () => {
    const runDefault = vi.fn();
    selectNavTarget({ entry: 'a' }, 's/a', { workspaceId: 'default', runDefault });
    expect(runDefault).toHaveBeenCalledWith('s/a');
  });
});
