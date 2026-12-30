// Bibliothèque de départ : toutes les possibilités, chaque organisation active et règle les siennes.
import { DEFAULT_ACT_TEMPLATES } from './acts';
import type {
  CatalogItem,
  Direction,
  MobilityConfig,
  MobilityState,
  MovementEffect,
  MovementProcess,
  MovementType,
  RuleCode,
  TypeRule,
} from './model';

const items = (spec: string, active = true): CatalogItem[] =>
  spec.split('|').map((entry) => {
    const [code, label] = entry.split(':');
    return { code, label, active };
  });

const FAMILIES =
  'UP:Progression|DOWN:Repositionnement descendant|LATERAL:Mobilité horizontale|TRANSFER:Mutation et réaffectation|' +
  'ADAPTATION:Adaptation professionnelle|TEMPORARY:Mobilité temporaire|RETURN:Retour et réintégration';

const ORIGINS =
  'EMPLOYEE:Demande de l’agent|APPLICATION:Candidature interne|MANAGER:Proposition hiérarchique|HR:Initiative des RH|' +
  'DIRECTION:Décision de la Direction|ORGANISATION:Besoin organisationnel|REGULATION:Obligation réglementaire|' +
  'SELECTION:Résultat d’une sélection|DISCIPLINE:Décision disciplinaire|RULING:Décision juridictionnelle ou administrative';

const REASONS =
  'CAREER:Évolution de carrière|MERIT:Mérite et performances|SENIORITY:Ancienneté|COMPETITION:Concours interne|' +
  'SELECTION:Sélection professionnelle|TRAINING:Formation ou qualification acquise|SKILLS:Adéquation des compétences|' +
  'ASSESSMENT:Évaluation ou bilan de compétences|FAMILY:Rapprochement familial|HOME:Rapprochement du domicile|' +
  'PERSONAL:Convenance personnelle|STUDIES:Études ou formation|CONDITIONS:Conditions de travail|' +
  'HEALTH:Aptitude ou santé au travail|RISK:Prévention des risques|SERVICE_NEED:Besoin du service|' +
  'RESTRUCTURING:Restructuration|POSITION_REMOVED:Suppression de poste|MERGER:Fusion ou scission|' +
  'CLOSURE:Fermeture d’une structure|ACTIVITY_TRANSFER:Transfert d’activités|BALANCING:Rééquilibrage des effectifs|' +
  'PROJECT:Projet|ABSENCE:Remplacement d’un absent|VACANCY:Vacance d’un poste|END_OF_PERIOD:Fin de mission ou de mandat|' +
  'DISCIPLINARY:Sanction disciplinaire|OTHER:Autre';

const PROCESSES: MovementProcess[] = [
  {
    id: 'standard',
    name: 'Circuit complet',
    requiresDecisionAct: true,
    steps: [
      { label: 'Avis du supérieur actuel', kind: 'OPINION', actor: 'current_manager', slaDays: 7 },
      { label: 'Avis de la structure d’accueil', kind: 'OPINION', actor: 'target_manager', slaDays: 7 },
      { label: 'Instruction RH', kind: 'APPROVAL', actor: 'hr', slaDays: 10 },
    ],
  },
  {
    id: 'request',
    name: 'Demande de l’agent',
    requiresDecisionAct: true,
    steps: [
      { label: 'Avis du supérieur actuel', kind: 'OPINION', actor: 'current_manager', slaDays: 15 },
      { label: 'Entretien de mobilité', kind: 'INTERVIEW', actor: 'hr', slaDays: 30 },
      { label: 'Accord de la structure d’accueil', kind: 'APPROVAL', actor: 'target_manager' },
      { label: 'Validation RH', kind: 'APPROVAL', actor: 'hr' },
    ],
  },
  {
    id: 'short',
    name: 'Circuit court',
    requiresDecisionAct: false,
    steps: [{ label: 'Validation RH', kind: 'APPROVAL', actor: 'hr', slaDays: 3 }],
  },
  {
    id: 'consent',
    name: 'Avec accord de l’agent',
    requiresDecisionAct: true,
    steps: [
      { label: 'Accord de l’agent', kind: 'CONSENT', actor: 'employee', slaDays: 15 },
      { label: 'Instruction RH', kind: 'APPROVAL', actor: 'hr' },
    ],
  },
  {
    id: 'disciplinary',
    name: 'Procédure disciplinaire',
    requiresDecisionAct: true,
    steps: [
      { label: 'Entretien contradictoire', kind: 'INTERVIEW', actor: 'hr', slaDays: 15 },
      { label: 'Validation de l’autorité', kind: 'APPROVAL', actor: 'hr' },
    ],
  },
];

const BASE: TypeRule[] = [{ rule: 'NO_OPEN_MOVEMENT', severity: 'BLOCKING' }];
const block = (rule: RuleCode, value?: number): TypeRule => ({ rule, severity: 'BLOCKING', value });
const warn = (rule: RuleCode, value?: number): TypeRule => ({ rule, severity: 'WARNING', value });

function type(
  family: string,
  code: string,
  label: string,
  effect: MovementEffect,
  direction: Direction,
  active: boolean,
  extra: Partial<MovementType> = {},
): MovementType {
  const temporary = effect !== 'REPLACE';
  const defaults: TypeRule[] = [
    ...BASE,
    ...(direction === 'ANY' ? [] : [warn('DIRECTION')]),
    ...(effect === 'REPLACE' ? [block('TARGET_VACANT'), warn('TARGET_OPEN_TO_MOBILITY')] : []),
    ...(temporary ? [warn('END_DATE_REQUIRED'), warn('MAX_DURATION_MONTHS', 12), warn('MAX_EXTENSIONS', 1)] : []),
  ];
  return {
    family,
    code,
    label,
    effect,
    direction,
    active,
    processId: temporary ? 'short' : 'standard',
    processByOrigin: temporary ? undefined : { EMPLOYEE: 'request', APPLICATION: 'request' },
    origins: [],
    requiredDocuments: [],
    version: 1,
    ...extra,
    rules: [...defaults, ...(extra.rules ?? [])],
  };
}

const TYPES: MovementType[] = [
  type('UP', 'PROMOTION', 'Promotion interne', 'REPLACE', 'UP', true, {
    rules: [warn('MIN_MONTHS_IN_POSITION', 12), warn('NOT_ON_PROBATION')],
  }),
  type('UP', 'APPOINTMENT', 'Nomination à un emploi supérieur', 'REPLACE', 'UP', true),
  type('DOWN', 'VOLUNTARY_DEMOTION', 'Rétrogradation volontaire', 'REPLACE', 'DOWN', true, {
    origins: ['EMPLOYEE'],
    processId: 'consent',
    processByOrigin: undefined,
    rules: [block('JUSTIFICATION_REQUIRED')],
  }),
  type('DOWN', 'DISCIPLINARY_DEMOTION', 'Rétrogradation disciplinaire', 'REPLACE', 'DOWN', false, {
    origins: ['DISCIPLINE', 'RULING'],
    processId: 'disciplinary',
    processByOrigin: undefined,
    confidential: true,
    requiredDocuments: ['Décision motivée'],
    rules: [block('DISCIPLINARY_CASE_REQUIRED'), block('DOCUMENTS_COMPLETE')],
  }),
  type('DOWN', 'DOWNGRADE', 'Déclassement professionnel', 'REPLACE', 'DOWN', false, { processId: 'consent' }),
  type('DOWN', 'END_OF_COMMAND', 'Fin de fonction de commandement', 'REPLACE', 'DOWN', false),
  type('LATERAL', 'FUNCTIONAL_MOVE', 'Changement de fonction', 'REPLACE', 'SAME', true),
  type('LATERAL', 'RETRAINING', 'Reconversion professionnelle', 'REPLACE', 'SAME', false),
  type('TRANSFER', 'TRANSFER', 'Mutation', 'REPLACE', 'ANY', true),
  type('TRANSFER', 'GEOGRAPHIC_TRANSFER', 'Mutation géographique', 'REPLACE', 'ANY', false),
  type('TRANSFER', 'SWAP', 'Permutation', 'REPLACE', 'ANY', false),
  type('TRANSFER', 'REDEPLOYMENT', 'Réaffectation organisationnelle', 'REPLACE', 'ANY', true),
  type('ADAPTATION', 'RECLASSIFICATION', 'Reclassement professionnel', 'REPLACE', 'ANY', false, {
    requiredDocuments: ['Avis d’aptitude ou acte de reclassement'],
    rules: [block('DOCUMENTS_COMPLETE')],
  }),
  type('ADAPTATION', 'ADAPTED_POSITION', 'Aménagement par changement de poste', 'REPLACE', 'ANY', false),
  type('TEMPORARY', 'INTERIM', 'Intérim', 'CUMULATE', 'ANY', true),
  type('TEMPORARY', 'DEPUTISING', 'Suppléance', 'CUMULATE', 'ANY', false),
  type('TEMPORARY', 'MISSION', 'Mission temporaire', 'CUMULATE', 'ANY', false),
  type('TEMPORARY', 'SECONDMENT', 'Détachement interne', 'SUBSTITUTE', 'ANY', true),
  type('TEMPORARY', 'LOAN', 'Mise à disposition interne', 'SUBSTITUTE', 'ANY', false),
  type('TEMPORARY', 'TEMPORARY_ASSIGNMENT', 'Affectation temporaire ou renfort', 'SUBSTITUTE', 'ANY', true),
  type('TEMPORARY', 'PROJECT', 'Mobilité de projet', 'SUBSTITUTE', 'ANY', false),
  type('TEMPORARY', 'ROTATION', 'Rotation de postes', 'SUBSTITUTE', 'ANY', false),
  type('TEMPORARY', 'IMMERSION', 'Immersion ou stage interne', 'SUBSTITUTE', 'ANY', false),
  type('TEMPORARY', 'DELEGATION', 'Délégation de fonctions', 'NONE', 'ANY', false),
  type('RETURN', 'REINSTATEMENT', 'Réintégration', 'REPLACE', 'ANY', true, {
    rules: [],
  }),
];

export const defaultMobilityConfig = (): MobilityConfig =>
  structuredClone({
    families: items(FAMILIES),
    origins: items(ORIGINS),
    reasons: items(REASONS),
    types: TYPES,
    processes: PROCESSES,
    levelOrder: ['WORKER', 'STAFF', 'SUPERVISOR', 'MANAGER', 'EXECUTIVE'],
    numberPrefix: 'MOB',
    actTemplates: DEFAULT_ACT_TEMPLATES,
    reminderDays: 30,
    maxFileMb: 5,
  });

export const emptyMobilityState = (): MobilityState => ({
  config: defaultMobilityConfig(),
  cases: [],
  steps: [],
  events: [],
  documents: [],
  decisions: [],
  executions: [],
  acts: [],
  postings: [],
  candidacies: [],
  notifications: [],
  sequence: 0,
});
