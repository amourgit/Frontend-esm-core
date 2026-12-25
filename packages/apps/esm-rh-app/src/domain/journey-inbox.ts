import type { DateOnly } from './dates';
import type { JourneyTask } from './recruitment';

/**
 * Tâches à faire qui me concernent : les miennes, et pour un gestionnaire celles
 * sans responsable. Seules les échéances à moins de `window` jours (ou dépassées,
 * ou sans date) remontent.
 */
export function tasksDue(
  tasks: JourneyTask[],
  me: string,
  unassigned: boolean,
  today: DateOnly,
  window = 14,
): JourneyTask[] {
  return tasks
    .filter(
      (task) =>
        task.status === 'TODO' &&
        (task.assigneeEmploymentId === me || (!task.assigneeEmploymentId && unassigned)) &&
        (!task.dueDate || Date.parse(task.dueDate) - Date.parse(today) <= window * 86_400_000),
    )
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
}
