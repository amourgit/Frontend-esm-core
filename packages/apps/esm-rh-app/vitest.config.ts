import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { defineConfig } from 'vitest/config';

// Dossier `dist` de @egen/ui-kit installé : les tests de rendu y importent les vrais
// composants (fond de page, sections) sans dépendre d'un chemin propre à une machine.
const uiKitDist = dirname(createRequire(import.meta.url).resolve('@egen/ui-kit'));

export default defineConfig({
  test: {
    environment: 'happy-dom',
    mockReset: true,
    globals: true,
    setupFiles: ['./src/test-utils/no-waapi.ts'],
    testTimeout: 20000,
    hookTimeout: 20000,
    alias: {
      '@egen-test/ui-kit-dist': uiKitDist,
      '@egen-civitas/esm-framework/src/internal': '@egen-civitas/esm-framework/mock',
      '@egen-civitas/esm-framework': '@egen-civitas/esm-framework/mock',
    },
  },
});
