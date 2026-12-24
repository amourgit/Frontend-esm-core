// Listes de valeurs propres à chaque organisation.

export type ReferenceList = 'departureReason' | 'documentKind' | 'caseKind';

export interface ReferenceItem {
  /** Valeur enregistrée sur les dossiers. */
  code: string;
  label: string;
  active: boolean;
}

const defaults: Record<ReferenceList, Array<{ code: string; label: string }>> = {
  departureReason: [
    { code: 'RESIGNATION', label: 'Démission' },
    { code: 'DISMISSAL', label: 'Licenciement' },
    { code: 'RETIREMENT', label: 'Retraite' },
    { code: 'END_OF_CONTRACT', label: 'Fin de contrat' },
    { code: 'MUTUAL_AGREEMENT', label: 'Rupture d’un commun accord' },
    { code: 'OTHER', label: 'Autre' },
  ],
  documentKind: [
    { code: 'ATTESTATION', label: 'Attestation' },
    { code: 'CONTRACT', label: 'Contrat' },
    { code: 'POLICY', label: 'Règlement' },
    { code: 'CERTIFICATE', label: 'Certificat' },
    { code: 'OTHER', label: 'Autre' },
  ],
  caseKind: [
    { code: 'GRIEVANCE', label: 'Réclamation' },
    { code: 'DISCIPLINARY', label: 'Discipline' },
    { code: 'OTHER', label: 'Autre' },
  ],
};

/** Valeurs de départ, toutes modifiables. */
export const defaultReferences = (list: ReferenceList): ReferenceItem[] =>
  defaults[list].map((item) => ({ ...item, active: true }));
