import { describe, expect, it } from 'vitest';
import { tasksDue } from './journey-inbox';

const task = (id: string, assigneeEmploymentId: string | undefined, dueDate: string) =>
  ({ id, assigneeEmploymentId, dueDate, status: 'TODO' }) as never;

describe('tâches de parcours à traiter', () => {
  it('montre les miennes, et les orphelines au gestionnaire seulement', () => {
    const tasks = [task('mine', 'me', '2026-12-30'), task('open', undefined, '2026-01-01'), task('other', 'bob', '2026-12-30'), task('far', 'me', '2027-06-01')];
    expect(tasksDue(tasks, 'me', false, '2026-12-25').map((t) => t.id)).toEqual(['mine']);
    expect(tasksDue(tasks, 'me', true, '2026-12-25').map((t) => t.id)).toEqual(['open', 'mine']);
  });
});
