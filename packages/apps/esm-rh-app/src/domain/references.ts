import { POSTE_SECTIONS } from './poste/schema';
// Listes de valeurs propres à chaque organisation.

export type FixedList = 'departureReason' | 'documentKind' | 'caseKind';
/** `poste.<bloc>.<champ>` : valeurs d’un champ de la fiche de poste. */
export type ReferenceList = FixedList | `poste.${string}`;

export interface ReferenceItem {
  /** Valeur enregistrée sur les dossiers. */
  code: string;
  label: string;
  active: boolean;
}

const defaults: Record<FixedList, Array<{ code: string; label: string }>> = {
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

/** Listes de la fiche de poste, tirées de son schéma. */
export const POSTE_LISTS = POSTE_SECTIONS.flatMap((section) =>
  section.fields
    .filter((field) => field.options)
    .map((field) => ({ id: `poste.${section.id}.${field.key}` as const, section, field })),
);

/** Valeurs de départ, toutes modifiables. */
export const defaultReferences = (list: ReferenceList): ReferenceItem[] => {
  const pairs = list.startsWith('poste.')
    ? (POSTE_LISTS.find((item) => item.id === list)?.field.options ?? []).map((option) => {
        const [code, label] = option.split(':');
        return { code, label };
      })
    : defaults[list as FixedList];
  return pairs.map((item) => ({ ...item, active: true }));
};
