import { listAll } from '../../shared/list-all';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import { Button, Input, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { probationsDue } from '../../domain/contract-types';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { useContractTypes } from '../../shared/contract-types';
import { formatDate } from '../../shared/format';
import { ReferenceOptions } from '../../shared/references';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

/** Essais proches de leur terme : confirmer, prolonger ou rompre. */
export function ProbationSection() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const employmentLabel = useEmploymentLabel();
  const { contractTypes } = useContractTypes();
  const { data: employments = [] } = useSWR(['rh/probations', role], async () =>
    (await listAll((page) => ports.repositories.employments.list(page))).items,
  );
  const [dates, setDates] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [ending, setEnding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const due = probationsDue(employments, contractTypes, todayDateOnly());

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (due.length === 0) return null;

  return (
    <Section title={t('rhProbationTitle')} count={due.length}>
      {error ? <p role="alert" className="mb-2 text-sm text-destructive">{error}</p> : null}
      <NativeSelect value={reason} onChange={(e) => setReason(e.target.value)} aria-label={t('rhProbationReason')} wrapperClassName="mb-2 w-72">
        <NativeSelectOption value="">{t('rhProbationReason')}</NativeSelectOption>
        <ReferenceOptions list="departureReason" />
      </NativeSelect>
      <Table>
        <TableBody>
          {due.map(({ employment, end }) => (
            <TableRow key={employment.id}>
              <TableCell className="font-medium">{employmentLabel(employment.id)}</TableCell>
              <TableCell>
                {formatDate(end)}
                {end < todayDateOnly() ? <span className="block text-xs text-destructive">{t('rhProbationOverdue')}</span> : null}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button type="button" size="sm" onClick={() => void run(() => ports.commands.decideProbation({ employmentId: employment.id }))}>
                    {t('rhProbationConfirm')}
                  </Button>
                  {end < todayDateOnly() ? null : (
                    <>
                  <Input type="date" className="w-40" value={dates[employment.id] ?? ''} onChange={(e) => setDates({ ...dates, [employment.id]: e.target.value })} aria-label={t('rhProbationNewEnd')} />
                  <Button type="button" size="sm" variant="outline" disabled={!dates[employment.id]} onClick={() => void run(() => ports.commands.decideProbation({ employmentId: employment.id, newEndDate: dates[employment.id] as DateOnly }))}>
                    {t('rhProbationExtend')}
                  </Button>
                  <Button type="button" size="sm" variant="destructive" disabled={!reason} onClick={() => ending === employment.id ? void run(() => ports.commands.endEmployment({ employmentId: employment.id, status: 'TERMINATED', endDate: todayDateOnly(), reason })) : setEnding(employment.id)}>
                    {ending === employment.id ? t('rhProbationEndConfirm') : t('rhProbationEnd')}
                  </Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}
