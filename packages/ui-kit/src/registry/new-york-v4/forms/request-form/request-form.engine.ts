/** @category RequestForm */
import type {
  RequestCondition,
  RequestFieldLevel,
  RequestFieldValue,
  RequestFormContext,
  RequestFormField,
  RequestFormOption,
  RequestFormSection,
  RequestFormValues,
} from './request-form.types';

// =============================================================================
//  Moteur pur du RequestForm — aucune dépendance React.
//  Toutes les fonctions sont synchrones et réévaluées à chaque changement de
//  valeur : c'est ce qui rend le formulaire « très réactif, très synchronisé ».
// =============================================================================

/** Valeur « vide » pour les besoins d'obligation et de validation. */
export function isEmptyValue(value: RequestFieldValue): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

function compare(a: unknown, b: unknown): number {
  const na = typeof a === 'number' ? a : Number(a);
  const nb = typeof b === 'number' ? b : Number(b);
  if (Number.isNaN(na) || Number.isNaN(nb)) return NaN;
  return na - nb;
}

/** Évalue une condition déclarative ou fonctionnelle sur les valeurs courantes. */
export function evaluateCondition(
  condition: RequestCondition | undefined,
  values: RequestFormValues,
  context: RequestFormContext,
): boolean {
  if (condition === undefined) return true;
  if (typeof condition === 'function') return Boolean(condition(values, context));
  if ('all' in condition) return condition.all.every((c) => evaluateCondition(c, values, context));
  if ('any' in condition) return condition.any.some((c) => evaluateCondition(c, values, context));
  if ('not' in condition) return !evaluateCondition(condition.not, values, context);

  const actual = values[condition.field];
  const expected = condition.value;
  switch (condition.op ?? 'truthy') {
    case 'eq':
      return actual === expected || String(actual ?? '') === String(expected ?? '');
    case 'neq':
      return !(actual === expected || String(actual ?? '') === String(expected ?? ''));
    case 'in':
      return asArray(expected).some((v) => actual === v || String(actual ?? '') === String(v ?? ''));
    case 'notIn':
      return !asArray(expected).some((v) => actual === v || String(actual ?? '') === String(v ?? ''));
    case 'contains':
      if (Array.isArray(actual)) return actual.some((v) => v === expected || String(v) === String(expected));
      return String(actual ?? '').includes(String(expected ?? ''));
    case 'notContains':
      if (Array.isArray(actual)) return !actual.some((v) => v === expected || String(v) === String(expected));
      return !String(actual ?? '').includes(String(expected ?? ''));
    case 'truthy':
      return !isEmptyValue(actual) && actual !== false;
    case 'falsy':
      return isEmptyValue(actual) || actual === false;
    case 'empty':
      return isEmptyValue(actual);
    case 'notEmpty':
      return !isEmptyValue(actual);
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const diff = compare(actual, expected);
      if (Number.isNaN(diff)) return false;
      if (condition.op === 'gt') return diff > 0;
      if (condition.op === 'gte') return diff >= 0;
      if (condition.op === 'lt') return diff < 0;
      return diff <= 0;
    }
    case 'matches': {
      if (expected instanceof RegExp) return expected.test(String(actual ?? ''));
      if (expected && typeof expected === 'object' && 'source' in expected) {
        return new RegExp((expected as { source: string }).source, (expected as { flags?: string }).flags).test(
          String(actual ?? ''),
        );
      }
      return String(actual ?? '') === String(expected ?? '');
    }
    default:
      return true;
  }
}

/** Résout les options d'un champ (statiques ou calculées). */
export function resolveOptions(field: RequestFormField, context: RequestFormContext): RequestFormOption[] {
  if (!field.options) return [];
  return typeof field.options === 'function' ? field.options(context) : field.options;
}

/** Aplati toutes les sections en liste de champs (pour validation globale). */
export function flattenFields(schema: { sections: RequestFormSection[] }): RequestFormField[] {
  return schema.sections.flatMap((section) => section.fields);
}

function isAutoOrDerived(field: RequestFormField): boolean {
  return field.level === 'A' || field.level === 'D' || field.level === 'R' || field.level === 'X';
}

/**
 * Calcule les valeurs automatiques (`A`) et dérivées (`D`) dans l'ordre du
 * schéma — chaque fonction voit les valeurs déjà calculées en amont.
 */
export function computeComputedValues(
  fields: RequestFormField[],
  values: RequestFormValues,
  context: RequestFormContext,
): RequestFormValues {
  const computed: RequestFormValues = {};
  const effective = { ...values };

  for (const field of fields) {
    if (!evaluateCondition(field.visibleWhen, effective, context)) continue;
    if (field.level === 'A' && field.auto !== undefined) {
      const value =
        typeof field.auto === 'function'
          ? field.auto({ ...context, values: effective })
          : resolveAutoPath(field.auto, { ...context, values: effective });
      computed[field.key] = value;
      effective[field.key] = value;
    } else if (field.level === 'D' && field.derive) {
      const value = field.derive({ ...context, values: effective });
      computed[field.key] = value;
      effective[field.key] = value;
    }
  }
  return computed;
}

/** Résout une source automatique textuelle : `requester.email`, `now`, `meta.x`, `values.y`. */
export function resolveAutoPath(path: string, context: RequestFormContext): RequestFieldValue {
  const [root, ...rest] = path.split('.');
  let current: unknown;
  if (root === 'requester') current = context.requester;
  else if (root === 'recipient') current = context.recipient;
  else if (root === 'now') current = context.now;
  else if (root === 'meta') current = context.meta;
  else if (root === 'values') current = context.values;
  else return undefined;

  for (const key of rest) {
    if (current === null || current === undefined || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  if (current instanceof Date) return current.toISOString().slice(0, 10);
  return current as RequestFieldValue;
}

export interface ResolvedFieldState {
  visible: boolean;
  required: boolean;
  disabled: boolean;
  editable: boolean;
  value: RequestFieldValue;
  options: RequestFormOption[];
}

/**
 * État effectif d'un champ : visibilité (niveau + `visibleWhen`), obligation
 * (niveau + `requiredWhen`), activation et options — toujours synchronisé sur
 * les valeurs effectives courantes.
 */
export function resolveFieldState(
  field: RequestFormField,
  values: RequestFormValues,
  context: RequestFormContext,
  computed: RequestFormValues,
): ResolvedFieldState {
  const level: RequestFieldLevel = field.level ?? 'O';
  const levelHidden = level === 'R' || level === 'X';
  const visible =
    !levelHidden && evaluateCondition(field.visibleWhen, { ...values, ...computed }, { ...context, values: { ...values, ...computed } });

  const ctxValues = { ...values, ...computed };
  const ctx: RequestFormContext = { ...context, values: ctxValues };

  let required: boolean;
  if (field.required !== undefined) required = field.required;
  else if (level === 'M') required = true;
  else if (level === 'C') {
    required = field.requiredWhen
      ? evaluateCondition(field.requiredWhen, ctxValues, ctx)
      : visible;
  } else required = false;

  const disabled =
    isAutoOrDerived(field) ||
    !visible ||
    (field.disabledWhen !== undefined && evaluateCondition(field.disabledWhen, ctxValues, ctx));

  const value = field.key in computed ? computed[field.key] : ctxValues[field.key];

  return {
    visible,
    required: visible ? required : false,
    disabled,
    editable: visible && !disabled,
    value,
    options: resolveOptions(field, ctx),
  };
}

const hasText = (v: unknown) => typeof v === 'string' && v.trim() !== '';

/**
 * Valide une valeur de champ : obligation puis règles déclaratives puis
 * validation métier. Retourne le premier message d'erreur ou `null`.
 */
export function validateFieldValue(
  field: RequestFormField,
  value: RequestFieldValue,
  values: RequestFormValues,
  context: RequestFormContext,
  required: boolean,
): string | null {
  // Une case/switch obligatoire non cochée compte comme manquante
  // (déclarations du demandeur — doc §3 section 08).
  const unchecked = (field.type === 'checkbox' || field.type === 'switch') && value !== true;
  if (required && (isEmptyValue(value) || unchecked)) return defaultRequiredMessage(field);
  if (isEmptyValue(value)) return null;

  const rules = field.validation;
  if (!rules) return null;

  if (rules.minLength !== undefined && hasText(value) && String(value).length < rules.minLength) {
    return `Minimum ${rules.minLength} caractères.`;
  }
  if (rules.maxLength !== undefined && hasText(value) && String(value).length > rules.maxLength) {
    return `Maximum ${rules.maxLength} caractères.`;
  }
  if (rules.pattern) {
    const regex =
      rules.pattern instanceof RegExp
        ? rules.pattern
        : new RegExp(rules.pattern.source, rules.pattern.flags ?? '');
    if (!regex.test(String(value ?? ''))) {
      return rules.patternMessage ?? 'Format invalide.';
    }
  }
  if (typeof value === 'number' || (hasText(value) && !Number.isNaN(Number(value)))) {
    const n = Number(value);
    if (rules.min !== undefined && n < rules.min) return `Valeur minimale : ${rules.min}.`;
    if (rules.max !== undefined && n > rules.max) return `Valeur maximale : ${rules.max}.`;
  }
  if (rules.validate) {
    const message = rules.validate(value, values, context);
    if (message) return message;
  }
  return null;
}

function defaultRequiredMessage(field: RequestFormField): string {
  return field.validation?.requiredMessage ?? 'Ce champ est obligatoire.';
}

/** Erreur de taille de fichier (`file` fields). */
export function validateFileSizes(
  field: RequestFormField,
  files: File[],
): string | null {
  if (field.maxFileSize === undefined) return null;
  const tooBig = files.find((f) => f.size > field.maxFileSize!);
  if (!tooBig) return null;
  const mb = Math.round(field.maxFileSize / (1024 * 1024));
  return `« ${tooBig.name} » dépasse la taille maximale (${mb} Mo).`;
}
