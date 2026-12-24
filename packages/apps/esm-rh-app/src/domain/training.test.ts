import { describe, expect, it } from 'vitest';
import { validUntil } from './training';

describe('validité des formations', () => {
  it('ne court que pour une formation suivie et limitée dans le temps', () => {
    const course = { id: 'c', title: 'Secourisme', validityMonths: 1 };
    const done = { id: 'e', courseId: 'c', personId: 'p', date: '2026-01-31', status: 'COMPLETED' } as const;
    expect(validUntil(course, done)).toBe('2026-02-28');
    expect(validUntil(course, { ...done, status: 'PLANNED' })).toBeNull();
    expect(validUntil({ id: 'c', title: 'x' }, done)).toBeNull();
  });
});
