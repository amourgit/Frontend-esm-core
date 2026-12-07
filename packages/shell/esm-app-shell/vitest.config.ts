import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@egen-civitas/esm-framework/src/internal': resolve(__dirname, 'src/test-stubs/framework-internal.ts'),
    },
  },
  test: {
    environment: 'happy-dom',
    environmentOptions: {
      happyDOM: {
        url: 'http://localhost/',
      },
    },
    mockReset: true,
    setupFiles: ['./setup-tests.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
