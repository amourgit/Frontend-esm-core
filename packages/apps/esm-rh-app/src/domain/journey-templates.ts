// Modèles de parcours : chaque organisation compose ses propres listes de tâches.
import type { DateOnly } from './dates';
import type { JourneyKind, JourneyTask } from './recruitment';

export interface JourneyTemplate {
  id: string;
  name: string;
  kind: JourneyKind;
  /** Appliqué sans intervention à l’arrivée ou au départ. */
  automatic: boolean;
  /** `offsetDays` : jours avant (négatif) ou après la date de référence. */
  /** `responsible` : `person`, `manager` ou une relation désignée ; vide = gestionnaires. */
  tasks: Array<{ title: string; offsetDays: number; responsible?: string }>;
}

export function shiftDate(date: DateOnly, days: number): DateOnly {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10) as DateOnly;
}

/** Tâches à créer, sans doubler celles déjà présentes. */
export function tasksFromTemplate(
  template: JourneyTemplate,
  employmentId: string,
  at: DateOnly,
  existing: JourneyTask[],
  managerOf: (employmentId: string) => string | null = () => null,
): Array<Omit<JourneyTask, 'id'>> {
  return template.tasks
    .map((task) => ({
      employmentId,
      kind: template.kind,
      title: task.title,
      dueDate: shiftDate(at, task.offsetDays),
      status: 'TODO' as const,
      assigneeEmploymentId:
        (task.responsible === 'person'
          ? employmentId
          : task.responsible === 'manager'
            ? managerOf(employmentId)
            : task.responsible) || undefined,
    }))
    .filter(
      (task) =>
        !existing.some(
          (e) => e.employmentId === employmentId && e.title === task.title && e.dueDate === task.dueDate,
        ),
    );
}
