import { describe, expect, it } from 'vitest';
import { nameProblem as nodeNameProblem, validateCtxEnv } from '../../../../../tools/ctx-env.mjs';
import { clearContextMode, setContextMode } from '../test-utils/context-mode';
import { nameProblem, readDeployment } from './deployment';

/**
 * PARITÉ entre le contrôle de démarrage du SERVEUR (`tools/ctx-env.mjs`) et celui du NAVIGATEUR (`deployment.ts`) :
 * deux implémentations, une seule règle. Si elles divergeaient, un déploiement pourrait démarrer côté serveur et planter
 * dans le navigateur (ou l'inverse).
 */
const NAMES = [
  '',
  '  ',
  'Espace',
  "L'espace",
  'Zone « partagée »',
  'a<b',
  'a>b',
  'a\nb',
  'a\u0000b',
  'x'.repeat(80),
  'x'.repeat(81),
  '協作空間',
];
const MODES = ['off', 'spaces', 'full'] as const;

describe('parité serveur / navigateur des règles de noms par défaut', () => {
  it.each(NAMES.map((name) => [JSON.stringify(name).slice(0, 30), name]))(
    'le nom %s : même verdict',
    (_label, name) => {
      expect(nameProblem(name) === null).toBe(nodeNameProblem(name) === null);
    },
  );

  it.each(MODES.flatMap((mode) => NAMES.flatMap((space) => ['', 'Site'].map((site) => [mode, space, site] as const))))(
    'mode %s, nom d’Espace %j, nom de Site %j : même ensemble de variables en cause',
    (mode, space, site) => {
      const node = validateCtxEnv({
        EGEN_CTX_MODE: mode,
        EGEN_CTX_DEFAULT_SPACE_NAME: space,
        EGEN_CTX_DEFAULT_SITE_NAME: site,
      }).errors.map((e: { variable: string }) => e.variable);
      setContextMode(mode, { egenCtxDefaultSpaceName: space, egenCtxDefaultSiteName: site });
      const browser = readDeployment().problems.map((p) => p.variable);
      clearContextMode();
      expect(browser).toEqual(node);
    },
  );
});
