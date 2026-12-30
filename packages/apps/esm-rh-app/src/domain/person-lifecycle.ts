import type { DateOnly } from './dates';
import { personCategory, type Employment, type Person } from './hr';

/** Numérotation des matricules : un seul endroit à changer. */
export function nextMatricule(persons: Person[]): string {
  const used = persons.map((p) => Number(/^RH-(\d+)$/.exec(p.matricule ?? '')?.[1] ?? 0));
  return `RH-${String(Math.max(0, ...used) + 1).padStart(4, '0')}`;
}

/** Au premier contrat, le candidat devient employé : matricule, date d'embauche, statut actif. */
export function markAsEmployee(persons: Person[], person: Person, startDate: DateOnly): void {
  person.matricule ??= nextMatricule(persons);
  person.hireDate ??= startDate;
  person.status = 'ACTIVE';
}

/** Quand le dernier contrat est terminé, l'ancien employé passe « parti ». */
export function syncDeparture(person: Person, employments: Employment[], today: DateOnly): void {
  // Un contrat qui finit aujourd'hui compte encore.
  if (personCategory(person.id, employments, today) === 'FORMER') person.status = 'LEFT';
}
