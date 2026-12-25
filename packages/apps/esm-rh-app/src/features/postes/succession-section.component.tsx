import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Button, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { personDisplayName } from '../../domain/hr';
import type { Successor } from '../../domain/succession';
import { useRhAccess, useRhPorts } from '../../shared/rh-data.context';

const READINESS: Record<Successor['readiness'], string> = {
  NOW: 'rhSuccessionNow',
  WITHIN_YEAR: 'rhSuccessionYear',
  LATER: 'rhSuccessionLater',
};

export function SuccessionSection({ positionId }: { positionId: string }) {
  const { t } = useTranslation();
  const access = useRhAccess();
  const ports = useRhPorts();
  const { data: successors = [], mutate } = useSWR(['rh/successors', positionId], () =>
    ports.commands.listSuccessors(positionId),
  );
  const { data: persons = [] } = useSWR('rh/successor-persons', async () =>
    (await ports.repositories.persons.list({ page: 1, pageSize: 10000 })).items,
  );
  const [form, setForm] = useState<{ personId: string; readiness: Successor['readiness'] }>({ personId: '', readiness: 'NOW' });
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await mutate();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!access.can('administer', 'talents') && !access.can('administer', 'rh')) return null;

  return (
    <Section title={t('rhSuccessionTitle')} count={successors.length}>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <ul className="flex flex-col gap-2 text-sm">
        {successors.map((item) => {
          const person = persons.find((p) => p.id === item.personId);
          return (
            <li key={item.personId} className="flex items-center gap-3">
              <span className="min-w-48 font-medium">{person ? personDisplayName(person) : item.personId}</span>
              <span className="text-muted-foreground">{t(READINESS[item.readiness])}</span>
              <Button type="button" size="sm" variant="ghost" onClick={() => void run(() => ports.commands.removeSuccessor(positionId, item.personId))}>
                {t('rhCircuitRemoveStep')}
              </Button>
            </li>
          );
        })}
      </ul>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void run(() => ports.commands.saveSuccessor({ positionId, ...form }));
        }}
      >
        <NativeSelect required value={form.personId} onChange={(e) => setForm({ ...form, personId: e.target.value })} aria-label={t('rhTrainingPerson')} wrapperClassName="w-56">
          <NativeSelectOption value="">{t('rhTrainingPerson')}</NativeSelectOption>
          {persons.map((person) => (
            <NativeSelectOption key={person.id} value={person.id}>{personDisplayName(person)}</NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect value={form.readiness} onChange={(e) => setForm({ ...form, readiness: e.target.value as Successor['readiness'] })} aria-label={t('rhSuccessionReadiness')} wrapperClassName="w-48">
          {Object.entries(READINESS).map(([value, key]) => (
            <NativeSelectOption key={value} value={value}>{t(key)}</NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" size="sm">{t('rhSuccessionAdd')}</Button>
      </form>
    </Section>
  );
}
