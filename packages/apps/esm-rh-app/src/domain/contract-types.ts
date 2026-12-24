import type { Employment } from './hr';
import type { DateOnly } from './dates';
// Types de contrat : référentiel propre à chaque organisation.

export interface ContractTypeDef {
  /** Valeur enregistrée sur la relation de travail. */
  code: string;
  label: string;
  /** Durée maximale en mois, renouvellements compris ; aucune limite si absente. */
  maxMonths?: number;
  /** Durée de la période d’essai en mois ; aucune si absente. */
  probationMonths?: number;
  active: boolean;
}

/** Valeurs de départ, toutes modifiables. La limite du CDD reprend le droit gabonais. */
export const DEFAULT_CONTRACT_TYPES: ContractTypeDef[] = [
  { code: 'CDI', label: 'CDI', active: true },
  { code: 'CDD', label: 'CDD', maxMonths: 24, active: true },
  { code: 'STAGE', label: 'Stage', active: true },
  { code: 'INTERIM', label: 'Intérim', active: true },
  { code: 'CONTRACTOR', label: 'Prestataire', active: true },
];

/** Dernier jour de la période d’essai, ou `null` si le type n’en prévoit pas. */
export function probationEnd(type: ContractTypeDef | undefined, startDate: DateOnly): DateOnly | null {
  if (!type?.probationMonths) return null;
  const [year, month, day] = startDate.split('-').map(Number);
  const target = month - 1 + type.probationMonths;
  // Un 31 janvier + 1 mois s'arrête fin février, sans déborder sur mars.
  const lastDay = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
  const end = new Date(Date.UTC(year, target, Math.min(day, lastDay)));
  if (day <= lastDay) end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10) as DateOnly;
}

/** Fin d’essai en tenant compte d’une prolongation ; `null` si sans objet ou déjà confirmée. */
export function pendingProbationEnd(employment: Employment, types: ContractTypeDef[]): DateOnly | null {
  if (employment.status !== 'ACTIVE' || employment.probationConfirmedOn) return null;
  return (
    employment.probationEndDate ??
    probationEnd(
      types.find((type) => type.code === employment.contractType),
      employment.startDate,
    )
  );
}

/** Essais à décider : échéance dans `window` jours, ou dépassée depuis moins de `overdue` jours. */
export function probationsDue(
  employments: Employment[],
  types: ContractTypeDef[],
  today: DateOnly,
  window = 30,
  overdue = 365,
): Array<{ employment: Employment; end: DateOnly }> {
  const day = 86_400_000;
  return employments
    .flatMap((employment) => {
      const end = pendingProbationEnd(employment, types);
      if (!end) return [];
      const remaining = Date.parse(end) - Date.parse(today);
      return remaining <= window * day && remaining >= -overdue * day ? [{ employment, end }] : [];
    })
    .sort((a, b) => a.end.localeCompare(b.end));
}
