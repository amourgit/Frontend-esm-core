/**
 * Types des matchers jest-dom (toHaveTextContent, toBeInTheDocument…) pour
 * `tsc` : ce fichier module est inclus dans la compilation et charge les
 * augmentations `declare module 'vitest'` de jest-dom — SANS exécuter l'entrée
 * runtime '@testing-library/jest-dom/vitest', qui casse les snapshots vitest 4
 * (« snapshot state not found »). Voir setup-tests.ts.
 *
 * Non importé par le code de production : jamais bundlé.
 */
import '@testing-library/jest-dom/vitest';
