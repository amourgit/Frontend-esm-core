import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input } from '@egen/ui-kit';
import type { SectionRecord } from '../../../domain/poste/profile';
import type { SectionDef } from '../../../domain/poste/schema';
import { PosteField } from './poste-field.component';

interface Props {
  section: SectionDef;
  records: SectionRecord[];
  /** Absent si la personne n'a pas le droit de modifier. */
  onSave?: (records: SectionRecord[], note: string, effectiveOn?: string) => Promise<void>;
}

/** Un bloc de la fiche : consultation, puis saisie avec motif de modification. */
export function PosteBlock({ section, records, onSave }: Props) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<SectionRecord[] | null>(null);
  const [note, setNote] = useState('');
  const [effectiveOn, setEffectiveOn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const shown = draft ?? (records.length || section.repeatable ? records : [{}]);

  const save = async () => {
    setError(null);
    try {
      await onSave?.(draft ?? [], note, effectiveOn || undefined);
      setEffectiveOn('');
      setDraft(null);
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {shown.length === 0 ? <p className="text-sm text-muted-foreground">{t('rhCommonEmpty')}</p> : null}
      {shown.map((record, index) => (
        <div key={index} className={section.repeatable ? 'rounded-md border border-border p-3' : ''}>
          <dl className="grid gap-4 md:grid-cols-2">
            {section.fields.map((field) => (
              <PosteField
                key={field.key}
                sectionId={section.id}
                field={field}
                value={record[field.key]}
                onChange={
                  draft
                    ? (value) => setDraft(draft.map((r, i) => (i === index ? { ...r, [field.key]: value } : r)))
                    : undefined
                }
              />
            ))}
          </dl>
          {draft && section.repeatable ? (
            <Button type="button" size="sm" variant="ghost" className="mt-2" onClick={() => setDraft(draft.filter((_, i) => i !== index))}>
              {t('rhCircuitRemoveStep')}
            </Button>
          ) : null}
        </div>
      ))}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {!onSave ? null : draft ? (
        <div className="flex flex-wrap gap-2">
          {section.repeatable ? (
            <Button type="button" size="sm" variant="outline" onClick={() => setDraft([...draft, {}])}>{t('rhPosteAdd')}</Button>
          ) : null}
          <Input className="w-72" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('rhPosteChangeNote')} aria-label={t('rhPosteChangeNote')} />
          <Input type="date" className="w-44" value={effectiveOn} onChange={(e) => setEffectiveOn(e.target.value)} aria-label={t('rhPosteEffectiveOn')} title={t('rhPosteEffectiveOn')} />
          <Button type="button" size="sm" onClick={() => void save()}>{t('rhContractTypesSave')}</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(null)}>{t('rhCommonCancel')}</Button>
        </div>
      ) : (
        <Button type="button" size="sm" variant="outline" className="self-start" onClick={() => setDraft(structuredClone(shown))}>
          {t('rhLeaveTypesEditAction')}
        </Button>
      )}
    </div>
  );
}
