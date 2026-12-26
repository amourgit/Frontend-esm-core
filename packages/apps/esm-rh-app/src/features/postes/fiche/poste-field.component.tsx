import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Input } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { FieldValue, FileRef, Rated } from '../../../domain/poste/profile';
import type { FieldDef } from '../../../domain/poste/schema';
import { useReferences } from '../../../shared/references';
import { useLabel } from './use-label';

interface Props {
  sectionId: string;
  field: FieldDef;
  value: FieldValue | undefined;
  /** Absent en consultation. */
  onChange?: (value: FieldValue) => void;
}

const lines = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

/** Un champ de la fiche, en lecture ou en saisie, selon son type. */
export function PosteField({ sectionId, field, value, onChange }: Props) {
  const { t } = useTranslation();
  const [tooBig, setTooBig] = React.useState(false);
  const label = useLabel();
  const { items } = useReferences(`poste.${sectionId}.${field.key}`);
  const name = label(field.label);
  const nameOf = (code: string) => items.find((item) => item.code === code)?.label ?? code;
  const options = items.filter((item) => item.active);
  const file = field.type === 'file' && value ? (value as FileRef) : undefined;
  const list = Array.isArray(value) ? (value as string[]) : [];
  const rated = Array.isArray(value) ? (value as Rated[]) : [];

  if (!onChange) {
    let shown: React.ReactNode = value === undefined || value === '' ? '—' : String(value);
    if (field.type === 'boolean' && value !== undefined) shown = value ? t('rhPosteYes') : t('rhPosteNo');
    if (field.type === 'choice' && value) shown = nameOf(value as string);
    if (field.type === 'multi' && list.length) {
      shown = list.map((code) => <Badge key={code} variant="outline" className="mr-1">{nameOf(code)}</Badge>);
    }
    if (field.type === 'list' && list.length) shown = <ul className="list-disc pl-4">{list.map((item) => <li key={item}>{item}</li>)}</ul>;
    if (field.type === 'rated' && rated.length) {
      shown = <ul>{rated.map((item) => <li key={item.name}>{item.name} <Badge variant="secondary">{nameOf(item.level)}</Badge></li>)}</ul>;
    }
    if (file) {
      shown = (
        <a className="underline" href={file.url} download={file.name}>
          {file.name}
        </a>
      );
    }
    return (
      <div>
        <dt className="text-xs text-muted-foreground">{name}</dt>
        <dd className="text-sm whitespace-pre-line">{shown}</dd>
      </div>
    );
  }

  let control: React.ReactNode;
  if (field.type === 'file') {
    control = (
      <>
        <input
          type="file"
          aria-label={name}
          className="text-sm"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            // Le stockage de démonstration est petit : les gros fichiers attendront le serveur.
            if (!chosen) return;
            if (chosen.size > 300_000) {
              e.target.value = '';
              setTooBig(true);
              return;
            }
            setTooBig(false);
            const reader = new FileReader();
            reader.onload = () => onChange({ name: chosen.name, url: String(reader.result) });
            reader.readAsDataURL(chosen);
          }}
        />
        <span className={`text-xs ${tooBig ? 'text-destructive' : 'text-muted-foreground'}`} role={tooBig ? 'alert' : undefined}>
          {tooBig ? t('rhPosteFileLimit') : (file?.name ?? t('rhPosteFileLimit'))}
        </span>
      </>
    );
  } else if (field.type === 'long' || field.type === 'list') {
    control = (
      <textarea
        aria-label={name}
        className="min-h-24 w-full rounded-md border border-input bg-background p-2 text-sm"
        value={field.type === 'list' ? list.join('\n') : ((value as string) ?? '')}
        onChange={(e) => onChange(field.type === 'list' ? e.target.value.split('\n') : e.target.value)}
        onBlur={(e) => field.type === 'list' && onChange(lines(e.target.value))}
      />
    );
  } else if (field.type === 'boolean') {
    control = <input type="checkbox" aria-label={name} checked={value === true} onChange={(e) => onChange(e.target.checked)} />;
  } else if (field.type === 'choice') {
    control = (
      <NativeSelect aria-label={name} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
        <NativeSelectOption value="">—</NativeSelectOption>
        {options.map((item) => <NativeSelectOption key={item.code} value={item.code}>{item.label}</NativeSelectOption>)}
      </NativeSelect>
    );
  } else if (field.type === 'multi') {
    control = (
      <div className="flex flex-wrap gap-3">
        {options.map((item) => (
          <label key={item.code} className="flex items-center gap-1.5 text-sm">
            <input
              type="checkbox"
              checked={list.includes(item.code)}
              onChange={(e) => onChange(e.target.checked ? [...list, item.code] : list.filter((c) => c !== item.code))}
            />
            {item.label}
          </label>
        ))}
      </div>
    );
  } else if (field.type === 'rated') {
    const patch = (index: number, change: Partial<Rated>) =>
      onChange(rated.map((item, i) => (i === index ? { ...item, ...change } : item)));
    control = (
      <div className="flex flex-col gap-2">
        {rated.map((item, index) => (
          <div key={index} className="flex gap-2">
            <Input aria-label={name} value={item.name} onChange={(e) => patch(index, { name: e.target.value })} />
            <NativeSelect aria-label={t('rhPosteLevel')} value={item.level} onChange={(e) => patch(index, { level: e.target.value })}>
              {options.map((o) => <NativeSelectOption key={o.code} value={o.code}>{o.label}</NativeSelectOption>)}
            </NativeSelect>
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(rated.filter((_, i) => i !== index))}>
              {t('rhCircuitRemoveStep')}
            </Button>
          </div>
        ))}
        <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => onChange([...rated, { name: '', level: options[0]?.code ?? '' }])}>
          {t('rhPosteAdd')}
        </Button>
      </div>
    );
  } else {
    control = (
      <Input
        aria-label={name}
        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
        value={(value as string | number) ?? ''}
        onChange={(e) =>
          onChange(field.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value)
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">
        {name}
        {field.required ? ' *' : ''}
      </span>
      {control}
    </div>
  );
}
