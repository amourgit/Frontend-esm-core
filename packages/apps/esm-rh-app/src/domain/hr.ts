import { compareDateOnly, isDateOnlyWithin, rangesOverlap, type DateOnly } from './dates';
import { validation } from './errors';

export type RhRole = 'employee' | 'manager' | 'hr-manager' | 'hr-responsible' | 'recruiter' | 'trainer' | 'auditor';

export type PersonStatus = 'ACTIVE' | 'INACTIVE' | 'LEFT';
export type EmploymentStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED' | 'SCHEDULED';
/** Motif de départ — alimente le parcours de sortie et le dossier disciplinant le cas échéant. */
/** Codes des listes paramétrables (`references.ts`). */
export type DepartureReason = string;
/** Code d’un type de contrat du référentiel (`contract-types.ts`). */
export type ContractType = string;
export type AssignmentKind = 'primary' | 'secondary' | 'interim';
export type AssignmentStatus = 'PLANNED' | 'ACTIVE' | 'ENDED' | 'CANCELLED';
export type MandateType = 'member' | 'president' | 'secretary' | 'responsible' | 'representative';
export type MandateStatus = 'PLANNED' | 'ACTIVE' | 'ENDED' | 'CANCELLED';

export type PersonGender = 'F' | 'M' | 'OTHER';

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  matricule?: string;
  email?: string;
  phone?: string;
  gender?: PersonGender;
  photoUrl?: string;
  status: PersonStatus;
  birthDate?: DateOnly;
  hireDate?: DateOnly;
  metadata?: Record<string, unknown>;
}

export interface Employment {
  id: string;
  personId: string;
  legalEmployerDimensionId: string;
  contractType: ContractType;
  startDate: DateOnly;
  endDate: DateOnly | null;
  status: EmploymentStatus;
  weeklyHours?: number;
  positionTitle?: string;
  managerEmploymentId?: string;
  /** Renseignés à la fin de contrat (motif + fin de préavis). */
  departureReason?: DepartureReason;
  /** Fin d’essai prolongée ; sinon elle découle du type de contrat. */
  probationEndDate?: DateOnly;
  probationConfirmedOn?: DateOnly;
  noticeEndDate?: DateOnly | null;
  metadata?: Record<string, unknown>;
}

export interface Job {
  id: string;
  code: string;
  name: string;
  description?: string;
  family?: string;
  level?: string;
  active: boolean;
}

// -- Référentiel professionnel (docs/rh/ajustement.md §2-3) ---------------------
// Métier (Job) ↔ Emploi/fonction (JobFunction) : N:N via JobEmployment.
// Emploi ↔ Poste : N:N via PositionEmployment (caractère principal, validité).
// L'affectation peut préciser l'emploi réellement exercé (Assignment.functionId).

/** Emploi / fonction professionnelle : ensemble cohérent d'activités et de responsabilités. */
export interface JobFunction {
  id: string;
  code: string;
  name: string;
  description?: string;
  active: boolean;
}

/** Lien Métier ↔ Emploi (job_employment). */
export interface JobEmployment {
  id: string;
  jobId: string;
  functionId: string;
  validFrom: DateOnly;
  validTo: DateOnly | null;
}

/** Lien Poste ↔ Emploi (position_employment) : `primary` distingue l'emploi principal. */
export interface PositionEmployment {
  id: string;
  positionId: string;
  functionId: string;
  primary: boolean;
  validFrom: DateOnly;
  validTo: DateOnly | null;
}

export function assertJobFunction(input: { code: string; name: string }): void {
  if (!input.code.trim()) throw validation('code requis');
  if (!input.name.trim()) throw validation('name requis');
}

/** Un poste ne peut avoir qu'un seul emploi principal actif à une date donnée. */
export function assertSinglePrimaryFunction(links: PositionEmployment[], candidate: PositionEmployment): void {
  if (!candidate.primary) return;
  const conflict = links.some(
    (link) =>
      link.id !== candidate.id &&
      link.positionId === candidate.positionId &&
      link.primary &&
      link.validTo === null &&
      candidate.validTo === null,
  );
  if (conflict) throw validation('Le poste a déjà un emploi principal actif');
}

export interface Position {
  id: string;
  code: string;
  title: string;
  jobId: string;
  dimensionId: string;
  reportsToPositionId?: string | null;
  validFrom: DateOnly;
  validTo: DateOnly | null;
  status?: 'ACTIVE' | 'CLOSED';
  metadata?: Record<string, unknown>;
}

export interface Assignment {
  id: string;
  employmentId: string;
  positionId: string;
  /** Emploi réellement exercé, quand le poste est associé à plusieurs emplois. */
  functionId?: string;
  kind: AssignmentKind;
  startDate: DateOnly;
  endDate: DateOnly | null;
  fte: number;
  /** Dimension d’exercice effectif, si elle diffère de celle du poste. */
  dimensionId?: string;
  /** Référence de la décision autorisant cette dérogation. */
  derogation?: string;
  status: AssignmentStatus;
  reason?: string;
  /** Périodes où le poste reste réservé pendant que l'agent exerce ailleurs (hors quotité). */
  suspensions?: Array<{ from: DateOnly; to: DateOnly | null; caseId: string }>;
  /** Responsabilité ajoutée au poste principal (intérim, suppléance) : hors quotité. */
  cumulative?: boolean;
  metadata?: Record<string, unknown>;
}

export interface Mandate {
  id: string;
  employmentId: string;
  dimensionId: string;
  type: MandateType;
  title?: string;
  startDate: DateOnly;
  endDate: DateOnly | null;
  status: MandateStatus;
  metadata?: Record<string, unknown>;
}

export interface PositionOccupant {
  assignment: Assignment;
  employment: Employment;
  person: Person;
}

export interface PositionOccupancy {
  positionId: string;
  vacant: boolean;
  occupants: PositionOccupant[];
  primaryOccupants: PositionOccupant[];
  interimOccupants: PositionOccupant[];
  totalFte: number;
}

export interface AssignmentConflict {
  code: 'DUPLICATE_PRIMARY' | 'FTE_EXCEEDED' | 'POSITION_DATE_OVERLAP' | 'SELF_REPORT' | 'SUPERVISION_CYCLE';
  message: string;
  assignmentIds?: string[];
  employmentId?: string;
  positionId?: string;
}

export function personDisplayName(person: Pick<Person, 'firstName' | 'lastName' | 'fullName'>): string {
  return person.fullName ?? `${person.firstName} ${person.lastName}`.trim();
}

export function isEmploymentInEffectAt(employment: Employment, at: DateOnly): boolean {
  if (employment.status === 'SCHEDULED') return false;
  if (employment.status === 'TERMINATED' && employment.endDate === null) return false;
  return isDateOnlyWithin(employment.startDate, employment.endDate, at);
}

export function isAssignmentInEffectAt(assignment: Assignment, at: DateOnly): boolean {
  if (assignment.status === 'CANCELLED') return false;
  if (assignment.status === 'ENDED' && assignment.endDate === null) return false;
  return isDateOnlyWithin(assignment.startDate, assignment.endDate, at);
}

export function isMandateInEffectAt(mandate: Mandate, at: DateOnly): boolean {
  if (mandate.status === 'CANCELLED') return false;
  if (mandate.status === 'ENDED' && mandate.endDate === null) return false;
  return isDateOnlyWithin(mandate.startDate, mandate.endDate, at);
}

export function activeAssignmentsAt(assignments: Assignment[], at: DateOnly): Assignment[] {
  return assignments.filter((assignment) => isAssignmentInEffectAt(assignment, at));
}

export function activeAssignmentsForEmployment(
  assignments: Assignment[],
  employmentId: string,
  at: DateOnly,
): Assignment[] {
  return activeAssignmentsAt(assignments, at).filter((a) => a.employmentId === employmentId);
}

export function primaryAssignmentsAt(assignments: Assignment[], at: DateOnly): Assignment[] {
  return activeAssignmentsAt(assignments, at).filter((a) => a.kind === 'primary');
}

export function assignmentKindAt(assignment: Assignment, at: DateOnly): AssignmentKind | null {
  if (!isAssignmentInEffectAt(assignment, at)) return null;
  return assignment.kind;
}

/** L'affectation pèse-t-elle dans la quotité sur toute la période ? */
export function countsForFte(assignment: Assignment, from: DateOnly, to: DateOnly | null = from): boolean {
  if (assignment.cumulative) return false;
  return !assignment.suspensions?.some((s) => s.from <= from && (s.to === null || (to !== null && to <= s.to)));
}

export function totalFteAt(assignments: Assignment[], employmentId: string, at: DateOnly): number {
  return activeAssignmentsForEmployment(assignments, employmentId, at)
    .filter((assignment) => countsForFte(assignment, at))
    .reduce((sum, assignment) => sum + assignment.fte, 0);
}

/**
 * Vrai si la personne a au moins une affectation en cours rattachée à un
 * emploi en cours — sinon elle est « hors service » (partie, en attente
 * d'affectation, contrat terminé) et ne doit plus être comptée comme
 * personnel actif.
 */
export function hasActiveAssignmentAt(employments: Employment[], assignments: Assignment[], at: DateOnly): boolean {
  const activeEmploymentIds = new Set(
    employments.filter((employment) => isEmploymentInEffectAt(employment, at)).map((employment) => employment.id),
  );
  return assignments.some(
    (assignment) => activeEmploymentIds.has(assignment.employmentId) && isAssignmentInEffectAt(assignment, at),
  );
}

export function exceedsFullTime(totalFte: number): boolean {
  return totalFte > 1 + 1e-9;
}

export function occupancyAt(
  assignments: Assignment[],
  employments: Employment[],
  persons: Person[],
  positionId: string,
  at: DateOnly,
): PositionOccupancy {
  const employmentById = new Map(employments.map((employment) => [employment.id, employment]));
  const personById = new Map(persons.map((person) => [person.id, person]));
  const occupants = activeAssignmentsAt(assignments, at)
    .filter((assignment) => assignment.positionId === positionId)
    .map((assignment) => {
      const employment = employmentById.get(assignment.employmentId);
      const person = employment ? personById.get(employment.personId) : undefined;
      if (!employment || !person) return null;
      return { assignment, employment, person } satisfies PositionOccupant;
    })
    .filter((occupant): occupant is PositionOccupant => occupant !== null)
    .sort((a, b) => compareDateOnly(a.assignment.startDate, b.assignment.startDate));

  const primaryOccupants = occupants.filter(({ assignment }) => assignment.kind === 'primary');
  const interimOccupants = occupants.filter(({ assignment }) => assignment.kind === 'interim');
  return {
    positionId,
    vacant: occupants.length === 0,
    occupants,
    primaryOccupants,
    interimOccupants,
    totalFte: occupants.reduce((sum, { assignment }) => sum + assignment.fte, 0),
  };
}

export function detectAssignmentConflicts(assignments: Assignment[], at: DateOnly): AssignmentConflict[] {
  const conflicts: AssignmentConflict[] = [];
  const active = activeAssignmentsAt(assignments, at);

  const byEmployment = new Map<string, Assignment[]>();
  for (const assignment of active) {
    const list = byEmployment.get(assignment.employmentId) ?? [];
    list.push(assignment);
    byEmployment.set(assignment.employmentId, list);
  }

  for (const [employmentId, list] of byEmployment) {
    const primary = list.filter((a) => a.kind === 'primary');
    if (primary.length > 1) {
      conflicts.push({
        code: 'DUPLICATE_PRIMARY',
        message: 'Plusieurs affectations primaires actives pour un même emploi',
        assignmentIds: primary.map((a) => a.id),
        employmentId,
      });
    }
    const fte = list.filter((a) => countsForFte(a, at)).reduce((sum, a) => sum + a.fte, 0);
    if (exceedsFullTime(fte)) {
      conflicts.push({
        code: 'FTE_EXCEEDED',
        message: 'La quotité totale dépasse 1 ETP',
        assignmentIds: list.map((a) => a.id),
        employmentId,
      });
    }
  }

  const byPosition = new Map<string, Assignment[]>();
  for (const assignment of active) {
    const list = byPosition.get(assignment.positionId) ?? [];
    list.push(assignment);
    byPosition.set(assignment.positionId, list);
  }
  for (const [positionId, list] of byPosition) {
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        // L'intérim s'exerce par définition sur un poste qui peut avoir un titulaire.
        if (list[i].kind === 'interim' || list[j].kind === 'interim') continue;
        if (rangesOverlap(list[i].startDate, list[i].endDate, list[j].startDate, list[j].endDate)) {
          conflicts.push({
            code: 'POSITION_DATE_OVERLAP',
            message: 'Deux affectations se chevauchent sur le même poste',
            assignmentIds: [list[i].id, list[j].id],
            positionId,
          });
        }
      }
    }
  }

  return conflicts;
}

export function hasSinglePrimaryAssignment(assignments: Assignment[], employmentId: string, at: DateOnly): boolean {
  return primaryAssignmentsAt(assignments, at).filter((a) => a.employmentId === employmentId).length === 1;
}

// -----------------------------------------------------------------------------
// Frise chronologique (dossier 360°)
// -----------------------------------------------------------------------------

export type TimelineEntryKind =
  'employment-start' | 'employment-end' | 'assignment-start' | 'assignment-end' | 'mandate-start' | 'mandate-end';

export interface TimelineEntry {
  id: string;
  date: DateOnly;
  kind: TimelineEntryKind;
  employmentId: string;
  /** Identifiant métier de l'objet concerné (poste, dimension…). */
  refId: string;
  /** Libellé court affichable (code/intitulé), jamais de donnée sensible. */
  label: string;
}

/**
 * Construit la frise chronologique d'une personne à partir de ses emplois,
 * affectations et mandats. Les dates de fin nulles sont ignorées (pas d'événement
 * de fin à date inconnue). Tri croissant par date, puis par ordre d'apparition.
 */
export function buildPersonTimeline(
  employments: Employment[],
  assignments: Assignment[],
  mandates: Mandate[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  for (const employment of employments) {
    entries.push({
      id: `tl-${employment.id}-start`,
      date: employment.startDate,
      kind: 'employment-start',
      employmentId: employment.id,
      refId: employment.id,
      label: employment.positionTitle ?? employment.contractType,
    });
    if (employment.endDate) {
      entries.push({
        id: `tl-${employment.id}-end`,
        date: employment.endDate,
        kind: 'employment-end',
        employmentId: employment.id,
        refId: employment.id,
        label: employment.positionTitle ?? employment.contractType,
      });
    }
  }

  for (const assignment of assignments) {
    const employment = employments.find((item) => item.id === assignment.employmentId);
    if (!employment) continue;
    const base = {
      employmentId: assignment.employmentId,
      refId: assignment.positionId,
      label: assignment.positionId,
    };
    entries.push({ id: `tl-${assignment.id}-start`, date: assignment.startDate, kind: 'assignment-start', ...base });
    if (assignment.endDate) {
      entries.push({ id: `tl-${assignment.id}-end`, date: assignment.endDate, kind: 'assignment-end', ...base });
    }
  }

  for (const mandate of mandates) {
    if (!employments.some((item) => item.id === mandate.employmentId)) continue;
    const base = {
      employmentId: mandate.employmentId,
      refId: mandate.dimensionId,
      label: mandate.title ?? mandate.dimensionId,
    };
    entries.push({ id: `tl-${mandate.id}-start`, date: mandate.startDate, kind: 'mandate-start', ...base });
    if (mandate.endDate) {
      entries.push({ id: `tl-${mandate.id}-end`, date: mandate.endDate, kind: 'mandate-end', ...base });
    }
  }

  return entries.sort((a, b) => compareDateOnly(a.date, b.date));
}

// -----------------------------------------------------------------------------
// Avenants de contrat — modification datée d'un emploi (§5 : le contrat et
// ses avenants sont historisés)
// -----------------------------------------------------------------------------

export type AmendmentField = 'contractType' | 'weeklyHours' | 'positionTitle' | 'managerEmploymentId' | 'other';

export interface EmploymentAmendment {
  id: string;
  employmentId: string;
  field: AmendmentField;
  /** Valeur avant / après, sérialisées pour l'historique. */
  previousValue?: string;
  newValue?: string;
  reason?: string;
  effectiveDate: DateOnly;
}

export function assertAmendmentField(field: AmendmentField): void {
  const allowed: AmendmentField[] = ['contractType', 'weeklyHours', 'positionTitle', 'managerEmploymentId', 'other'];
  if (!allowed.includes(field)) throw validation(`Champ d'avenant inconnu : ${field}`);
}

/** Sans contrat : candidat. Avec un contrat en cours ou à venir : employé. */
export type PersonCategory = 'CANDIDATE' | 'EMPLOYEE' | 'FORMER';

export function personCategory(personId: string, employments: Employment[], at: DateOnly): PersonCategory {
  const own = employments.filter((e) => e.personId === personId);
  if (own.length === 0) return 'CANDIDATE';
  return own.some((e) => e.status !== 'TERMINATED' && (!e.endDate || e.endDate >= at)) ? 'EMPLOYEE' : 'FORMER';
}
