/** @category RequestForm */
import React, { useId, useRef } from 'react';
import classNames from 'classnames';
import { DynamicField } from '../fields/dynamic-field.component';
import type { DynamicFieldInputType } from '../fields/dynamic-field.types';
import { Textarea } from '../../ui/textarea';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select';
import { RadioGroup, RadioGroupItem } from '../../ui/radio-group';
import { Checkbox } from '../../ui/checkbox';
import { Switch } from '../../ui/switch';
import { Badge } from '../../ui/badge';
import { PaperclipIcon, Trash2Icon, UploadIcon } from 'lucide-react';
import type {
  RequestFieldRenderState,
  RequestFieldType,
  RequestFormField,
  RequestFormLabels,
  RequestFormOption,
  RequestFormValues,
} from './request-form.types';
import styles from './request-form.module.css';

const TEXT_TYPES: ReadonlySet<RequestFieldType> = new Set(['text', 'email', 'tel', 'url', 'number']);

interface RequestFormFieldViewProps {
  field: RequestFormField;
  state: RequestFieldRenderState;
  onChange: (key: string, value: RequestFormValues[string]) => void;
  onTouch?: (key: string) => void;
  labels: RequestFormLabels;
  readOnly?: boolean;
}

function formatAutoValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

function OptionLabel({ option }: { option: RequestFormOption }) {
  return (
    <span className="flex flex-col">
      <span>{option.label}</span>
      {option.description && (
        <span className="text-xs text-muted-foreground">{option.description}</span>
      )}
    </span>
  );
}

export function RequestFormFieldView({
  field,
  state,
  onChange,
  onTouch,
  labels,
  readOnly = false,
}: RequestFormFieldViewProps) {
  const generatedId = useId();
  const fieldId = `rf-${field.key}-${generatedId}`;
  const messageId = `${fieldId}-message`;
  const level = field.level ?? 'O';
  const type = field.type ?? 'text';
  const readOnlyLevel = level === 'A' || level === 'D';
  const disabled = state.disabled || !state.editable || readOnly;
  const error = state.error;
  const describedBy = error || field.description ? messageId : undefined;

  const labelRow = (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Label htmlFor={fieldId} className={classNames('text-sm font-medium', disabled && 'opacity-60')}>
        {field.label}
      </Label>
      <Badge variant="outline" data-level={level} className={styles.levelBadge}>
        {labels.levels[level]}
      </Badge>
      {state.required ? (
        <span className="text-xs text-destructive" aria-label={labels.required}>
          *
        </span>
      ) : (
        level !== 'A' && level !== 'D' && (
          <span className="text-xs text-muted-foreground">{labels.optional}</span>
        )
      )}
    </div>
  );

  const message = error ? (
    <p id={messageId} className={styles.errorText} role="alert">
      {error}
    </p>
  ) : field.description ? (
    <p id={messageId} className={styles.helperText}>
      {field.description}
      {level === 'A' && ` — ${labels.auto}`}
      {level === 'D' && ` — ${labels.derived}`}
      {level === 'C' && ` — ${labels.conditional}`}
    </p>
  ) : null;

  let control: React.ReactNode = null;

  if (readOnlyLevel) {
    control = (
      <div id={fieldId} className={styles.autoValue} aria-readonly="true">
        {formatAutoValue(state.value)}
      </div>
    );
  } else if (TEXT_TYPES.has(type)) {
    control = (
      <DynamicField
        id={fieldId}
        name={field.key}
        type={type as DynamicFieldInputType}
        variant="outlined"
        size="md"
        placeholder={field.placeholder}
        value={typeof state.value === 'string' || typeof state.value === 'number' ? String(state.value) : ''}
        disabled={disabled}
        required={state.required}
        onChange={(v) => onChange(field.key, v)}
        onBlur={() => onTouch?.(field.key)}
        // Le moteur affiche déjà le message : on réutilise la règle pour
        // obtenir le contour d'erreur natif de DynamicField, sans doublon.
        validation={{
          rules: error ? [{ regex: /$^/, message: error, type: 'error' }] : [],
          realTimeValidation: true,
          showMessages: false,
          showIcons: false,
        }}
      />
    );
  } else if (type === 'textarea') {
    control = (
      <Textarea
        id={fieldId}
        name={field.key}
        rows={field.rows ?? 4}
        placeholder={field.placeholder}
        value={typeof state.value === 'string' ? state.value : ''}
        disabled={disabled}
        required={state.required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        onChange={(e) => onChange(field.key, e.target.value)}
        onBlur={() => onTouch?.(field.key)}
      />
    );
  } else if (type === 'select') {
    control = (
      <Select
        value={typeof state.value === 'string' ? state.value : ''}
        onValueChange={(v) => onChange(field.key, v)}
        disabled={disabled}
      >
        <SelectTrigger
          id={fieldId}
          className="w-full aria-invalid:border-destructive"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        >
          <SelectValue placeholder={field.placeholder ?? 'Sélectionner…'} />
        </SelectTrigger>
        <SelectContent>
          {state.options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              <OptionLabel option={option} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else if (type === 'radio') {
    control = (
      <RadioGroup
        id={fieldId}
        value={typeof state.value === 'string' ? state.value : ''}
        onValueChange={(v) => onChange(field.key, v)}
        disabled={disabled}
        aria-describedby={describedBy}
        className="flex flex-col gap-2"
      >
        {state.options.map((option) => (
          <label
            key={option.value}
            className={classNames(
              'flex items-start gap-2 rounded-md border px-3 py-2 text-sm transition-colors',
              'has-[[data-state=checked]]:border-primary/60 has-[[data-state=checked]]:bg-primary/5',
              option.disabled ? 'opacity-50' : 'cursor-pointer hover:bg-accent/50',
            )}
          >
            <RadioGroupItem value={option.value} disabled={option.disabled} className="mt-0.5" />
            <OptionLabel option={option} />
          </label>
        ))}
      </RadioGroup>
    );
  } else if (type === 'checkbox') {
    control = (
      <label
        className={classNames(
          'flex items-start gap-2 rounded-md border px-3 py-2 text-sm transition-colors',
          'has-[[data-state=checked]]:border-primary/60 has-[[data-state=checked]]:bg-primary/5',
          disabled ? 'opacity-60' : 'cursor-pointer hover:bg-accent/50',
        )}
      >
        <Checkbox
          id={fieldId}
          checked={state.value === true}
          disabled={disabled}
          aria-describedby={describedBy}
          onCheckedChange={(checked) => onChange(field.key, checked === true)}
        />
        <span>{field.label}</span>
      </label>
    );
  } else if (type === 'switch') {
    control = (
      <div className="flex items-center gap-2">
        <Switch
          id={fieldId}
          checked={state.value === true}
          disabled={disabled}
          aria-describedby={describedBy}
          onCheckedChange={(checked) => onChange(field.key, checked)}
        />
        <span className="text-sm text-muted-foreground">
          {state.value === true ? 'Oui' : 'Non'}
        </span>
      </div>
    );
  } else if (type === 'date') {
    control = (
      <Input
        id={fieldId}
        name={field.key}
        type="date"
        value={typeof state.value === 'string' ? state.value : ''}
        disabled={disabled}
        required={state.required}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        onChange={(e) => onChange(field.key, e.target.value)}
        onBlur={() => onTouch?.(field.key)}
      />
    );
  } else if (type === 'file') {
    control = <FileField field={field} state={state} fieldId={fieldId} onChange={onChange} readOnly={readOnly} />;
  }

  return (
    <div
      className={classNames(styles.fieldWrapper, field.span === 2 && styles.span2)}
      data-field-key={field.key}
      data-field-level={level}
    >
      {type === 'checkbox' ? null : labelRow}
      {control}
      {message}
    </div>
  );
}

function FileField({
  field,
  state,
  fieldId,
  onChange,
  readOnly = false,
}: {
  field: RequestFormField;
  state: RequestFieldRenderState;
  fieldId: string;
  onChange: (key: string, value: RequestFormValues[string]) => void;
  readOnly?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const disabled = state.disabled || !state.editable || readOnly;
  const files = Array.isArray(state.value) ? (state.value as File[]) : state.value instanceof File ? [state.value as File] : [];
  const multiple = field.multiple ?? true;

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    const next = multiple ? [...files.filter((f) => !picked.some((p) => p.name === f.name)), ...picked] : [picked[0]];
    onChange(field.key, multiple ? next : next[0]);
  };

  const removeFile = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    onChange(field.key, multiple ? next : (next[0] ?? null));
  };

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={inputRef}
        id={fieldId}
        type="file"
        className="hidden"
        accept={field.accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className={classNames(
          'flex items-center justify-center gap-2 rounded-md border border-dashed px-4 py-3 text-sm text-muted-foreground transition-colors',
          state.error && 'border-destructive text-destructive',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:border-primary/50 hover:text-foreground',
        )}
      >
        <UploadIcon className="size-4" />
        {files.length > 0 ? `${files.length} ${'fichier(s)'}` : 'Choisir des fichiers'}
      </button>
      {files.length > 0 && (
        <ul className="flex flex-col gap-1">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
            >
              <PaperclipIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {(file.size / 1024).toFixed(0)} Ko
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Retirer ${file.name}`}
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
