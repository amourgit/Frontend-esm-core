import { isAssignmentInEffectAt, personDisplayName } from '../domain/hr';
import type { Assignment, Employment, Person, Position } from '../domain/hr';
import type { DateOnly } from '../domain/dates';

/**
 * « Qui » désigne une relation de travail à l'écran : la personne et ses
 * affectations en cours. Le poste seul ne prend jamais de congé ni d'objectif.
 */
export function employmentSubject(
  employment: Employment,
  persons: Person[],
  assignments: Assignment[],
  positions: Position[],
  at: DateOnly,
): string {
  const person = persons.find((item) => item.id === employment.personId);
  const titles = assignments
    .filter((item) => item.employmentId === employment.id && isAssignmentInEffectAt(item, at))
    .map((item) => positions.find((position) => position.id === item.positionId)?.title)
    .filter(Boolean);
  const name = person ? personDisplayName(person) : employment.personId;
  return `${name} — ${titles.join(' + ') || employment.positionTitle || employment.contractType}`;
}
