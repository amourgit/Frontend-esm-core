import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Input, Section } from '@egen/ui-kit';
import { DEFAULT_MATRICULE_FORMAT, isMatriculeFormat, nextMatricule } from '../../domain/person-lifecycle';
import { todayDateOnly } from '../../domain/dates';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';

export function MatriculeFormatSection() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const { data, mutate } = useSWR(['rh/matricule-format', role], () => ports.commands.getMatriculeFormat());
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const value = draft ?? data ?? DEFAULT_MATRICULE_FORMAT;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.saveMatriculeFormat(value);
      await mutate();
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Section title={t('rhMatriculeFormatTitle')}>
      <p className="text-sm text-muted-foreground">{t('rhMatriculeFormatHelp')}</p>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <form onSubmit={submit} className="mt-2 flex flex-wrap items-center gap-2">
        <Input className="w-64" aria-label={t('rhMatriculeFormatTitle')} value={value} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" size="sm">{t('rhCommonConfirm')}</Button>
        {isMatriculeFormat(value) ? (
          <span className="text-sm">{t('rhMatriculeFormatExample', { example: nextMatricule([], value, todayDateOnly()) })}</span>
        ) : null}
      </form>
    </Section>
  );
}
