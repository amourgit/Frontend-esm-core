import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    mockReset: true,
    setupFiles: ['./setup-tests.ts'],
    // ui-kit publie des modules CSS : Vite doit les traiter (Node ne sait pas les charger).
    server: { deps: { inline: [/@egen-civitas\//] } },
  },
});
