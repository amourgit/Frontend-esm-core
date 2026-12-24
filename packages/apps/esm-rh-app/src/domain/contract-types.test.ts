import { describe, expect, it } from 'vitest';
import { probationEnd, probationsDue } from './contract-types';

const type = { code: 'CDI', label: 'CDI', active: true, probationMonths: 1 };

describe('période d’essai', () => {
  it('finit la veille de l’anniversaire, sans déborder des mois courts', () => {
    expect(probationEnd(type, '2026-03-15')).toBe('2026-04-14');
    expect(probationEnd(type, '2026-01-31')).toBe('2026-02-28');
    expect(probationEnd({ ...type, probationMonths: undefined }, '2026-03-15')).toBeNull();
  });

  it('signale les essais proches, pas ceux confirmés', () => {
    const base = { id: 'e1', contractType: 'CDI', startDate: '2026-03-15', status: 'ACTIVE' } as never;
    const confirmed = { ...(base as object), id: 'e2', probationConfirmedOn: '2026-04-01' } as never;
    expect(probationsDue([base, confirmed], [type], '2026-04-01').map((d) => d.employment.id)).toEqual(['e1']);
    expect(probationsDue([base], [type], '2026-07-01')).toHaveLength(1);
    expect(probationsDue([base], [type], '2027-07-01')).toEqual([]);
  });
});
