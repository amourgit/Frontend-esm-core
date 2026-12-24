// Types de contrat : référentiel propre à chaque organisation.

export interface ContractTypeDef {
  /** Valeur enregistrée sur la relation de travail. */
  code: string;
  label: string;
  /** Durée maximale en mois, renouvellements compris ; aucune limite si absente. */
  maxMonths?: number;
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
