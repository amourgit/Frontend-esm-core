import { todayDateOnly, type DateOnly } from '../domain/dates';
import { personDisplayName, type Assignment, type Employment, type Person, type Position } from '../domain/hr';
import { employmentSubject } from '../shared/employment-subject';

// -----------------------------------------------------------------------------
// Lookups RH — index de croisement entre les référentiels.
//
// Toutes les pages croisaient les mêmes tables à la main (find dans
// employments/persons/positions/assignments à chaque rendu). Ce module
// construit UNE FOIS les index et expose des accesseurs stables.
//
// Couche « read model » : pure, sans effet de bord. Quand le backend
// renverra des données déjà consolidées, ces builders deviennent des
// pass-through ou sont remplacés par les vues serveur — les pages ne
// changent pas.
// -----------------------------------------------------------------------------

export interface RhLookupsInput {
  employments: Employment[];
  persons: Person[];
  /** Requis pour `employmentLabel` (libellé « Nom — Poste »). */
  assignments?: Assignment[];
  positions?: Position[];
}

export interface RhLookups {
  readonly employmentById: ReadonlyMap<string, Employment>;
  readonly personById: ReadonlyMap<string, Person>;

  employmentOf(employmentId: string): Employment | undefined;
  /** Personne rattachée à un emploi. */
  personOfEmployment(employmentId: string): Person | undefined;
  /** Personne rattachée à un personId. */
  personOf(personId: string | undefined): Person | undefined;
  /** Nom affiché d'une personne (« fullName » ou « Prénom Nom »). */
  personName(personId: string | undefined): string;
  /** Nom affiché d'un emploi (via la personne). */
  employmentName(employmentId: string): string;
  /** Libellé complet « Nom — Postes en cours » (employmentSubject). */
  employmentLabel(employmentId: string, at?: DateOnly): string;
  photoUrlOf(employmentId: string): string | undefined;
  positionTitleOf(employmentId: string): string | undefined;
  /** Initiales d'affichage (avatar de secours). */
  initialsOf(name: string): string;
}

export function buildRhLookups(input: RhLookupsInput): RhLookups {
  const employmentById = new Map(input.employments.map((item) => [item.id, item]));
  const personById = new Map(input.persons.map((item) => [item.id, item]));

  const personOf = (personId: string | undefined) => (personId ? personById.get(personId) : undefined);
  const personOfEmployment = (employmentId: string) => {
    const employment = employmentById.get(employmentId);
    return employment ? personOf(employment.personId) : undefined;
  };
  const personName = (personId: string | undefined) => {
    const person = personOf(personId);
    return person ? personDisplayName(person) : (personId ?? '—');
  };
  const employmentName = (employmentId: string) => {
    const employment = employmentById.get(employmentId);
    return employment ? personName(employment.personId) : employmentId;
  };

  return {
    employmentById,
    personById,
    employmentOf: (employmentId) => employmentById.get(employmentId),
    personOfEmployment,
    personOf,
    personName,
    employmentName,
    employmentLabel: (employmentId, at) => {
      const employment = employmentById.get(employmentId);
      if (!employment) return employmentId;
      if (input.assignments && input.positions) {
        return employmentSubject(employment, input.persons, input.assignments, input.positions, at ?? todayDateOnly());
      }
      const name = personName(employment.personId);
      return employment.positionTitle ? `${name} — ${employment.positionTitle}` : name;
    },
    photoUrlOf: (employmentId) => personOfEmployment(employmentId)?.photoUrl,
    positionTitleOf: (employmentId) => employmentById.get(employmentId)?.positionTitle,
    initialsOf: (name) =>
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join(''),
  };
}
