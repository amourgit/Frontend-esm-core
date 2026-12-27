import { describe, expect, it } from 'vitest';
import { certificationsDue, renewalsDue, validUntil } from './training';

describe('validité des formations', () => {
  it('ne court que pour une formation suivie et limitée dans le temps', () => {
    const course = { id: 'c', title: 'Secourisme', validityMonths: 1 };
    const done = { id: 'e', courseId: 'c', personId: 'p', date: '2026-01-31', status: 'COMPLETED' } as const;
    expect(validUntil(course, done)).toBe('2026-02-28');
    expect(validUntil(course, { ...done, status: 'PLANNED' })).toBeNull();
    expect(validUntil({ id: 'c', title: 'x' }, done)).toBeNull();
  });

  it('signale ce qui expire, sauf si un renouvellement est prévu', () => {
    const course = { id: 'c', title: 'Secourisme', validityMonths: 12 };
    const done = { id: 'e', courseId: 'c', personId: 'p', date: '2026-01-10', status: 'COMPLETED' } as const;
    expect(renewalsDue([course], [done], '2026-12-01')).toHaveLength(1);
    expect(renewalsDue([course], [done], '2026-06-01')).toHaveLength(0);
    const next = { ...done, id: 'f', date: '2027-01-05', status: 'PLANNED' } as const;
    expect(renewalsDue([course], [done, next], '2026-12-01')).toHaveLength(0);
  });

  it('signale les certifications proches de leur terme, pas les permanentes', () => {
    const list = [
      { id: 'a', personId: 'p', name: 'A', expiresAt: '2027-01-10' },
      { id: 'b', personId: 'p', name: 'B', expiresAt: null },
      { id: 'c', personId: 'p', name: 'C', expiresAt: '2028-01-01' },
    ] as never;
    expect(certificationsDue(list, '2026-12-27').map((c) => c.id)).toEqual(['a']);
  });
});
