/** @category RequestForm */
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  computeComputedValues,
  evaluateCondition,
  flattenFields,
  resolveFieldState,
  validateFieldValue,
  validateFileSizes,
} from './request-form.engine';
import type {
  RequestFieldRenderState,
  RequestFormContext,
  RequestFormField,
  RequestFormLabels,
  RequestFormPayload,
  RequestFormSchema,
  RequestFormSection,
  RequestFormSubmitConfig,
  RequestFormValues,
  RequesterProfile,
  RequestRecipient,
} from './request-form.types';
import { defaultRequestFormLabels } from './request-form.types';

export interface UseRequestFormOptions {
  requester?: RequesterProfile;
  recipient?: RequestRecipient;
  defaultValues?: RequestFormValues;
  values?: RequestFormValues;
  onValuesChange?: (values: RequestFormValues) => void;
  submit?: RequestFormSubmitConfig;
  navigate?: (url: string) => void;
  meta?: Record<string, unknown>;
  now?: Date;
}

export interface RequestFormSectionState {
  section: RequestFormSection;
  visible: boolean;
  fields: Array<{ field: RequestFormField; state: RequestFieldRenderState }>;
}

export interface UseRequestFormReturn {
  values: RequestFormValues;
  /** Valeurs effectives (réponses + `A`/`D` calculés). */
  effectiveValues: RequestFormValues;
  context: RequestFormContext;
  labels: RequestFormLabels;
  fieldState: (key: string) => RequestFieldRenderState | undefined;
  sections: RequestFormSectionState[];
  errors: Record<string, string>;
  touched: ReadonlySet<string>;
  setValue: (key: string, value: RequestFormValues[string]) => void;
  setValues: (values: RequestFormValues) => void;
  touch: (key: string) => void;
  errorFor: (key: string) => string | undefined;
  validateAll: () => boolean;
  reset: () => void;
  payload: () => RequestFormPayload;
  submit: () => Promise<{ ok: boolean; error?: unknown }>;
  submitting: boolean;
  submitError: string | null;
}

function defaultNavigate(url: string): void {
  if (typeof window !== 'undefined') window.location.assign(url);
}

function generateReference(schema: RequestFormSchema, now: Date): string {
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RF-${schema.type.toUpperCase()}-${ymd}-${rand}`;
}

function isFileValue(v: unknown): v is File {
  return typeof File !== 'undefined' && v instanceof File;
}

function isFileArray(v: unknown): v is File[] {
  return Array.isArray(v) && v.length > 0 && v.every(isFileValue);
}

/** Normalise la valeur d'un champ `file` en liste de `File`. */
function filesOf(value: unknown): File[] {
  if (isFileValue(value)) return [value];
  if (isFileArray(value)) return value;
  return [];
}

/** Sérialise les valeurs pour un envoi JSON (les `File` deviennent des descripteurs). */
function serializeValues(values: RequestFormValues): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (isFileValue(value)) {
      out[key] = { name: value.name, size: value.size, type: value.type };
    } else if (isFileArray(value)) {
      out[key] = value.map((f) => ({ name: f.name, size: f.size, type: f.type }));
    } else {
      out[key] = value;
    }
  }
  return out;
}

/** Extrait les fichiers joints des valeurs. */
function extractFiles(values: RequestFormValues): Record<string, File[]> {
  const files: Record<string, File[]> = {};
  for (const [key, value] of Object.entries(values)) {
    if (isFileValue(value)) files[key] = [value];
    else if (isFileArray(value)) files[key] = value;
  }
  return files;
}

export function useRequestForm(
  schema: RequestFormSchema,
  options: UseRequestFormOptions,
  labels: RequestFormLabels = defaultRequestFormLabels,
): UseRequestFormReturn {
  const {
    requester,
    recipient,
    defaultValues,
    values: controlledValues,
    onValuesChange,
    submit: submitConfig,
    navigate,
    meta,
    now,
  } = options;

  const isControlled = controlledValues !== undefined;
  const [internalValues, setInternalValues] = useState<RequestFormValues>(() => ({
    ...defaultValues,
  }));
  const values = isControlled ? controlledValues : internalValues;

  // Date de référence stable pendant la vie du formulaire (sauf `now` injecté).
  const nowDate = useMemo(() => now ?? new Date(), [now]);

  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitAttempted = useRef(false);

  const reference = useMemo(() => generateReference(schema, nowDate), [schema, nowDate]);

  const fields = useMemo(() => flattenFields(schema), [schema]);

  const baseContext = useMemo<RequestFormContext>(
    () => ({
      values,
      requester,
      recipient,
      now: nowDate,
      meta: { reference, ...(meta ?? {}) },
    }),
    [values, requester, recipient, nowDate, meta, reference],
  );

  // Valeurs `A`/`D` calculées — recalculées à chaque changement de saisie.
  const computed = useMemo(
    () => computeComputedValues(fields, values, baseContext),
    [fields, values, baseContext],
  );

  const effectiveValues = useMemo<RequestFormValues>(
    () => ({ ...values, ...computed }),
    [values, computed],
  );

  const context = useMemo<RequestFormContext>(
    () => ({ ...baseContext, values: effectiveValues }),
    [baseContext, effectiveValues],
  );

  /** Sépare valeurs visibles (soumission) et valeurs de champs `R`/`X`. */
  const splitValues = useCallback(
    (vals: RequestFormValues) => {
      const visible: RequestFormValues = {};
      const hidden: RequestFormValues = {};
      for (const field of fields) {
        const level = field.level ?? 'O';
        const target = level === 'R' || level === 'X' ? hidden : visible;
        if (field.key in vals) target[field.key] = vals[field.key];
      }
      // Champs sans déclaration dans le schéma (valeurs libres) → visibles.
      for (const [key, value] of Object.entries(vals)) {
        if (!fields.some((f) => f.key === key)) visible[key] = value;
      }
      return { visible, hidden };
    },
    [fields],
  );

  const states = useMemo(() => {
    const map = new Map<string, RequestFieldRenderState>();
    for (const field of fields) {
      const resolved = resolveFieldState(field, values, context, computed);
      const fileError =
        field.type === 'file' ? validateFileSizes(field, filesOf(resolved.value)) : null;
      const error =
        resolved.visible && resolved.editable
          ? (validateFieldValue(field, resolved.value, effectiveValues, context, resolved.required) ??
            fileError ??
            undefined)
          : undefined;
      map.set(field.key, {
        visible: resolved.visible,
        required: resolved.required,
        disabled: resolved.disabled,
        editable: resolved.editable,
        value: resolved.value,
        options: resolved.options,
        error: touched.has(field.key) || submitAttempted.current ? error ?? undefined : undefined,
        context,
      });
    }
    return map;
  }, [fields, values, context, computed, effectiveValues, touched]);

  const sections = useMemo<RequestFormSectionState[]>(
    () =>
      schema.sections
        .map((section) => {
          const sectionVisible = evaluateCondition(section.visibleWhen, effectiveValues, context);
          const fieldStates = section.fields
            .map((field) => ({ field, state: states.get(field.key) }))
            .filter((entry): entry is { field: RequestFormField; state: RequestFieldRenderState } =>
              Boolean(entry.state?.visible),
            );
          return { section, visible: sectionVisible, fields: fieldStates };
        })
        .filter((s) => s.visible),
    [schema.sections, states, effectiveValues, context],
  );

  const fieldState = useCallback((key: string) => states.get(key), [states]);

  const setValue = useCallback(
    (key: string, value: RequestFormValues[string]) => {
      const next = { ...values, [key]: value };
      if (!isControlled) setInternalValues(next);
      onValuesChange?.(next);
      setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
      // Réévaluation immédiate de l'erreur du champ touché.
      const field = fields.find((f) => f.key === key);
      if (field) {
        const computedNext = computeComputedValues(fields, next, { ...baseContext, values: next });
        const effectiveNext = { ...next, ...computedNext };
        const state = resolveFieldState(field, next, { ...baseContext, values: effectiveNext }, computedNext);
        const error = state.visible && state.editable
          ? validateFieldValue(field, state.value, effectiveNext, { ...baseContext, values: effectiveNext }, state.required)
          : undefined;
        setErrors((prev) => {
          const copy = { ...prev };
          if (error) copy[key] = error;
          else delete copy[key];
          return copy;
        });
      }
    },
    [values, isControlled, onValuesChange, fields, baseContext],
  );

  const setValues = useCallback(
    (next: RequestFormValues) => {
      if (!isControlled) setInternalValues(next);
      onValuesChange?.(next);
    },
    [isControlled, onValuesChange],
  );

  const touch = useCallback((key: string) => {
    setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }, []);

  const errorFor = useCallback(
    (key: string) => {
      const field = fields.find((f) => f.key === key);
      const state = states.get(key);
      if (!field || !state?.visible) return undefined;
      return validateFieldValue(field, state.value, effectiveValues, context, state.required) ?? undefined;
    },
    [fields, states, effectiveValues, context],
  );

  /** Valide tous les champs visibles et requis — retourne `true` si le formulaire est valide. */
  const validateAll = useCallback((): boolean => {
    submitAttempted.current = true;
    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      const state = states.get(field.key);
      if (!state?.visible || !state.editable) continue;
      // Les fichiers : contrôle de taille en plus de l'obligation.
      const fileError = field.type === 'file' ? validateFileSizes(field, filesOf(state.value)) : null;
      const error =
        validateFieldValue(field, state.value, effectiveValues, context, state.required) ?? fileError ?? undefined;
      if (error) nextErrors[field.key] = error;
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [fields, states, effectiveValues, context]);

  const payload = useCallback((): RequestFormPayload => {
    const { visible, hidden } = splitValues(effectiveValues);
    return {
      schemaId: schema.id,
      type: schema.type,
      reference,
      submittedAt: new Date().toISOString(),
      requester,
      recipient,
      values: visible,
      hiddenValues: hidden,
      files: extractFiles(visible),
    };
  }, [effectiveValues, splitValues, schema, reference, requester, recipient]);

  const submit = useCallback(async (): Promise<{ ok: boolean; error?: unknown }> => {
    if (!validateAll()) return { ok: false };
    setSubmitting(true);
    setSubmitError(null);
    const built = payload();
    const finalPayload = submitConfig?.buildPayload ? submitConfig.buildPayload(built) : built;
    const nav = navigate ?? defaultNavigate;

    try {
      let result: unknown;
      if (submitConfig?.onSubmit) {
        result = await submitConfig.onSubmit(built);
      } else if (submitConfig?.endpoint) {
        const hasFiles = Object.keys(built.files).length > 0;
        let response: Response;
        if (hasFiles) {
          const formData = new FormData();
          formData.append('payload', JSON.stringify({ ...built, values: serializeValues(built.values) }));
          for (const [key, files] of Object.entries(built.files)) {
            files.forEach((file, i) => formData.append(`file:${key}[${i}]`, file));
          }
          response = await fetch(submitConfig.endpoint, {
            method: submitConfig.method ?? 'POST',
            headers: submitConfig.headers,
            body: formData,
          });
        } else {
          response = await fetch(submitConfig.endpoint, {
            method: submitConfig.method ?? 'POST',
            headers: { 'Content-Type': 'application/json', ...(submitConfig.headers ?? {}) },
            body: JSON.stringify({ ...built, values: serializeValues(built.values) }),
          });
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        result = await response.json().catch(() => null);
      } else {
        result = null;
      }
      submitConfig?.onSuccess?.(result, built);
      const target = typeof submitConfig?.successUrl === 'function' ? submitConfig.successUrl(built) : submitConfig?.successUrl;
      if (target) nav(target);
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setSubmitError(message);
      submitConfig?.onError?.(error, built);
      const target = typeof submitConfig?.errorUrl === 'function' ? submitConfig.errorUrl(error) : submitConfig?.errorUrl;
      if (target) nav(target);
      return { ok: false, error };
    } finally {
      setSubmitting(false);
    }
  }, [validateAll, payload, submitConfig, navigate]);

  const reset = useCallback(() => {
    if (!isControlled) setInternalValues({ ...defaultValues });
    setTouched(new Set());
    setErrors({});
    submitAttempted.current = false;
    setSubmitError(null);
  }, [isControlled, defaultValues]);

  return {
    values,
    effectiveValues,
    context,
    labels,
    fieldState,
    sections,
    errors,
    touched,
    setValue,
    setValues,
    touch,
    errorFor,
    validateAll,
    reset,
    payload,
    submit,
    submitting,
    submitError,
  };
}
