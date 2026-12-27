import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { addMonths, todayDateOnly } from '../../../domain/dates';
import type { LedgerCounter, LedgerEntry } from '../../../domain/temps/model';
import { RhEmpty, RhLoading } from '../../../shared/rh-page-state';
import { useEmploymentLabel } from '../../../shared/use-employment-label';
import { useTime } from './use-time';

const COUNTERS: LedgerCounter[] = ['PLANNED', 'WORKED', 'NIGHT', 'SUNDAY', 'HOLIDAY', 'BEYOND_PLAN', 'OVERTIME'];
const hours = (minutes: number) => `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;

/** Quantités qualifiées pour la paie : des heures, jamais des montants. */
function toCsv(entries: LedgerEntry[]): string {
  return ['employment;month;counter;minutes;origin', ...entries.map((e) => `${e.employmentId};${e.month};${e.counter};${e.minutes};${e.origin}`)].join('\n');
}

export default function CountersTab() {
  const { t } = useTranslation();
  const label = useEmploymentLabel();
  const { data, error, run, commands, canEdit } = useTime();
  const [month, setMonth] = useState(addMonths(todayDateOnly(), -1).slice(0, 7));

  if (!data) return <RhLoading />;
  const { ledger, closures } = data.context.time;
  const entries = ledger.filter((e) => e.month === month);
  const closed = closures.some((c) => c.month === month);
  const rows = [...new Set(entries.map((e) => e.employmentId))];

  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(entries)], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `temps-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Section
      title={t('rhTimeCounters')}
      description={t('rhTimeCountersHint')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t('rhTempsMonth')} className="w-44" />
          {canEdit && !closed ? (
            <Button type="button" size="sm" onClick={() => void run(() => commands.closeTimePeriod({ month }))}>{t('rhTimeClose')}</Button>
          ) : null}
          {entries.length ? <Button type="button" size="sm" variant="outline" onClick={exportCsv}>{t('rhTimeExport')}</Button> : null}
        </div>
      }
    >
      {error ? <p role="alert" className="mb-2 text-sm text-destructive">{error}</p> : null}
      {!entries.length ? (
        <RhEmpty title={t('rhTimeNotClosed')} />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                {COUNTERS.map((c) => <TableHead key={c}>{t(`rhTimeCounter${c}`)}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((id) => (
                <TableRow key={id}>
                  <TableCell className="font-medium">{label(id)}</TableCell>
                  {COUNTERS.map((c) => (
                    <TableCell key={c}>{hours(entries.filter((e) => e.employmentId === id && e.counter === c).reduce((n, e) => n + e.minutes, 0))}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Section>
  );
}
