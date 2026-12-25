/** @category RequestForm */
import type { ReactNode } from 'react';

// =============================================================================
//  RequestForm — moteur universel de demandes RH (@egen/ui-kit, registry new-york-v4)
//
//  Un formulaire de demande entièrement piloté par un schéma déclaratif :
//  sections, champs, niveaux d'obligation et règles conditionnelles. La même
//  mécanique sert n'importe quel type de demande (congé, absence, formation,
//  attestation, mutation, avance, réclamation, recrutement, modification
//  administrative, remboursement…) : chaque app fournit sa configuration en
//  props, le composant ne connaît aucun métier.
//
//  Niveaux d'obligation (doc docs/rh/demande-conge.md §5) :
//  - `M` Obligatoire   : toujours visible, toujours requis.
//  - `C` Conditionnel  : requis selon `requiredWhen` (à défaut : requis quand visible).
//  - `O` Optionnel     : visible, jamais requis.
//  - `A` Automatique   : affiché en lecture seule, valeur fournie par le contexte
//                        (demandeur, date du jour, méta) via `auto`.
//  - `D` Dérivé        : affiché en lecture seule, valeur calculée par `derive`
//                        à partir des autres réponses (ex : nombre de jours).
//  - `R` Réservé       : jamais affiché au demandeur (saisi par RH / approbateur).
//  - `X` Sans objet    : masqué dans ce contexte.
// =============================================================================

/** Niveau d'obligation d'un champ ou d'une section. */
export type RequestFieldLevel = 'M' | 'C' | 'O' | 'A' | 'R' | 'D' | 'X';

/** Types de champs rendus par le moteur. */
export type RequestFieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'switch'
  | 'date'
  | 'file';

export type RequestFieldValue = string | number | boolean | string[] | File | File[] | null | undefined;

/** Valeurs saisies, indexées par `key` de champ. */
export type RequestFormValues = Record<string, RequestFieldValue>;

// ---------------------------------------------------------------------------
//  Conditions — visibilité, obligation, options et valeurs dérivées réactives
// ---------------------------------------------------------------------------

export type RequestConditionOp =
  | 'eq'
  | 'neq'
  | 'in'
  | 'notIn'
  | 'contains'
  | 'notContains'
  | 'truthy'
  | 'falsy'
  | 'empty'
  | 'notEmpty'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'matches';

/** Règle déclarative sur la valeur d'un autre champ. */
export interface RequestConditionRule {
  field: string;
  op?: RequestConditionOp;
  value?: unknown;
}

/**
 * Condition évaluable. Formes combinables (`all` = ET, `any` = OU, `not` =
 * négation) ou fonction pour les cas qui dépassent le déclaratif — le moteur
 * reste synchrone : toute condition est réévaluée à chaque changement de valeur.
 */
export type RequestCondition =
  | RequestConditionRule
  | { all: RequestCondition[] }
  | { any: RequestCondition[] }
  | { not: RequestCondition }
  | ((values: RequestFormValues, context: RequestFormContext) => boolean);

// ---------------------------------------------------------------------------
//  Options de listes
// ---------------------------------------------------------------------------

export interface RequestFormOption {
  value: string;
  label: string;
  /** Sous-titre / précision affichée sous le libellé. */
  description?: string;
  disabled?: boolean;
  /** Données libres transportées par l'option (famille, règle métier…). */
  meta?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
//  Contexte d'évaluation
// ---------------------------------------------------------------------------

/** Profil du demandeur — alimente les champs `A` et la carte d'identité. */
export interface RequesterProfile {
  id?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  photoUrl?: string;
  matricule?: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  direction?: string;
  establishment?: string;
  legalEntity?: string;
  manager?: string;
  contractType?: string;
  hireDate?: string;
  status?: string;
  /** Valeurs libres supplémentaires exposées aux champs `A`/`D`. */
  extra?: Record<string, unknown>;
}

/** Destinataire de la demande (service, responsable, dimension…). */
export interface RequestRecipient {
  organization?: string;
  service?: string;
  manager?: string;
  hrManager?: string;
  /** Chaîne de validation lisible, ex. « Responsable hiérarchique → RH ». */
  validationRoute?: string;
}

/** Contexte passé à toutes les fonctions de schéma (conditions, options, derive…). */
export interface RequestFormContext {
  /** Valeurs effectives : réponses + champs `A`/`D` déjà calculés. */
  values: RequestFormValues;
  requester?: RequesterProfile;
  recipient?: RequestRecipient;
  /** Date/heure courante (injectable pour les tests et la reproductibilité). */
  now: Date;
  /** Données libres du formulaire hôte (référence, canal, juridiction…). */
  meta?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
//  Validation
// ---------------------------------------------------------------------------

export interface RequestFieldValidation {
  minLength?: number;
  maxLength?: number;
  /** `RegExp` ou source + flags ; la valeur doit matcher. */
  pattern?: RegExp | { source: string; flags?: string };
  patternMessage?: string;
  min?: number;
  max?: number;
  /** Message personnalisé pour l'obligation (`required`). */
  requiredMessage?: string;
  /** Validation métier : retourne un message d'erreur, `null`/`undefined` si OK. */
  validate?: (value: RequestFieldValue, values: RequestFormValues, context: RequestFormContext) => string | null | undefined;
}

// ---------------------------------------------------------------------------
//  Champ
// ---------------------------------------------------------------------------

export type RequestAutoSource = string | ((context: RequestFormContext) => RequestFieldValue);

export interface RequestFormField {
  /** Identifiant unique dans le schéma — clé des valeurs et des conditions. */
  key: string;
  label: string;
  type?: RequestFieldType;
  /** Niveau d'obligation — voir `RequestFieldLevel`. Défaut : `O`. */
  level?: RequestFieldLevel;
  description?: string;
  placeholder?: string;
  /** Force l'obligation (outrepasse la dérivation par niveau). */
  required?: boolean;
  /** Options statiques ou calculées depuis le contexte (réactivité). */
  options?: RequestFormOption[] | ((context: RequestFormContext) => RequestFormOption[]);
  /** Valeur initiale quand le champ devient visible. */
  defaultValue?: RequestFieldValue;
  /** Visibilité — défaut : visible sauf niveaux `R` et `X`. */
  visibleWhen?: RequestCondition;
  /** Obligation effective pour les champs `C` — à défaut : requis quand visible. */
  requiredWhen?: RequestCondition;
  disabledWhen?: RequestCondition;
  validation?: RequestFieldValidation;
  /** Niveau `D` : calcule la valeur affichée et soumise. */
  derive?: (context: RequestFormContext) => RequestFieldValue;
  /** Niveau `A` : source de la valeur automatique (`'requester.email'`, `'now'`, fonction…). */
  auto?: RequestAutoSource;
  /** Occupe 2 colonnes sur les sections en grille (défaut : 1). */
  span?: 1 | 2;
  rows?: number;
  /** `file` : types MIME acceptés (`accept`), multi-sélection, taille max (octets). */
  accept?: string;
  multiple?: boolean;
  maxFileSize?: number;
}

// ---------------------------------------------------------------------------
//  Section
// ---------------------------------------------------------------------------

export interface RequestFormSection {
  id: string;
  title: string;
  description?: string;
  /** Niveau affiché en badge sur l'en-tête de section (souvent `M`). */
  level?: RequestFieldLevel;
  fields: RequestFormField[];
  /** Section entière masquée quand la condition est fausse. */
  visibleWhen?: RequestCondition;
  /** Nombre de colonnes de la grille de champs (défaut : 2 sur grand écran). */
  columns?: 1 | 2;
  /** Rend la section repliable (ouverte par défaut). */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

// ---------------------------------------------------------------------------
//  Schéma
// ---------------------------------------------------------------------------

export interface RequestFormSchema {
  id: string;
  /** Type métier de la demande : `leave`, `absence`, `training`, `attestation`… */
  type: string;
  title: string;
  description?: string;
  version?: number;
  locale?: string;
  sections: RequestFormSection[];
}

// ---------------------------------------------------------------------------
//  Libellés (i18n minimal — surchargeables en props)
// ---------------------------------------------------------------------------

export interface RequestFormLabels {
  levels: Record<RequestFieldLevel, string>;
  submit: string;
  submitting: string;
  cancel: string;
  required: string;
  optional: string;
  auto: string;
  derived: string;
  conditional: string;
  sectionRequired: string;
  formError: string;
  validationError: string;
  fileTooLarge: string;
  filesSelected: string;
  noFileChosen: string;
  dropFiles: string;
  requesterTitle: string;
  recipientTitle: string;
  summaryTitle: string;
}

export const defaultRequestFormLabels: RequestFormLabels = {
  levels: {
    M: 'Obligatoire',
    C: 'Conditionnel',
    O: 'Optionnel',
    A: 'Automatique',
    R: 'Réservé',
    D: 'Calculé',
    X: 'Masqué',
  },
  submit: 'Soumettre la demande',
  submitting: 'Envoi en cours…',
  cancel: 'Annuler',
  required: 'obligatoire',
  optional: 'optionnel',
  auto: 'automatique',
  derived: 'calculé automatiquement',
  conditional: 'selon les réponses',
  sectionRequired: 'Obligatoire',
  formError: 'Le formulaire contient des erreurs.',
  validationError: 'Ce champ est requis.',
  fileTooLarge: 'Fichier trop volumineux.',
  filesSelected: 'fichier(s) sélectionné(s)',
  noFileChosen: 'Aucun fichier choisi',
  dropFiles: 'Choisir des fichiers',
  requesterTitle: 'Demandeur',
  recipientTitle: 'Destinataire',
  summaryTitle: 'Récapitulatif',
};

// ---------------------------------------------------------------------------
//  Soumission
// ---------------------------------------------------------------------------

/** Charge utile transmise à `onSubmit` / `endpoint`. */
export interface RequestFormPayload {
  schemaId: string;
  type: string;
  /** Référence générée (ex. `RF-LEAVE-20260514-AB12`). */
  reference: string;
  submittedAt: string;
  requester?: RequesterProfile;
  recipient?: RequestRecipient;
  /** Réponses du demandeur (champs `A`/`D` inclus, calculés). */
  values: RequestFormValues;
  /** Champs `R`/`X` exclus volontairement du formulaire. */
  hiddenValues: RequestFormValues;
  /** Fichiers joints indexés par clé de champ. */
  files: Record<string, File[]>;
}

export interface RequestFormSubmitConfig {
  /** URL endpoint — `POST` JSON (ou `FormData` si des fichiers sont joints). */
  endpoint?: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  /** Transformation de la charge utile avant envoi / callback. */
  buildPayload?: (payload: RequestFormPayload) => unknown;
  /** Callback de soumission — prioritaire sur `endpoint`. */
  onSubmit?: (payload: RequestFormPayload) => void | Promise<unknown>;
  /** Redirection après succès — URL ou fonction du payload. */
  successUrl?: string | ((payload: RequestFormPayload) => string);
  /** Redirection en cas d'erreur — URL ou fonction de l'erreur. */
  errorUrl?: string | ((error: unknown) => string);
  onSuccess?: (result: unknown, payload: RequestFormPayload) => void;
  onError?: (error: unknown, payload: RequestFormPayload) => void;
}

// ---------------------------------------------------------------------------
//  Props du composant
// ---------------------------------------------------------------------------

export interface RequestFormProps {
  schema: RequestFormSchema;
  /** Profil du demandeur — alimente la carte d'identité et les champs `A`. */
  requester?: RequesterProfile;
  /** Destinataire — alimente la carte destinataire et les champs `A`. */
  recipient?: RequestRecipient;
  /** Valeurs contrôlées (sinon état interne, initialisé par `defaultValues`). */
  values?: RequestFormValues;
  defaultValues?: RequestFormValues;
  onValuesChange?: (values: RequestFormValues) => void;
  /** Configuration de soumission : endpoint, callbacks, URLs de redirection. */
  submit?: RequestFormSubmitConfig;
  /** Navigation injectable (SPA) — défaut : `window.location.assign`. */
  navigate?: (url: string) => void;
  /** Méta libre exposée aux conditions/options/auto (juridiction, canal…). */
  meta?: Record<string, unknown>;
  /** Date/heure de référence — injectable (tests, démo). */
  now?: Date;
  /** Libellés i18n — fusionnés avec `defaultRequestFormLabels`. */
  labels?: Partial<RequestFormLabels>;
  className?: string;
  /** Désactive tous les champs saisissables (consultation). */
  readOnly?: boolean;
  /** Cacher la carte demandeur (ex. : contexte déjà affiché ailleurs). */
  hideRequesterCard?: boolean;
  /** Cacher la carte destinataire. */
  hideRecipientCard?: boolean;
  /** Bouton annulation — `cancelUrl` déclenche `navigate`, `onCancel` callback. */
  cancelUrl?: string;
  onCancel?: () => void;
  /** Contenu supplémentaire dans le pied de formulaire. */
  footer?: ReactNode;
  /** Échappatoire : remplacement total du rendu d'un champ. */
  renderField?: (field: RequestFormField, state: RequestFieldRenderState) => ReactNode;
}

/** État résolu d'un champ au rendu — passé à `renderField`. */
export interface RequestFieldRenderState {
  visible: boolean;
  required: boolean;
  disabled: boolean;
  editable: boolean;
  value: RequestFieldValue;
  options: RequestFormOption[];
  error?: string;
  context: RequestFormContext;
  /** Raccourcis de saisie pour les `renderField` personnalisés. */
  setValue?: (value: RequestFieldValue) => void;
  touch?: () => void;
}
