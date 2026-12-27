// Formations : catalogue propre à l'organisation, et suivi par personne.
import type { DateOnly } from './dates';
import type { Certification } from './performance';

export interface TrainingCourse {
  id: string;
  title: string;
  hours?: number;
  /** Durée de validité en mois d’une formation suivie ; sans expiration si absente. */
  validityMonths?: number;
}

export interface TrainingEnrollment {
  id: string;
  courseId: string;
  personId: string;
  date: DateOnly;
  status: 'PLANNED' | 'COMPLETED' | 'CANCELLED';
}

/** Date jusqu’à laquelle une formation suivie reste valable ; `null` sinon. */
export function validUntil(course: TrainingCourse, enrollment: TrainingEnrollment): DateOnly | null {
  if (enrollment.status !== 'COMPLETED' || !course.validityMonths) return null;
  const [year, month, day] = enrollment.date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + course.validityMonths, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + course.validityMonths, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10) as DateOnly;
}

/**
 * Formations à renouveler : la dernière suivie, par personne et formation, expire
 * dans `window` jours ou l’est déjà, et aucune nouvelle session n’est prévue.
 */
export function renewalsDue(
  courses: TrainingCourse[],
  enrollments: TrainingEnrollment[],
  today: DateOnly,
  window = 60,
): Array<{ enrollment: TrainingEnrollment; course: TrainingCourse; until: DateOnly }> {
  const latest = new Map<string, TrainingEnrollment>();
  const planned = new Set<string>();
  for (const item of enrollments) {
    const key = `${item.personId}|${item.courseId}`;
    if (item.status === 'PLANNED') planned.add(key);
    if (item.status === 'COMPLETED' && (latest.get(key)?.date ?? '') < item.date) latest.set(key, item);
  }
  return [...latest]
    .flatMap(([key, enrollment]) => {
      const course = courses.find((c) => c.id === enrollment.courseId);
      const until = course ? validUntil(course, enrollment) : null;
      if (!course || !until || planned.has(key)) return [];
      return Date.parse(until) - Date.parse(today) <= window * 86_400_000 ? [{ enrollment, course, until }] : [];
    })
    .sort((a, b) => a.until.localeCompare(b.until));
}

/** Certifications expirées ou expirant dans `window` jours. */
export function certificationsDue(certifications: Certification[], today: DateOnly, window = 60): Certification[] {
  return certifications
    .filter((c) => c.expiresAt && Date.parse(c.expiresAt) - Date.parse(today) <= window * 86_400_000)
    .sort((a, b) => (a.expiresAt ?? '').localeCompare(b.expiresAt ?? ''));
}
