import { describe, expect, it } from 'vitest';
import { probationEnd } from './contract-types';

const type = { code: 'CDI', label: 'CDI', active: true, probationMonths: 1 };

describe('période d’essai', () => {
  it('finit la veille de l’anniversaire, sans déborder des mois courts', () => {
    expect(probationEnd(type, '2026-03-15')).toBe('2026-04-14');
    expect(probationEnd(type, '2026-01-31')).toBe('2026-02-28');
    expect(probationEnd({ ...type, probationMonths: undefined }, '2026-03-15')).toBeNull();
  });
});
