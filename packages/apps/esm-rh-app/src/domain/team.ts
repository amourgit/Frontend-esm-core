import { compareDateOnly, type DateOnly } from './dates';
import {
  isAssignmentInEffectAt,
  isEmploymentInEffectAt,
  occupancyAt,
  type Assignment,
  type Employment,
  type Person,
  type Position,
  type PositionOccupant,
} from './hr';

export interface TeamMember {
  employment: Employment;
  person: Person;
  position: Position;
  kind: PositionOccupant['assignment']['kind'];
  /** 'supervision' : le poste rapporte à un de mes postes ; 'manager' : managerEmploymentId. */
  via: 'supervision' | 'manager';
}

function isPositionSupervisorOf(
  candidate: Position,
  targetPositionId: string,
  positionsById: Map<string, Position>,
): boolean {
  const seen = new Set<string>();
  let current: string | null | undefined = candidate.reportsToPositionId ?? null;
  while (current && !seen.has(current)) {
    if (current === targetPositionId) return true;
    seen.add(current);
    current = positionsById.get(current)?.reportsToPositionId ?? null;
  }
  return false;
}

/**
 * Membres de l'équipe d'un emploi à une date :
 * - occupants des postes qui rapportent (directement ou non) à un poste que
 *   l'emploi occupe en primaire ;
 * - emplois déclarant `managerEmploymentId` vers cet emploi.
 */
export function teamMembersAt(
  managerEmploymentId: string,
  ctx: {
    assignments: Assignment[];
    positions: Position[];
    employments: Employment[];
    persons: Person[];
    at: DateOnly;
  },
): TeamMember[] {
  const { at } = ctx;
  const positionsById = new Map(ctx.positions.map((position) => [position.id, position]));
  const employmentById = new Map(ctx.employments.map((employment) => [employment.id, employment]));
  const personById = new Map(ctx.persons.map((person) => [person.id, person]));

  // Postes occupés en primaire par le manager.
  const myPositionIds = new Set(
    ctx.assignments
      .filter(
        (assignment) =>
          assignment.employmentId === managerEmploymentId &&
          assignment.kind === 'primary' &&
          isAssignmentInEffectAt(assignment, at),
      )
      .map((assignment) => assignment.positionId),
  );

  const members = new Map<string, TeamMember>();

  if (myPositionIds.size > 0) {
    for (const position of ctx.positions) {
      if (myPositionIds.has(position.id)) continue;
      const supervised = [...myPositionIds].some((id) =>
        isPositionSupervisorOf(position, id, positionsById),
      );
      if (!supervised) continue;
      const occupancy = occupancyAt(ctx.assignments, ctx.employments, ctx.persons, position.id, at);
      for (const occupant of [...occupancy.primaryOccupants, ...occupancy.interimOccupants, ...occupancy.occupants]) {
        if (occupant.employment.id === managerEmploymentId) continue;
        const key = `${occupant.employment.id}:${position.id}`;
        if (members.has(key)) continue;
        members.set(key, {
          employment: occupant.employment,
          person: occupant.person,
          position,
          kind: occupant.assignment.kind,
          via: 'supervision',
        });
      }
    }
  }

  for (const employment of ctx.employments) {
    if (employment.managerEmploymentId !== managerEmploymentId) continue;
    if (!isEmploymentInEffectAt(employment, at)) continue;
    if (employment.id === managerEmploymentId) continue;
    const person = personById.get(employment.personId);
    if (!person) continue;
    const existing = [...members.values()].find((member) => member.employment.id === employment.id);
    if (existing) continue;
    // Poste principal de l'employé, s'il existe.
    const primaryAssignment = ctx.assignments.find(
      (assignment) =>
        assignment.employmentId === employment.id &&
        assignment.kind === 'primary' &&
        isAssignmentInEffectAt(assignment, at),
    );
    const position = primaryAssignment ? positionsById.get(primaryAssignment.positionId) : undefined;
    if (!position) continue;
    members.set(`${employment.id}:${position.id}`, {
      employment,
      person,
      position,
      kind: primaryAssignment!.kind,
      via: 'manager',
    });
  }

  return [...members.values()].sort((a, b) => {
    const nameCompare = `${a.person.lastName} ${a.person.firstName}`.localeCompare(
      `${b.person.lastName} ${b.person.firstName}`,
    );
    if (nameCompare !== 0) return nameCompare;
    return compareDateOnly(a.position.code, b.position.code);
  });
}
