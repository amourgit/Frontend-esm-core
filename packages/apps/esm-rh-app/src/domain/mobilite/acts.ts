// Actes imprimables : modèles réglables, texte figé à l'émission.
import type { DateOnly } from '../dates';

export interface ActTemplate {
  id: string;
  name: string;
  /** Vide : tous les types. */
  typeCodes: string[];
  title: string;
  body: string;
}

export interface IssuedAct {
  id: string;
  caseId: string;
  title: string;
  body: string;
  issuedOn: DateOnly;
  issuedBy: string | null;
}

export const ACT_FIELDS = [
  'reference',
  'agent',
  'matricule',
  'type',
  'motif',
  'ancien_poste',
  'nouveau_poste',
  'nouvelle_dimension',
  'date_effet',
  'date_fin',
  'acte_reference',
  'autorite',
  'date_acte',
  'date_du_jour',
] as const;
export type ActValues = Record<(typeof ACT_FIELDS)[number], string>;

/** Un champ inconnu reste visible : mieux vaut le corriger que l'imprimer vide. */
export const renderTemplate = (text: string, values: ActValues): string =>
  text.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (raw, key: string) => values[key as keyof ActValues] ?? raw);

export const DEFAULT_ACT_TEMPLATES: ActTemplate[] = [
  {
    id: 'decision',
    name: 'Décision de mouvement',
    typeCodes: [],
    title: 'Décision {{acte_reference}} : {{type}}',
    body:
      'Vu le dossier {{reference}},\n\n{{agent}} (matricule {{matricule}}) quitte le poste « {{ancien_poste}} » ' +
      'et rejoint le poste « {{nouveau_poste}} », {{nouvelle_dimension}}, à compter du {{date_effet}}.\n\n' +
      'Motif : {{motif}}.\n\nFait le {{date_acte}}.\n\n{{autorite}}',
  },
  {
    id: 'temporary',
    name: 'Note d’affectation temporaire',
    typeCodes: ['INTERIM', 'DEPUTISING', 'MISSION', 'SECONDMENT', 'LOAN', 'TEMPORARY_ASSIGNMENT', 'PROJECT'],
    title: '{{type}} : {{agent}}',
    body:
      '{{agent}} (matricule {{matricule}}) exerce sur le poste « {{nouveau_poste}} », {{nouvelle_dimension}}, ' +
      'du {{date_effet}} au {{date_fin}}.\n\nRéférence : {{reference}}. Acte : {{acte_reference}}.\n\n{{autorite}}',
  },
];
