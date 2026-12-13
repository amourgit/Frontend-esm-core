import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isVisible, PLATFORM_MODULES } from './platform';

const context = (assignments = {}) => ({ assignments }) as Parameters<typeof isVisible>[1];
const contribution = (moduleName: string) => ({ kind: 'extension' as const, name: 'x', moduleName });
const hidden = () => false;

describe('plateforme', () => {
  it('reste visible hors de la dimension par défaut', () => {
    expect(isVisible(contribution('@egen/esm-primary-navigation-app'), context(), hidden)).toBe(true);
  });

  it('laisse le contenu à la règle des dimensions', () => {
    expect(isVisible(contribution('@egen/esm-annuaire-app'), context(), hidden)).toBe(false);
    expect(isVisible(contribution('@tiers/app-externe'), context(), hidden)).toBe(false);
  });

  it('respecte un placement de l’administration', () => {
    const placed = context({ '@egen/esm-search-app': { dimensions: ['autre'] } });
    expect(isVisible(contribution('@egen/esm-search-app'), placed, hidden)).toBe(false);
  });

  it('ne liste que des apps existantes', () => {
    for (const name of PLATFORM_MODULES) {
      const file = join(process.cwd(), '..', name.replace('@egen/', ''), 'package.json');
      expect(existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).name, name).toBe(name);
    }
  });
});
