import type { DateOnly } from './dates';
import { personCategory, type Employment, type Person } from './hr';

/** Format choisi par l'organisation : `####` = compteur, `{AAAA}` = année d'embauche. */
export const DEFAULT_MATRICULE_FORMAT = 'RH-####';

export function isMatriculeFormat(format: string): boolean {
  return format.match(/#+/g)?.length === 1;
}

export function nextMatricule(persons: Person[], format: string, hireDate: DateOnly): string {
  const [before, after] = format.replace('{AAAA}', hireDate.slice(0, 4)).split(/#+/);
  const width = /#+/.exec(format)?.[0].length ?? 1;
  const used = persons.map((p) => {
    const value = p.matricule ?? '';
    if (!value.startsWith(before) || !value.endsWith(after)) return 0;
    const counter = value.slice(before.length, value.length - after.length);
    return /^\d+$/.test(counter) ? Number(counter) : 0;
  });
  return `${before}${String(Math.max(0, ...used) + 1).padStart(width, '0')}${after}`;
}

/** Au premier contrat, le candidat devient employé : matricule, date d'embauche, statut actif. */
export function markAsEmployee(
  persons: Person[],
  person: Person,
  startDate: DateOnly,
  format: string = DEFAULT_MATRICULE_FORMAT,
): void {
  person.matricule ??= nextMatricule(persons, format, startDate);
  person.hireDate ??= startDate;
  person.status = 'ACTIVE';
}

/** Quand le dernier contrat est terminé, l'ancien employé passe « parti ». */
export function syncDeparture(person: Person, employments: Employment[], today: DateOnly): void {
  // Un contrat qui finit aujourd'hui compte encore.
  if (personCategory(person.id, employments, today) === 'FORMER') person.status = 'LEFT';
}
