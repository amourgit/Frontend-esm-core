import { defineConfig } from 'vitest/config';
// L'index du catalog vitrine est généré — régénéré avant chaque run de tests.
import { generateCatalogIndex } from './scripts/generate-catalog.mjs';

generateCatalogIndex();

export default defineConfig({
  test: {
    environment: 'happy-dom',
    setupFiles: ['./src/test-utils/no-waapi.ts'],
    mockReset: true,
    globals: true,
    alias: {
      '@egen-civitas/esm-framework/src/internal': '@egen-civitas/esm-framework/mock',
      '@egen-civitas/esm-framework': '@egen-civitas/esm-framework/mock',
    },
  },
});
