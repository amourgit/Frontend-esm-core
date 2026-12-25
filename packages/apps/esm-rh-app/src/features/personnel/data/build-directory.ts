import { isAssignmentInEffectAt, isEmploymentInEffectAt, personDisplayName } from '../../../domain/hr';
import type { Assignment, Employment, Person, Position } from '../../../domain/hr';
import type { DateOnly } from '../../../domain/dates';
import type { LeaveRequest } from '../../../domain/leave';
import type { Skill } from '../../../domain/performance';
import type { DirectoryEmployee, DirectoryDimension } from './directory-data';

export interface DirectorySources {
  persons: Person[];
  employments: Employment[];
  assignments: Assignment[];
  positions: Position[];
  dimensions: Array<{ id: string; name: string }>;
  leaveRequests: LeaveRequest[];
  skills: Skill[];
}

export interface DirectoryLabels {
  available: string;
  away: string;
  offline: string;
}

const initialsAvatar = (name: string): string => {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#475569"/><text x="40" y="50" font-family="sans-serif" font-size="30" fill="#fff" text-anchor="middle">${initials.replace(/[<>&]/g, '')}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/** Projette le référentiel RH sur le format des cartes et fiches du personnel. */
export function buildDirectory(sources: DirectorySources, at: DateOnly, labels: DirectoryLabels) {
  const { persons, employments, assignments, positions, dimensions: sourceDimensions, leaveRequests, skills } = sources;

  const employees: DirectoryEmployee[] = persons.map((person) => {
    const current = employments.filter((e) => e.personId === person.id && isEmploymentInEffectAt(e, at));
    const ids = new Set(current.map((e) => e.id));
    const active = assignments.filter((a) => ids.has(a.employmentId) && isAssignmentInEffectAt(a, at));
    const main = active.find((a) => a.kind === 'primary') ?? active[0];
    const position = positions.find((p) => p.id === main?.positionId);
    const unit = sourceDimensions.find((d) => d.id === position?.dimensionId)?.name ?? '—';
    const onLeave = leaveRequests.some(
      (r) => ids.has(r.employmentId) && r.status === 'APPROVED' && r.fromDate <= at && r.toDate >= at,
    );
    const status = current.length === 0 ? 'offline' : onLeave ? 'away' : 'available';
    const superiorAssignment = assignments.find(
      (a) => a.positionId === position?.reportsToPositionId && isAssignmentInEffectAt(a, at),
    );
    const superiorEmployment = employments.find((e) => e.id === superiorAssignment?.employmentId);
    const superior = persons.find((p) => p.id === superiorEmployment?.personId);
    const fullName = personDisplayName(person);

    return {
      id: person.id,
      uuid: person.id,
      firstName: person.firstName,
      lastName: person.lastName,
      fullName,
      role: position?.title ?? current[0]?.positionTitle ?? '—',
      department: unit,
      dimension: unit,
      group: unit,
      extension: person.matricule ?? '—',
      phone: person.phone ?? '',
      email: person.email ?? '',
      avatar: person.photoUrl ?? initialsAvatar(fullName),
      status,
      statusLabel: labels[status],
      skills: skills.filter((s) => s.personId === person.id).map((s) => s.name),
      manager: superior ? personDisplayName(superior) : undefined,
    };
  });

  const counts = new Map<string, number>();
  employees.forEach((e) => e.dimension !== '—' && counts.set(e.dimension, (counts.get(e.dimension) ?? 0) + 1));
  const dimensions: DirectoryDimension[] = [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, employeeCount]) => ({ id: name, name, employeeCount }));

  return { employees, dimensions };
}
