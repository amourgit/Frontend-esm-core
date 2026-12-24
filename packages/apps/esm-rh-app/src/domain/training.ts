// Formations : catalogue propre à l'organisation, et suivi par personne.
import type { DateOnly } from './dates';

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
